import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Plus, LogOut, Download, Filter } from 'lucide-react';
import ApplicationForm from '../components/ApplicationForm';
import ApplicationTable from '../components/ApplicationTable';
import StatsCard from '../components/StatsCard';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Input } from '../components/ui/input';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ onLogout }) {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const username = localStorage.getItem('username');

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/applications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          sort_by: sortBy,
          sort_order: sortOrder,
        },
      });
      setApplications(response.data);
      applyFilters(response.data);
    } catch (error) {
      toast.error('Ошибка при загрузке откликов');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [sortBy, sortOrder]);

  useEffect(() => {
    applyFilters(applications);
  }, [statusFilter, companyFilter, applications]);

  const applyFilters = (apps) => {
    let filtered = [...apps];

    if (statusFilter !== 'all') {
      filtered = filtered.filter((app) => app.status === statusFilter);
    }

    if (companyFilter) {
      filtered = filtered.filter((app) =>
        app.company.toLowerCase().includes(companyFilter.toLowerCase())
      );
    }

    setFilteredApplications(filtered);
  };

  const handleAddApplication = async (data) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/applications`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success('Отклик добавлен успешно!');
      setShowForm(false);
      fetchApplications();
    } catch (error) {
      toast.error('Ошибка при добавлении отклика');
    }
  };

  const handleUpdateApplication = async (data) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/applications/${editingApplication.id}`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success('Отклик обновлен успешно!');
      setEditingApplication(null);
      fetchApplications();
    } catch (error) {
      toast.error('Ошибка при обновлении отклика');
    }
  };

  const handleDeleteApplication = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/applications/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      toast.success('Отклик удален');
      fetchApplications();
    } catch (error) {
      toast.error('Ошибка при удалении отклика');
    }
  };

  const handleEditApplication = (app) => {
    setEditingApplication(app);
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/applications/export/excel`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'applications.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Файл успешно экспортирован!');
    } catch (error) {
      toast.error('Ошибка при экспорте файла');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-lg text-gray-600">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-2" style={{ fontFamily: 'Manrope' }}>
                Откликатор
              </h1>
              <p className="text-gray-600">Привет, {username}! Здесь вы можете управлять своими откликами</p>
            </div>
            <div className="flex gap-2">
              <Button
                data-testid="add-application-button"
                onClick={() => setShowForm(true)}
                className="bg-blue-600 hover:bg-blue-700 transition-colors duration-200"
              >
                <Plus className="mr-2 h-4 w-4" />
                Добавить отклик
              </Button>
              <Button
                data-testid="export-button"
                onClick={handleExport}
                variant="outline"
                className="transition-colors duration-200"
                disabled={applications.length === 0}
              >
                <Download className="mr-2 h-4 w-4" />
                Экспорт
              </Button>
              <Button
                data-testid="logout-button"
                onClick={onLogout}
                variant="outline"
                className="transition-colors duration-200"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Выход
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <StatsCard applications={applications} />

        {/* Filters */}
        <div className="mb-6 p-6 bg-white rounded-lg shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-800">Фильтры и сортировка</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm text-gray-600 mb-2 block">Статус</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger data-testid="status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="резюме отправлено">Резюме отправлено</SelectItem>
                  <SelectItem value="интервью">Интервью</SelectItem>
                  <SelectItem value="оффер">Оффер</SelectItem>
                  <SelectItem value="отказ">Отказ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-2 block">Компания</label>
              <Input
                data-testid="company-filter"
                placeholder="Поиск по компании"
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-2 block">Сортировать по</label>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger data-testid="sort-by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Дата</SelectItem>
                  <SelectItem value="company">Компания</SelectItem>
                  <SelectItem value="status">Статус</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-2 block">Порядок</label>
              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger data-testid="sort-order">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">По возрастанию</SelectItem>
                  <SelectItem value="desc">По убыванию</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Table */}
        <ApplicationTable
          applications={filteredApplications}
          onDelete={handleDeleteApplication}
          onEdit={handleEditApplication}
        />

        {/* Add Application Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Добавить новый отклик</DialogTitle>
            </DialogHeader>
            <ApplicationForm
              onSubmit={handleAddApplication}
              onCancel={() => setShowForm(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Edit Application Dialog */}
        <Dialog open={!!editingApplication} onOpenChange={() => setEditingApplication(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Редактировать отклик</DialogTitle>
            </DialogHeader>
            <ApplicationForm
              initialData={editingApplication}
              onSubmit={handleUpdateApplication}
              onCancel={() => setEditingApplication(null)}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}