import React, { useState } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ApplicationForm({ onSubmit, onCancel, initialData = null }) {
  const [formData, setFormData] = useState(initialData || {
    date: new Date().toISOString().split('T')[0],
    position: '',
    vacancy_url: '',
    company: '',
    status: 'резюме отправлено',
    resume_file: '',
    notes: '',
  });

  const [resumeType, setResumeType] = useState(initialData?.resume_file ? 'text' : 'text');
  const [uploading, setUploading] = useState(false);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const response = await axios.post(`${API}/applications/upload-resume`, formDataUpload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      handleChange('resume_file', response.data.filename);
      toast.success('Файл загружен успешно!');
    } catch (error) {
      toast.error('Ошибка при загрузке файла');
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="date">Дата отклика *</Label>
        <Input
          id="date"
          data-testid="date-input"
          type="date"
          value={formData.date}
          onChange={(e) => handleChange('date', e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="position">Вакансия *</Label>
        <Input
          id="position"
          data-testid="position-input"
          type="text"
          placeholder="Например: Frontend Developer"
          value={formData.position}
          onChange={(e) => handleChange('position', e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="company">Компания *</Label>
        <Input
          id="company"
          data-testid="company-input"
          type="text"
          placeholder="Например: Google"
          value={formData.company}
          onChange={(e) => handleChange('company', e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Статус отбора *</Label>
        <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
          <SelectTrigger id="status" data-testid="status-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="резюме отправлено">Резюме отправлено</SelectItem>
            <SelectItem value="интервью">Интервью</SelectItem>
            <SelectItem value="оффер">Оффер</SelectItem>
            <SelectItem value="отказ">Отказ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="vacancy_url">Ссылка на вакансию (опционально)</Label>
        <Input
          id="vacancy_url"
          data-testid="vacancy-url-input"
          type="url"
          placeholder="https://..."
          value={formData.vacancy_url}
          onChange={(e) => handleChange('vacancy_url', e.target.value)}
        />
      </div>

      <div className="space-y-3">
        <Label>Резюме (опционально)</Label>
        <RadioGroup value={resumeType} onValueChange={setResumeType} className="flex gap-4">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="text" id="text" />
            <Label htmlFor="text" className="font-normal cursor-pointer">Ссылка или название</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="file" id="file" />
            <Label htmlFor="file" className="font-normal cursor-pointer">Загрузить файл</Label>
          </div>
        </RadioGroup>

        {resumeType === 'text' ? (
          <Input
            id="resume_file"
            data-testid="resume-file-input"
            type="text"
            placeholder="Название файла или ссылка на резюме"
            value={formData.resume_file}
            onChange={(e) => handleChange('resume_file', e.target.value)}
          />
        ) : (
          <div className="space-y-2">
            <Input
              id="resume_upload"
              data-testid="resume-upload-input"
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileUpload}
              disabled={uploading}
            />
            {uploading && <p className="text-sm text-gray-500">Загрузка файла...</p>}
            {formData.resume_file && !uploading && (
              <p className="text-sm text-green-600">✓ Файл загружен: {formData.resume_file}</p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Заметки (опционально)</Label>
        <Textarea
          id="notes"
          data-testid="notes-input"
          placeholder="Дополнительная информация..."
          value={formData.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          rows={4}
        />
      </div>

      <div className="flex gap-2 pt-4">
        <Button type="submit" data-testid="submit-application-button" className="flex-1 bg-blue-600 hover:bg-blue-700">
          {initialData ? 'Сохранить' : 'Добавить'}
        </Button>
        <Button type="button" data-testid="cancel-button" variant="outline" onClick={onCancel} className="flex-1">
          Отмена
        </Button>
      </div>
    </form>
  );
}