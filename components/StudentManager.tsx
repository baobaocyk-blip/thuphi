import React, { useState, useEffect } from 'react';
import { ClassModel, StudentModel } from '../types';
import { Card } from './ui/Card';
import { Plus, Search, Filter, Trash2, AlertTriangle, X, List, UserPlus, Edit, Check } from 'lucide-react';

interface StudentManagerProps {
  students: StudentModel[];
  classes: ClassModel[];
  addStudent: (student: StudentModel) => void;
  updateStudent: (student: StudentModel) => void;
  deleteStudent: (id: string) => void;
}

export const StudentManager: React.FC<StudentManagerProps> = ({ students, classes, addStudent, updateStudent, deleteStudent }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [addMode, setAddMode] = useState<'SINGLE' | 'BULK'>('SINGLE'); // Chế độ thêm: 1 người hoặc nhiều người
  const [filterClass, setFilterClass] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  
  // State quản lý học sinh đang cần xóa/sửa
  const [studentToDelete, setStudentToDelete] = useState<StudentModel | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentModel | null>(null);

  // State cho thêm 1 học sinh
  const [newStudent, setNewStudent] = useState<Partial<StudentModel>>({
    name: '',
    classId: '',
    parentPhone: '',
    status: 'Active'
  });

  // State cho thêm nhiều học sinh
  const [bulkNames, setBulkNames] = useState('');
  const [bulkClassId, setBulkClassId] = useState('');

  // Khi mở form thêm, nếu đang lọc lớp nào thì default chọn lớp đó
  useEffect(() => {
    if (isAdding) {
      const defaultClassId = filterClass !== 'ALL' ? filterClass : (classes[0]?.id || '');
      setNewStudent(prev => ({ ...prev, classId: defaultClassId }));
      setBulkClassId(defaultClassId);
    }
  }, [isAdding, filterClass, classes]);

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStudent.name && newStudent.classId) {
      addStudent({
        id: `S${Date.now()}`,
        name: newStudent.name,
        classId: newStudent.classId,
        parentPhone: newStudent.parentPhone || '',
        status: newStudent.status as 'Active' | 'Inactive' || 'Active'
      });
      setNewStudent({
        name: '',
        classId: newStudent.classId, // Giữ lại lớp cũ để nhập tiếp cho tiện
        parentPhone: '',
        status: 'Active'
      });
      // Không đóng form ngay để nhập tiếp, có thể hiện thông báo nhỏ nếu cần
    }
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkNames.trim() && bulkClassId) {
        const names = bulkNames.split(/\n/).map(n => n.trim()).filter(n => n.length > 0);
        
        names.forEach((name, index) => {
            addStudent({
                id: `S${Date.now() + index}`, // Đảm bảo ID không trùng
                name: name,
                classId: bulkClassId,
                parentPhone: '',
                status: 'Active'
            });
        });

        setBulkNames('');
        setIsAdding(false);
    }
  };

  const handleUpdateStudent = (e: React.FormEvent) => {
      e.preventDefault();
      if(editingStudent) {
          updateStudent(editingStudent);
          setEditingStudent(null);
      }
  }

  const handleConfirmDelete = () => {
    if (studentToDelete) {
      deleteStudent(studentToDelete.id);
      setStudentToDelete(null);
    }
  };

  // Helper để lấy tên (từ cuối cùng) dùng cho việc sắp xếp
  const getFirstName = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/); // Tách bằng khoảng trắng
    return parts.length > 0 ? parts[parts.length - 1] : '';
  };

  const filteredStudents = students
    .filter(s => {
      const matchClass = filterClass === 'ALL' || s.classId === filterClass;
      const studentName = String(s.name || '').toLowerCase();
      const studentPhone = String(s.parentPhone || '');
      const matchSearch = studentName.includes(searchTerm.toLowerCase()) || studentPhone.includes(searchTerm);
      return matchClass && matchSearch;
    })
    .sort((a, b) => {
      const nameA = getFirstName(a.name);
      const nameB = getFirstName(b.name);
      // So sánh theo tên (localeCompare hỗ trợ tiếng Việt tốt: a á à...)
      const compareResult = nameA.localeCompare(nameB, 'vi');
      
      // Nếu tên trùng nhau thì so sánh cả họ tên đầy đủ
      if (compareResult === 0) {
        return a.name.localeCompare(b.name, 'vi');
      }
      return compareResult;
    });

  const getClassName = (id: string) => classes.find(c => c.id === id)?.name || 'N/A';

  return (
    <div className="space-y-6">
      <div className="flex flex-row justify-between items-center gap-4">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800">Danh Sách</h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-indigo-600 text-white px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition shadow-sm text-sm active:scale-95"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Thêm Học Sinh</span>
          <span className="sm:hidden">Thêm</span>
        </button>
      </div>

      {isAdding && (
        <Card className="mb-6 bg-indigo-50 border-indigo-100 animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="flex gap-4 border-b border-indigo-200 pb-3 mb-4">
             <button 
                type="button"
                onClick={() => setAddMode('SINGLE')}
                className={`flex items-center gap-2 text-sm font-bold pb-1 transition-colors ${addMode === 'SINGLE' ? 'text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
             >
                <UserPlus size={16} /> Thêm từng em
             </button>
             <button 
                type="button"
                onClick={() => setAddMode('BULK')}
                className={`flex items-center gap-2 text-sm font-bold pb-1 transition-colors ${addMode === 'BULK' ? 'text-indigo-700 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
             >
                <List size={16} /> Thêm nhanh (Nhiều HS)
             </button>
          </div>

          {addMode === 'SINGLE' ? (
              <form onSubmit={handleSingleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Họ Tên</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newStudent.name}
                    onChange={e => setNewStudent({...newStudent, name: e.target.value})}
                    placeholder="VD: Nguyễn Văn A"
                    required
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Lớp Học</label>
                  <select
                    className="w-full px-3 py-2 border rounded-md bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newStudent.classId}
                    onChange={e => setNewStudent({...newStudent, classId: e.target.value})}
                    required
                  >
                    <option value="" disabled>-- Chọn lớp --</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SĐT Phụ Huynh</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newStudent.parentPhone}
                    onChange={e => setNewStudent({...newStudent, parentPhone: e.target.value})}
                    placeholder="09xx..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng Thái</label>
                  <select
                    className="w-full px-3 py-2 border rounded-md bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={newStudent.status}
                    onChange={e => setNewStudent({...newStudent, status: e.target.value as 'Active' | 'Inactive'})}
                  >
                    <option value="Active">Đang học</option>
                    <option value="Inactive">Đã nghỉ</option>
                  </select>
                </div>
                <div className="md:col-span-2 flex justify-end gap-2 mt-2">
                  <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-md text-gray-700">Đóng</button>
                  <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 shadow-sm">Lưu & Thêm tiếp</button>
                </div>
              </form>
          ) : (
              <form onSubmit={handleBulkSubmit} className="space-y-4">
                  <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800 border border-blue-100">
                    <p>💡 <b>Mẹo:</b> Copy danh sách tên từ Excel hoặc Zalo và dán vào đây. Mỗi dòng là 1 tên học sinh.</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Lớp Để Thêm Vào</label>
                    <select
                        className="w-full px-3 py-2 border rounded-md bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-bold"
                        value={bulkClassId}
                        onChange={e => setBulkClassId(e.target.value)}
                        required
                    >
                        <option value="" disabled>-- Chọn lớp --</option>
                        {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Danh Sách Tên (Mỗi tên 1 dòng)</label>
                    <textarea
                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none h-32"
                        value={bulkNames}
                        onChange={e => setBulkNames(e.target.value)}
                        placeholder="Nguyễn Văn A&#10;Trần Thị B&#10;Lê Văn C"
                        required
                    />
                  </div>

                  <div className="flex justify-end gap-2 mt-2">
                    <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-md text-gray-700">Hủy</button>
                    <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 shadow-sm">Thêm Tất Cả</button>
                  </div>
              </form>
          )}
        </Card>
      )}

      <Card className="!p-4">
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm tên hoặc SĐT..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative w-full md:w-auto">
                <Filter className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <select
                className="w-full md:w-auto pl-9 pr-8 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white appearance-none"
                value={filterClass}
                onChange={e => setFilterClass(e.target.value)}
                >
                <option value="ALL">Tất cả các lớp</option>
                {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                ))}
                </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto -mx-4 md:mx-0">
          <table className="w-full text-left min-w-[600px] md:min-w-0">
            <thead>
              <tr className="border-b border-gray-100 text-gray-500 text-sm">
                <th className="pl-4 pb-3 font-medium w-12 text-center">STT</th>
                <th className="pb-3 font-medium">Họ Tên</th>
                <th className="pb-3 font-medium">Lớp</th>
                <th className="pb-3 font-medium">SĐT Phụ Huynh</th>
                <th className="pb-3 font-medium">Trạng Thái</th>
                <th className="pr-4 pb-3 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500">
                    Không tìm thấy học sinh nào.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="pl-4 py-3 text-sm text-gray-400 text-center">{idx + 1}</td>
                    <td className="py-3 font-medium text-gray-800">
                        <div>{student.name}</div>
                        <div className="text-xs text-gray-400 font-mono md:hidden">{student.id}</div>
                    </td>
                    <td className="py-3 text-sm text-gray-600">{getClassName(student.classId)}</td>
                    <td className="py-3 text-sm text-gray-600">
                        <a href={`tel:${student.parentPhone}`} className="text-blue-600 hover:underline">{student.parentPhone}</a>
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                        student.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {student.status === 'Active' ? 'Đang học' : 'Nghỉ'}
                      </span>
                    </td>
                    <td className="pr-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => setEditingStudent(student)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Sửa thông tin"
                        >
                            <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => setStudentToDelete(student)} 
                          className={`p-1.5 rounded-lg transition-colors ${
                            student.status === 'Inactive' 
                              ? 'text-red-500 bg-red-50 hover:bg-red-100' 
                              : 'text-gray-300 hover:text-red-500 hover:bg-gray-50'
                          }`}
                          title="Xóa học sinh"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* EDIT MODAL */}
      {editingStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end md:items-center justify-center z-[60] p-0 md:p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full md:rounded-xl rounded-t-2xl shadow-2xl max-w-sm md:w-full p-6 animate-in slide-in-from-bottom duration-300">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-gray-800">Cập nhật Học Sinh</h3>
                    <button onClick={() => setEditingStudent(null)} className="p-1 text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleUpdateStudent} className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Họ Tên</label>
                        <input
                            type="text"
                            className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={editingStudent.name}
                            onChange={e => setEditingStudent({...editingStudent, name: e.target.value})}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Lớp Học</label>
                        <select
                            className="w-full px-3 py-3 border rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={editingStudent.classId}
                            onChange={e => setEditingStudent({...editingStudent, classId: e.target.value})}
                            required
                        >
                            {classes.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">SĐT Phụ Huynh</label>
                        <input
                            type="tel"
                            className="w-full px-3 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={editingStudent.parentPhone}
                            onChange={e => setEditingStudent({...editingStudent, parentPhone: e.target.value})}
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Trạng Thái</label>
                        <select
                            className="w-full px-3 py-3 border rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={editingStudent.status}
                            onChange={e => setEditingStudent({...editingStudent, status: e.target.value as 'Active' | 'Inactive'})}
                        >
                            <option value="Active">Đang học</option>
                            <option value="Inactive">Đã nghỉ</option>
                        </select>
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

      {/* Delete Confirmation Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4 text-red-600">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Xóa học sinh?</h3>
              <p className="text-gray-600 mb-6">
                Bạn có chắc muốn xóa <span className="font-bold text-gray-800">{studentToDelete.name}</span> không?
                <br/><span className="text-sm text-red-500 mt-2 block">Lưu ý: Lịch sử đóng tiền cũng sẽ bị xóa vĩnh viễn.</span>
              </p>
              
              <div className="flex gap-3 w-full">
                <button 
                  onClick={() => setStudentToDelete(null)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition"
                >
                  Hủy bỏ
                </button>
                <button 
                  onClick={handleConfirmDelete}
                  className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-lg shadow-red-200 active:scale-95 transition"
                >
                  Xóa Ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};