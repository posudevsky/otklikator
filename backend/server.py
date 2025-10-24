from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import pandas as pd
import io
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOAD_DIR = ROOT_DIR / 'uploads'
UPLOAD_DIR.mkdir(exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30 * 24 * 60  # 30 days

security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    password_hash: str

class Token(BaseModel):
    access_token: str
    token_type: str
    username: str

class ApplicationCreate(BaseModel):
    date: str
    position: str
    vacancy_url: Optional[str] = None
    company: str
    status: str
    resume_file: Optional[str] = None
    notes: Optional[str] = None

class Application(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: str
    position: str
    vacancy_url: Optional[str] = None
    company: str
    status: str
    resume_file: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Неверный токен")
        return username
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Токен истек")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Неверный токен")

# Auth routes
@api_router.post("/auth/register", response_model=Token)
async def register(user: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"username": user.username}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Пользователь уже существует")
    
    # Create new user
    user_obj = User(
        username=user.username,
        password_hash=get_password_hash(user.password)
    )
    
    doc = user_obj.model_dump()
    await db.users.insert_one(doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user.username})
    
    return Token(access_token=access_token, token_type="bearer", username=user.username)

@api_router.post("/auth/login", response_model=Token)
async def login(user: UserLogin):
    # Find user
    db_user = await db.users.find_one({"username": user.username}, {"_id": 0})
    if not db_user:
        raise HTTPException(status_code=401, detail="Неверное имя пользователя или пароль")
    
    # Verify password
    if not verify_password(user.password, db_user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверное имя пользователя или пароль")
    
    # Create token
    access_token = create_access_token(data={"sub": user.username})
    
    return Token(access_token=access_token, token_type="bearer", username=user.username)

# Application routes
@api_router.post("/applications", response_model=Application)
async def create_application(
    application: ApplicationCreate,
    username: str = Depends(get_current_user)
):
    # Get user
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    app_obj = Application(
        user_id=user["id"],
        **application.model_dump()
    )
    
    doc = app_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.applications.insert_one(doc)
    
    return app_obj

@api_router.get("/applications", response_model=List[Application])
async def get_applications(
    username: str = Depends(get_current_user),
    status_filter: Optional[str] = None,
    company_filter: Optional[str] = None,
    sort_by: Optional[str] = "date",
    sort_order: Optional[str] = "desc"
):
    # Get user
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Build query
    query = {"user_id": user["id"]}
    if status_filter:
        query["status"] = status_filter
    if company_filter:
        query["company"] = {"$regex": company_filter, "$options": "i"}
    
    # Get applications
    applications = await db.applications.find(query, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for app in applications:
        if isinstance(app['created_at'], str):
            app['created_at'] = datetime.fromisoformat(app['created_at'])
    
    # Sort
    reverse = sort_order == "desc"
    if sort_by == "date":
        applications.sort(key=lambda x: x["date"], reverse=reverse)
    elif sort_by == "company":
        applications.sort(key=lambda x: x["company"].lower(), reverse=reverse)
    elif sort_by == "status":
        applications.sort(key=lambda x: x["status"], reverse=reverse)
    
    return applications

@api_router.post("/applications/upload-resume")
async def upload_resume(
    file: UploadFile = File(...),
    username: str = Depends(get_current_user)
):
    # Validate file type
    allowed_extensions = ['.pdf', '.doc', '.docx', '.txt']
    file_ext = Path(file.filename).suffix.lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Недопустимый тип файла. Разрешены: {', '.join(allowed_extensions)}"
        )
    
    # Generate unique filename
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = UPLOAD_DIR / unique_filename
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка при загрузке файла: {str(e)}")
    
    return {
        "filename": unique_filename,
        "original_filename": file.filename,
        "size": file.size
    }

@api_router.get("/applications/resume/{filename}")
async def download_resume(
    filename: str,
    username: str = Depends(get_current_user)
):
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Файл не найден")
    
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type='application/octet-stream'
    )

@api_router.put("/applications/{application_id}", response_model=Application)
async def update_application(
    application_id: str,
    application: ApplicationCreate,
    username: str = Depends(get_current_user)
):
    # Get user
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Check if application exists
    existing_app = await db.applications.find_one({
        "id": application_id,
        "user_id": user["id"]
    }, {"_id": 0})
    
    if not existing_app:
        raise HTTPException(status_code=404, detail="Отклик не найден")
    
    # Update application
    update_data = application.model_dump()
    result = await db.applications.update_one(
        {"id": application_id, "user_id": user["id"]},
        {"$set": update_data}
    )
    
    if result.modified_count == 0 and result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Отклик не найден")
    
    # Get updated application
    updated_app = await db.applications.find_one({
        "id": application_id,
        "user_id": user["id"]
    }, {"_id": 0})
    
    if isinstance(updated_app['created_at'], str):
        updated_app['created_at'] = datetime.fromisoformat(updated_app['created_at'])
    
    return Application(**updated_app)

@api_router.delete("/applications/{application_id}")
async def delete_application(
    application_id: str,
    username: str = Depends(get_current_user)
):
    # Get user
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Delete application
    result = await db.applications.delete_one({
        "id": application_id,
        "user_id": user["id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Отклик не найден")
    
    return {"message": "Отклик удален"}

@api_router.get("/applications/export/excel")
async def export_applications(
    username: str = Depends(get_current_user)
):
    # Get user
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    # Get all applications
    applications = await db.applications.find(
        {"user_id": user["id"]},
        {"_id": 0, "id": 0, "user_id": 0, "created_at": 0}
    ).to_list(1000)
    
    if not applications:
        raise HTTPException(status_code=404, detail="Нет откликов для экспорта")
    
    # Create DataFrame
    df = pd.DataFrame(applications)
    
    # Rename columns to Russian
    df.columns = ['Дата', 'Вакансия', 'Ссылка', 'Компания', 'Статус', 'Резюме', 'Заметки']
    
    # Create Excel file in memory
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Отклики')
    
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=applications.xlsx"}
    )

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()