import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export default function ApplicationForm({ onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    position: '',
    vacancy_url: '',
    company: '',
    status: 'резюме отправлено',
    resume_file: '',
    notes: '',
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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

      <div className="space-y-2">
        <Label htmlFor="resume_file">Файл с резюме (опционально)</Label>
        <Input
          id="resume_file"
          data-testid="resume-file-input"
          type="text"
          placeholder="Название файла или ссылка"
          value={formData.resume_file}
          onChange={(e) => handleChange('resume_file', e.target.value)}
        />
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
          Добавить
        </Button>
        <Button type="button" data-testid="cancel-button" variant="outline" onClick={onCancel} className="flex-1">
          Отмена
        </Button>
      </div>
    </form>
  );
}