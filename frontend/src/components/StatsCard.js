import React from 'react';
import { Card, CardContent } from './ui/card';

export default function StatsCard({ applications }) {
  const totalApplications = applications.length;
  const sentCount = applications.filter(app => app.status === 'резюме отправлено').length;
  const interviewCount = applications.filter(app => app.status === 'интервью').length;
  const offerCount = applications.filter(app => app.status === 'оффер').length;
  const rejectedCount = applications.filter(app => app.status === 'отказ').length;

  const stats = [
    { label: 'Всего откликов', count: totalApplications, color: 'bg-blue-100 text-blue-800' },
    { label: 'Резюме отправлено', count: sentCount, color: 'bg-gray-100 text-gray-800' },
    { label: 'Интервью', count: interviewCount, color: 'bg-yellow-100 text-yellow-800' },
    { label: 'Оффер', count: offerCount, color: 'bg-green-100 text-green-800' },
    { label: 'Отказ', count: rejectedCount, color: 'bg-red-100 text-red-800' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      {stats.map((stat, index) => (
        <Card key={index} className="shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-6 text-center">
            <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${stat.color} mb-3`}>
              <span className="text-2xl font-bold" style={{ fontFamily: 'Manrope' }}>{stat.count}</span>
            </div>
            <p className="text-sm text-gray-600 font-medium">{stat.label}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}