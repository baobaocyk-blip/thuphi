import React, { useState } from 'react';
import { ClassModel } from '../types';
import { Card } from './ui/Card';
import { Plus, Trash2, Edit, X, Check, Clock } from 'lucide-react';

interface ClassManagerProps {
  classes: ClassModel[];
  addClass: (cls: ClassModel) => void;
  updateClass: (cls: ClassModel) => void;
  deleteClass: (id: string) => void;
}

export const ClassManager: React.FC<ClassManagerProps> = ({ classes, addClass, updateClass, deleteClass }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassModel | null>(null);

  const [newClass, setNewClass] = useState<Partial<ClassModel>>({
    name: '',
    teacher: '',
    tuitionFee: 0,
    schedule: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newClass.name && newClass.tuitionFee) {
      addClass({
        id: `C${Date.now()}`,
        name: newClass.name,
        teacher: newClass.teacher || '',
        tuitionFee: Number(newClass.tuitionFee),
        schedule: newClass.schedule || ''
      });
      setNewClass({ name: '', teacher: '', tuitionFee: 0, schedule: '' });
      setIsAdding(false);
    }
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingClass) {
      updateClass(editingClass);
      setEditingClass(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800">Danh Sách Lớp Học</h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition shadow-sm active:scale-95"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Thêm Lớp</span>
          <span className="sm:hidden">Thêm</span>
        </button>
      </div>

      {isAdding && (
        <Card className="mb-6 bg-indigo-50 border-indigo-100">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên Lớp</label>
              <input
                type="text"
                placeholder="VD: Toán 9A"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newClass.name}
                onChange={e => setNewClass({...newClass, name: e.target.value})}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Giáo Viên</label>
              <input
                type="text"
                placeholder="VD: Thầy Hùng"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newClass.teacher}
                onChange={e => setNewClass({...newClass, teacher: e.target.value})}
              />
            </div>
             <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lịch học</label>
              <input
                type="text"
                placeholder="VD: T2, T4 (17h-19h)"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newClass.schedule}
                onChange={e => setNewClass({...newClass, schedule: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Học Phí / Tháng</label>
              <input
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="500000"
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                value={newClass.tuitionFee || ''}
                onChange={e => setNewClass({...newClass, tuitionFee: Number(e.target.value)})}
                required
              />
            </div>
            <div className="flex gap-2 lg:col-span-4 justify-end">
               <button type="button" onClick={() => setIsAdding(false)} className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50">Hủy</button>
              <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 shadow-sm">Lưu Lớp Mới</button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map(cls => (
          <div key={cls.id} className="bg-white p-5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition group relative overflow-hidden">
             {/* Decorative element */}
             <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-bl-full z-0"></div>
             
            <div className="flex justify-between items-start mb-3 relative z-10">
              <h3 className="text-lg font-bold text-gray-800">{cls.name}</h3>
              <div className="flex gap-1">
                <button 
                  onClick={() => setEditingClass(cls)}
                  className="text-gray-300 hover:text-blue-600 p-2 rounded-md hover:bg-blue-50 transition"
                  title="Sửa"
                >
                  <Edit size={18} />
                </button>
                <button 
                  onClick={() => deleteClass(cls.id)}
                  className="text-gray-300 hover:text-red-500 p-2 rounded-md hover:bg-red-50 transition"
                  title="Xóa"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            <div className="text-sm text-gray-600 space-y-2 relative z-10">
              <p>GV: <span className="font-medium text-gray-800">{cls.teacher}</span></p>
              <div className="flex items-start gap-2 text-gray-500">
                <Clock size={16} className="mt-0.5 flex-shrink-0" />
                <span>{cls.schedule || <span className="italic text-gray-400">Chưa có lịch</span>}</span>
              </div>
              <p className="pt-2 border-t border-gray-100 flex justify-between items-center">
                  <span>Học phí:</span>
                  <span className="font-bold text-indigo-600 text-lg">{cls.tuitionFee.toLocaleString('vi-VN')} đ</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editingClass && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end md:items-center justify-center z-[60] p-0 md:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full md:rounded-xl rounded-t-2xl shadow-2xl max-w-sm md:w-full p-6 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Cập nhật Lớp Học</h3>
                <button onClick={() => setEditingClass(null)} className="p-1 text-gray-400 hover:text-gray-600">
                    <X size={24} />
                </button>
            </div>
            
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên Lớp</label>
                <input
                  type="text"
                  className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingClass.name}
                  onChange={e => setEditingClass({...editingClass, name: e.target.value})}
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giáo Viên</label>
                <input
                  type="text"
                  className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingClass.teacher}
                  onChange={e => setEditingClass({...editingClass, teacher: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lịch Học</label>
                <input
                  type="text"
                  placeholder="VD: T2, T4 (17h-19h)"
                  className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingClass.schedule || ''}
                  onChange={e => setEditingClass({...editingClass, schedule: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Học Phí</label>
                <div className="relative">
                  <input
                    type="number"
                    className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                    value={editingClass.tuitionFee}
                    onChange={e => setEditingClass({...editingClass, tuitionFee: Number(e.target.value)})}
                    required
                  />
                   <span className="absolute right-3 top-3.5 text-gray-500 text-sm font-medium">VND</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 flex justify-center items-center gap-2 shadow-lg shadow-indigo-200 active:scale-95 transition"
                >
                  <Check size={18} /> Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};