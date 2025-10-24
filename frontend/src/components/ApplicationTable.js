import React from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { ExternalLink, Trash2, FileText, Calendar, Building2, Briefcase, Edit, Download } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';

export default function ApplicationTable({ applications, onDelete, onEdit }) {
  const handleDownloadResume = async (filename) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/applications/resume/${filename}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Файл скачан!');
    } catch (error) {
      toast.error('Ошибка при скачивании файла');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'резюме отправлено':
        return 'bg-blue-100 text-blue-800';
      case 'интервью':
        return 'bg-yellow-100 text-yellow-800';
      case 'оффер':
        return 'bg-green-100 text-green-800';
      case 'отказ':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (applications.length === 0) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-12 text-center">
          <Briefcase className="h-12 w-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600 text-lg">Пока нет откликов</p>
          <p className="text-gray-500 text-sm mt-2">Добавьте свой первый отклик на вакансию</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => (
        <Card key={app.id} data-testid={`application-card-${app.id}`} className="shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800 mb-1" style={{ fontFamily: 'Manrope' }}>
                      {app.position}
                    </h3>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Building2 className="h-4 w-4" />
                      <span className="font-medium">{app.company}</span>
                    </div>
                  </div>
                  <span
                    data-testid={`status-badge-${app.id}`}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      app.status
                    )}`}
                  >
                    {app.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>{app.date}</span>
                </div>

                {app.vacancy_url && (
                  <a
                    href={app.vacancy_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 transition-colors duration-200"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Ссылка на вакансию
                  </a>
                )}

                {app.resume_file && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <FileText className="h-4 w-4" />
                      <span>{app.resume_file}</span>
                    </div>
                    {app.resume_file.includes('-') && app.resume_file.length > 30 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownloadResume(app.resume_file)}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 h-7 px-2"
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Скачать
                      </Button>
                    ) : null}
                  </div>
                )}

                {app.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">{app.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex md:flex-col gap-2">
                <Button
                  data-testid={`edit-button-${app.id}`}
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(app)}
                  className="text-gray-600 hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      data-testid={`delete-button-${app.id}`}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors duration-200"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Удалить отклик?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Вы уверены, что хотите удалить отклик на вакансию "{app.position}" в компании {app.company}? Это действие нельзя отменить.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Отмена</AlertDialogCancel>
                      <AlertDialogAction
                        data-testid={`confirm-delete-${app.id}`}
                        onClick={() => onDelete(app.id)}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Удалить
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}