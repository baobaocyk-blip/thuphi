import React, { useMemo } from 'react';
import { ClassModel, PaymentModel, StudentModel } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card } from './ui/Card';
import { DollarSign, Users, AlertCircle, CheckCircle, Cloud, RefreshCw, ArrowUpCircle, Zap, Save, Clock, GraduationCap, TrendingUp } from 'lucide-react';

interface DashboardProps {
  students: StudentModel[];
  classes: ClassModel[];
  payments: PaymentModel[];
  syncStatus: {
    url: string;
    lastSynced: string | null;
    isSyncing: boolean;
    hasUnsavedChanges: boolean;
    showSyncReminder: boolean;
  };
  onSync: () => void;
  onFetch: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  students, 
  classes, 
  payments, 
  syncStatus,
  onSync,
  onFetch 
}) => {
  const currentMonth = new Date().toISOString().slice(0, 7);

  // Helper để xác định cấp học dựa trên tên lớp
  // 6, 7, 8, 9 -> THCS
  // 10, 11, 12 -> THPT
  const getLevel = (className: string) => {
    const name = className.toLowerCase();
    if (name.includes('6') || name.includes('7') || name.includes('8') || name.includes('9')) {
      return 'THCS';
    }
    if (name.includes('10') || name.includes('11') || name.includes('12')) {
      return 'THPT';
    }
    return 'OTHER'; // Các lớp khác (Tiếng Anh, Kỹ năng...)
  };

  const stats = useMemo(() => {
    const activeStudents = students.filter(s => s.status === 'Active');
    const thisMonthPayments = payments.filter(p => p.month === currentMonth);
    
    let totalRevenue = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    
    // Stats theo cấp
    let revenueTHCS = 0;
    let revenueTHPT = 0;
    let revenueOther = 0;
    let countTHCS = 0;
    let countTHPT = 0;

    const processedStudentIds = new Set();

    // Duyệt qua các khoản thanh toán của tháng này để tính doanh thu
    thisMonthPayments.forEach(p => {
      totalRevenue += p.amountPaid;
      if (p.amountPaid >= p.amountDue) paidCount++;
      else unpaidCount++;
      processedStudentIds.add(p.studentId);

      // Xác định cấp học của học sinh này
      const student = students.find(s => s.id === p.studentId);
      if (student) {
        const cls = classes.find(c => c.id === student.classId);
        if (cls) {
          const level = getLevel(cls.name);
          if (level === 'THCS') revenueTHCS += p.amountPaid;
          else if (level === 'THPT') revenueTHPT += p.amountPaid;
          else revenueOther += p.amountPaid;
        }
      }
    });

    // Duyệt qua danh sách học sinh active để đếm số lượng chưa đóng và phân loại số lượng HS
    activeStudents.forEach(s => {
      if (!processedStudentIds.has(s.id)) unpaidCount++;
      
      const cls = classes.find(c => c.id === s.classId);
      if (cls) {
        const level = getLevel(cls.name);
        if (level === 'THCS') countTHCS++;
        else if (level === 'THPT') countTHPT++;
      }
    });

    return {
      totalStudents: activeStudents.length,
      totalRevenue,
      paidCount,
      unpaidCount,
      revenueTHCS,
      revenueTHPT,
      revenueOther,
      countTHCS,
      countTHPT
    };
  }, [students, payments, currentMonth, classes]);

  const chartData = [
    { name: 'Đã đóng', value: stats.paidCount, color: '#22c55e' },
    { name: 'Chưa đóng', value: stats.unpaidCount, color: '#ef4444' },
  ];
  
  // Dữ liệu biểu đồ cấp học (có thể dùng sau, hiện tại hiển thị card)
  const levelData = [
    { name: 'THCS', revenue: stats.revenueTHCS, count: stats.countTHCS, color: '#3b82f6' },
    { name: 'THPT', revenue: stats.revenueTHPT, count: stats.countTHPT, color: '#8b5cf6' },
    ...(stats.revenueOther > 0 ? [{ name: 'Khác', revenue: stats.revenueOther, count: 0, color: '#64748b' }] : [])
  ];

  // Xác định giao diện trạng thái Cloud
  const getCloudStatusUI = () => {
    if (!syncStatus.url) {
        return {
            bg: 'bg-gray-50 border-gray-200',
            iconBg: 'bg-gray-400',
            title: 'Chưa kết nối Cloud',
            desc: 'Dữ liệu chỉ lưu tạm trên máy này',
            action: null
        };
    }
    if (syncStatus.isSyncing) {
        return {
            bg: 'bg-blue-50 border-blue-200',
            iconBg: 'bg-blue-500',
            title: 'Đang đồng bộ...',
            desc: 'Vui lòng chờ trong giây lát',
            action: <RefreshCw size={16} className="animate-spin text-blue-600"/>
        };
    }
    if (syncStatus.showSyncReminder) {
        return {
            bg: 'bg-red-50 border-red-200 animate-pulse',
            iconBg: 'bg-red-500',
            title: '⚠️ CẦN LƯU NGAY',
            desc: 'Đã 5 phút bạn chưa lưu dữ liệu!',
            action: (
                <button onClick={onSync} className="flex items-center gap-2 bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-md hover:bg-red-700 active:scale-95 transition">
                    <Save size={14} /> Lưu ngay
                </button>
            )
        };
    }
    if (syncStatus.hasUnsavedChanges) {
        return {
            bg: 'bg-amber-50 border-amber-200',
            iconBg: 'bg-amber-500',
            title: 'Có thay đổi mới',
            desc: 'Dữ liệu chưa được đẩy lên Cloud',
            action: (
                <button onClick={onSync} className="flex items-center gap-2 bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm hover:bg-amber-600 active:scale-95 transition">
                    <Save size={14} /> Lưu
                </button>
            )
        };
    }
    return {
        bg: 'bg-green-50 border-green-200',
        iconBg: 'bg-green-500',
        title: 'Đã đồng bộ an toàn',
        desc: syncStatus.lastSynced ? `Lần cuối: ${syncStatus.lastSynced}` : 'Sẵn sàng',
        action: (
            <div className="flex items-center gap-1 text-green-700 text-xs font-bold bg-white px-2 py-1 rounded border border-green-100">
                <CheckCircle size={12} /> Đã lưu
            </div>
        )
    };
  };

  const statusUI = getCloudStatusUI();

  return (
    <div className="space-y-6">
      {/* Cloud Sync Status Widget */}
      <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4 transition-all duration-300 ${statusUI.bg}`}>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className={`p-2.5 rounded-full text-white shadow-sm flex-shrink-0 ${statusUI.iconBg}`}>
            <Cloud size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
                <h4 className={`font-bold text-sm ${syncStatus.showSyncReminder ? 'text-red-700' : 'text-gray-800'}`}>
                    {statusUI.title}
                </h4>
            </div>
            <p className="text-xs text-gray-500">
              {statusUI.desc}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto justify-end">
            {statusUI.action}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-indigo-100 text-xs font-medium uppercase tracking-wider">Doanh Thu Tháng {currentMonth.split('-')[1]}</p>
              <h3 className="text-3xl font-bold mt-2">{stats.totalRevenue.toLocaleString('vi-VN')} đ</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-xl">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-400 text-xs font-medium uppercase tracking-wider">Học sinh đang học</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-800">{stats.totalStudents}</h3>
            </div>
            <div className="p-2 bg-gray-50 rounded-xl">
              <Users size={24} className="text-gray-400" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-green-500 text-xs font-medium uppercase tracking-wider">Đã đóng đủ</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-800">{stats.paidCount}</h3>
            </div>
            <div className="p-2 bg-green-50 rounded-xl">
              <CheckCircle size={24} className="text-green-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-red-500 text-xs font-medium uppercase tracking-wider">Chưa hoàn tất</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-800">{stats.unpaidCount}</h3>
            </div>
            <div className="p-2 bg-red-50 rounded-xl">
              <AlertCircle size={24} className="text-red-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Thống kê phân cấp */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card THCS */}
        <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm flex items-center justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
            <div className="z-10">
                <div className="flex items-center gap-2 mb-2">
                    <span className="bg-blue-100 text-blue-700 p-1.5 rounded-lg"><GraduationCap size={18}/></span>
                    <h4 className="font-bold text-gray-700">Khối THCS (6-9)</h4>
                </div>
                <div className="flex items-baseline gap-2">
                     <span className="text-2xl font-bold text-gray-800">{stats.revenueTHCS.toLocaleString('vi-VN')} đ</span>
                     <span className="text-xs text-gray-500 font-medium">({stats.countTHCS} HS)</span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 mt-3 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: `${stats.totalRevenue ? (stats.revenueTHCS / stats.totalRevenue) * 100 : 0}%` }}></div>
                </div>
            </div>
        </div>

        {/* Card THPT */}
        <div className="bg-white p-5 rounded-2xl border border-purple-100 shadow-sm flex items-center justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-purple-50 rounded-bl-full -mr-4 -mt-4 z-0"></div>
            <div className="z-10">
                <div className="flex items-center gap-2 mb-2">
                    <span className="bg-purple-100 text-purple-700 p-1.5 rounded-lg"><TrendingUp size={18}/></span>
                    <h4 className="font-bold text-gray-700">Khối THPT (10-12)</h4>
                </div>
                <div className="flex items-baseline gap-2">
                     <span className="text-2xl font-bold text-gray-800">{stats.revenueTHPT.toLocaleString('vi-VN')} đ</span>
                     <span className="text-xs text-gray-500 font-medium">({stats.countTHPT} HS)</span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 mt-3 rounded-full overflow-hidden">
                    <div className="bg-purple-500 h-full rounded-full" style={{ width: `${stats.totalRevenue ? (stats.revenueTHPT / stats.totalRevenue) * 100 : 0}%` }}></div>
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Tình Trạng Thu Phí">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip formatter={(value) => [`${value} học sinh`, 'Số lượng']} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Cài Đặt Đồng Bộ">
          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
               <div className="p-3 bg-white rounded-lg text-indigo-600 shadow-sm"><Clock size={24}/></div>
               <div>
                  <h4 className="font-bold text-indigo-900 text-sm">Nhắc nhở thông minh</h4>
                  <p className="text-xs text-indigo-800 leading-relaxed mt-1">
                    Hệ thống sẽ không tự động lưu đè. Thay vào đó, nếu bạn quên lưu sau 5 phút, App sẽ hiện thông báo màu đỏ nhắc nhở để bạn quyết định.
                  </p>
               </div>
            </div>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <h4 className="font-bold text-gray-700 text-xs uppercase mb-2">Lưu ý an toàn:</h4>
                <p className="text-[11px] text-gray-600 leading-relaxed">
                    Luôn nhớ bấm nút <b>Lưu lên Cloud</b> trước khi tắt máy để đảm bảo dữ liệu được an toàn tuyệt đối trên Google Sheets.
                </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};