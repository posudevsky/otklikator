import requests
import sys
import json
from datetime import datetime

class JobTrackerAPITester:
    def __init__(self, base_url="https://applyhub-12.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.username = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def test_user_registration(self):
        """Test user registration"""
        test_username = f"testuser_{datetime.now().strftime('%H%M%S')}"
        test_password = "TestPass123!"
        
        try:
            response = requests.post(f"{self.base_url}/auth/register", 
                json={"username": test_username, "password": test_password})
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data and 'username' in data:
                    self.token = data['access_token']
                    self.username = data['username']
                    self.log_test("User Registration", True)
                    return True
                else:
                    self.log_test("User Registration", False, "Missing token or username in response")
            else:
                self.log_test("User Registration", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("User Registration", False, str(e))
        return False

    def test_user_login(self):
        """Test user login with existing user"""
        if not self.username:
            self.log_test("User Login", False, "No username available from registration")
            return False
            
        try:
            response = requests.post(f"{self.base_url}/auth/login", 
                json={"username": self.username, "password": "TestPass123!"})
            
            if response.status_code == 200:
                data = response.json()
                if 'access_token' in data:
                    self.token = data['access_token']
                    self.log_test("User Login", True)
                    return True
                else:
                    self.log_test("User Login", False, "Missing token in response")
            else:
                self.log_test("User Login", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("User Login", False, str(e))
        return False

    def test_create_application(self):
        """Test creating a job application"""
        if not self.token:
            self.log_test("Create Application", False, "No auth token available")
            return None
            
        application_data = {
            "date": "2024-01-15",
            "position": "Frontend Developer",
            "vacancy_url": "https://example.com/job",
            "company": "Test Company",
            "status": "резюме отправлено",
            "resume_file": "resume.pdf",
            "notes": "Интересная вакансия"
        }
        
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.post(f"{self.base_url}/applications", 
                json=application_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if 'id' in data:
                    self.log_test("Create Application", True)
                    return data['id']
                else:
                    self.log_test("Create Application", False, "Missing ID in response")
            else:
                self.log_test("Create Application", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Create Application", False, str(e))
        return None

    def test_get_applications(self):
        """Test getting applications list"""
        if not self.token:
            self.log_test("Get Applications", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.base_url}/applications", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get Applications", True)
                    return True
                else:
                    self.log_test("Get Applications", False, "Response is not a list")
            else:
                self.log_test("Get Applications", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Get Applications", False, str(e))
        return False

    def test_filter_applications(self):
        """Test filtering applications by status"""
        if not self.token:
            self.log_test("Filter Applications", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.base_url}/applications?status_filter=резюме отправлено", 
                headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Filter Applications", True)
                    return True
                else:
                    self.log_test("Filter Applications", False, "Response is not a list")
            else:
                self.log_test("Filter Applications", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Filter Applications", False, str(e))
        return False

    def test_sort_applications(self):
        """Test sorting applications"""
        if not self.token:
            self.log_test("Sort Applications", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.base_url}/applications?sort_by=company&sort_order=asc", 
                headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Sort Applications", True)
                    return True
                else:
                    self.log_test("Sort Applications", False, "Response is not a list")
            else:
                self.log_test("Sort Applications", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Sort Applications", False, str(e))
        return False

    def test_delete_application(self, app_id):
        """Test deleting an application"""
        if not self.token or not app_id:
            self.log_test("Delete Application", False, "No auth token or app ID available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.delete(f"{self.base_url}/applications/{app_id}", headers=headers)
            
            if response.status_code == 200:
                self.log_test("Delete Application", True)
                return True
            else:
                self.log_test("Delete Application", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Delete Application", False, str(e))
        return False

    def test_export_excel(self):
        """Test Excel export functionality"""
        if not self.token:
            self.log_test("Excel Export", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.token}"}
            response = requests.get(f"{self.base_url}/applications/export/excel", headers=headers)
            
            if response.status_code == 200:
                # Check if response is Excel file
                content_type = response.headers.get('content-type', '')
                if 'spreadsheet' in content_type or 'excel' in content_type:
                    self.log_test("Excel Export", True)
                    return True
                else:
                    self.log_test("Excel Export", False, f"Wrong content type: {content_type}")
            else:
                self.log_test("Excel Export", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_test("Excel Export", False, str(e))
        return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Job Tracker API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Test authentication flow
        if not self.test_user_registration():
            print("❌ Registration failed, stopping tests")
            return self.get_results()
            
        if not self.test_user_login():
            print("❌ Login failed, stopping tests")
            return self.get_results()
        
        # Test application CRUD operations
        app_id = self.test_create_application()
        self.test_get_applications()
        self.test_filter_applications()
        self.test_sort_applications()
        
        # Test export (before deleting applications)
        self.test_export_excel()
        
        # Test delete
        if app_id:
            self.test_delete_application(app_id)
        
        return self.get_results()

    def get_results(self):
        """Get test results summary"""
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
        else:
            print("⚠️  Some tests failed. Check details above.")
            
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0,
            "detailed_results": self.test_results
        }

def main():
    tester = JobTrackerAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if results["passed_tests"] == results["total_tests"] else 1

if __name__ == "__main__":
    sys.exit(main())