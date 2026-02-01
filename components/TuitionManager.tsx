import React, { useState, useMemo, useEffect } from 'react';
import { ClassModel, PaymentModel, StudentModel } from '../types';
import { Card } from './ui/Card';
import { Filter, Edit, Check, X } from 'lucide-react';

interface TuitionManagerProps {
  students: StudentModel[];
  classes: ClassModel[];
  payments: PaymentModel[];
  savePayment: (payment: PaymentModel) => void;
}

export const TuitionManager: React.FC<TuitionManagerProps> = ({ students, classes, payments, savePayment }) => {
  // KHÔI PHỤC TRẠNG THÁI: Lấy tháng và lớp đã chọn từ localStorage
  const [selectedMonth, setSelectedMonth] = useState(() => {
    return localStorage.getItem('tuition_filter_month') || new Date().toISOString().slice(0, 7);
  });
  
  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    return localStorage.getItem('tuition_filter_class') || 'ALL';
  });
  
  // Lưu trạng thái bộ lọc mỗi khi thay đổi
  useEffect(() => {
    localStorage.setItem('tuition_filter_month', selectedMonth);
    localStorage.setItem('tuition_filter_class', selectedClassId);
  }, [selectedMonth, selectedClassId]);

  // State for the payment editing modal
  const [editingPayment, setEditingPayment] = useState<{studentId: string, amount: number, note: string} | null>(null);

  // Helper để lấy tên (từ cuối cùng) dùng cho việc sắp xếp
  const getFirstName = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    return parts.length > 0 ? parts[parts.length - 1] : '';
  };

  // Combine data to view status
  const tableData = useMemo(() => {
    // 1. Filter students by class and Active status
    let filteredStudents = students.filter(s => s.status === 'Active');
    if (selectedClassId !== 'ALL') {
      filteredStudents = filteredStudents.filter(s => s.classId === selectedClassId);
    }

    // 2. Sort by Name A-Z (Vietnamese Logic)
    filteredStudents.sort((a, b) => {
       const nameA = getFirstName(a.name);
       const nameB = getFirstName(b.name);
       const compareResult = nameA.localeCompare(nameB, 'vi');
       if (compareResult === 0) {
           return a.name.localeCompare(b.name, 'vi');
       }
       return compareResult;
    });

    return filteredStudents.map(student => {
      const cls = classes.find(c => c.id === student.classId);
      const tuitionFee = cls ? cls.tuitionFee : 0;
      
      // Find existing payment record
      const payment = payments.find(p => p.studentId === student.id && p.month === selectedMonth);
      
      const amountPaid = payment ? payment.amountPaid : 0;
      const amountDue = payment ? payment.amountDue : tuitionFee;
      const isPaid = amountPaid >= amountDue;
      const status = isPaid ? 'Đã đủ' : (amountPaid > 0 ? 'Thiếu' : 'Chưa đóng');
      
      return {
        student,
        cls,
        tuitionFee,
        amountDue,
        amountPaid,
        status,
        note: payment?.note || '',
        paymentId: payment?.id
      };
    });
  }, [students, classes, payments, selectedMonth, selectedClassId]);

  const handleEditClick = (data: any) => {
    setEditingPayment({
      studentId: data.student.id,
      amount: data.amountPaid,
      note: data.note
    });
  };

  const handleSavePayment = () => {
    if (!editingPayment) return;

    const row = tableData.find(d => d.student.id === editingPayment.studentId);
    if (!row) return;

    const paymentData: PaymentModel = {
      id: row.paymentId || `P${Date.now()}`,
      studentId: editingPayment.studentId,
      month: selectedMonth,
      amountDue: row.amountDue,
      amountPaid: editingPayment.amount,
      note: editingPayment.note
    };

    savePayment(paymentData);
    setEditingPayment(null);
  };

  // Quick stats for the filtered view
  const viewStats = useMemo(() => {
    const total = tableData.length;
    const paid = tableData.filter(d => d.status === 'Đã đủ').length;
    return { total, paid, unpaid: total - paid };
  }, [tableData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-800">Thu Học Phí</h2>
          <p className="text-gray-500 text-sm mt-1">Quản lý thu tiền theo tháng</p>
        </div>
        
        <div className="flex flex-row gap-2 w-full">
          <div className="flex flex-col flex-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 mb-1">Tháng</label>
            <input
              type="month"
              className="w-full px-2 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white text-sm"
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
            />
          </div>
          <div className="flex flex-col flex-1">
            <label className="text-[10px] uppercase font-bold text-gray-500 mb-1">Lớp</label>
            <div className="relative">
              <select
                className="w-full pl-3 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white appearance-none text-sm"
                value={selectedClassId}
                onChange={e => setSelectedClassId(e.target.value)}
              >
                <option value="ALL">Tất cả</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <Filter className="absolute right-2 top-2.5 text-gray-400 pointer-events-none" size={14} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 md:gap-4">
        <div className="bg-white p-3 md:p-4 rounded-lg border border-gray-200 text-center shadow-sm">
          <span className="block text-gray-500 text-xs md:text-sm">Học sinh</span>
          <span className="text-lg md:text-xl font-bold text-gray-800">{viewStats.total}</span>
        </div>
        <div className="bg-green-50 p-3 md:p-4 rounded-lg border border-green-100 text-center shadow-sm">
          <span className="block text-green-600 text-xs md:text-sm">Đã đủ</span>
          <span className="text-lg md:text-xl font-bold text-green-700">{viewStats.paid}</span>
        </div>
        <div className="bg-red-50 p-3 md:p-4 rounded-lg border border-red-100 text-center shadow-sm">
          <span className="block text-red-600 text-xs md:text-sm">Thiếu</span>
          <span className="text-lg md:text-xl font-bold text-red-700">{viewStats.unpaid}</span>
        </div>
      </div>

      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px] md:min-w-0">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-xs uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold w-12 text-center">STT</th>
                <th className="py-3 px-4 font-semibold">Học Sinh</th>
                <th className="py-3 px-4 font-semibold text-right">Phải Đóng</th>
                <th className="py-3 px-4 font-semibold text-right">Đã Đóng</th>
                <th className="py-3 px-4 font-semibold text-center">TT</th>
                <th className="py-3 px-4 font-semibold text-center w-16">Sửa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {tableData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">Chưa có dữ liệu.</td>
                </tr>
              ) : (
                tableData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4 text-center text-gray-400 text-xs">{idx + 1}</td>
                    <td className="py-3 px-4">
                        <div className="font-medium text-gray-800">{row.student.name}</div>
                        <div className="text-xs text-gray-500">{row.cls?.name}</div>
                        {row.note && <div className="text-xs text-indigo-500 italic mt-0.5 truncate max-w-[120px]">{row.note}</div>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-600">
                      {row.amountDue.toLocaleString('vi-VN')}
                    </td>
                    <td className={`py-3 px-4 text-right font-mono font-bold ${row.amountPaid >= row.amountDue ? 'text-green-600' : 'text-gray-800'}`}>
                      {row.amountPaid.toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-[10px] font-bold inline-block min-w-[60px] text-center ${
                        row.status === 'Đã đủ' ? 'bg-green-100 text-green-700' :
                        row.status === 'Thiếu' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleEditClick(row)}
                        className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition active:bg-blue-200"
                      >
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Optimized Modal */}
      {editingPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end md:items-center justify-center z-[60] p-0 md:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full md:rounded-xl rounded-t-2xl shadow-2xl max-w-sm md:w-full p-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Cập nhật đóng tiền</h3>
                <button onClick={() => setEditingPayment(null)} className="p-1 text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền đã đóng</label>
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="w-full px-3 py-3 border rounded-xl font-mono text-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingPayment.amount}
                  onChange={e => setEditingPayment({...editingPayment, amount: Number(e.target.value)})}
                  autoFocus
                />
                <span className="absolute right-3 top-3.5 text-gray-500 text-sm font-medium">VND</span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
              <input
                type="text"
                className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="VD: CK Vietcombank"
                value={editingPayment.note}
                onChange={e => setEditingPayment({...editingPayment, note: e.target.value})}
              />
            </div>

            <div className="flex gap-3 mb-4 md:mb-0">
              <button
                onClick={handleSavePayment}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 flex justify-center items-center gap-2 shadow-lg shadow-indigo-200 active:scale-95 transition"
              >
                <Check size={18} /> Lưu Lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};