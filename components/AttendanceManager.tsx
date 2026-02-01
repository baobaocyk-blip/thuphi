
import React, { useState, useEffect, useMemo } from 'react';
import { ClassModel, StudentModel, AttendanceModel } from '../types';
import { Card } from './ui/Card';
import { Calendar, Check, X, UserCheck, UserX, Save, Filter } from 'lucide-react';

interface AttendanceManagerProps {
  students: StudentModel[];
  classes: ClassModel[];
  attendanceRecords: AttendanceModel[];
  saveAttendance: (record: AttendanceModel) => void;
}

export const AttendanceManager: React.FC<AttendanceManagerProps> = ({ 
  students, 
  classes, 
  attendanceRecords, 
  saveAttendance 
}) => {
  // Filters
  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    return localStorage.getItem('att_filter_class') || (classes.length > 0 ? classes[0].id : '');
  });
  
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10); // Today YYYY-MM-DD
  });

  // Local state for the current session being edited
  const [presentIds, setPresentIds] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Save filter preference
  useEffect(() => {
    if (selectedClassId) localStorage.setItem('att_filter_class', selectedClassId);
  }, [selectedClassId]);

  // Load existing data when Class or Date changes
  useEffect(() => {
    const existingRecord = attendanceRecords.find(
      r => r.classId === selectedClassId && r.date === selectedDate
    );

    if (existingRecord) {
      setPresentIds(new Set(existingRecord.presentStudentIds));
      setNote(existingRecord.note || '');
      setIsSaved(true); // Assume it's saved if loaded from DB
    } else {
      // If no record exists, default to ALL PRESENT (common use case) or EMPTY
      // Let's default to EMPTY to force teacher to take attendance, 
      // OR default to ALL PRESENT based on UX preference. 
      // Let's go with: Default Empty, but easy "Select All" button.
      setPresentIds(new Set()); 
      setNote('');
      setIsSaved(false);
    }
  }, [selectedClassId, selectedDate, attendanceRecords]);

  // Get students for the selected class
  const classStudents = useMemo(() => {
    return students
      .filter(s => s.classId === selectedClassId && s.status === 'Active')
      .sort((a, b) => {
        // Sort by name
        const nameA = a.name.split(' ').pop() || '';
        const nameB = b.name.split(' ').pop() || '';
        return nameA.localeCompare(nameB, 'vi');
      });
  }, [students, selectedClassId]);

  const toggleStudent = (studentId: string) => {
    const newSet = new Set(presentIds);
    if (newSet.has(studentId)) {
      newSet.delete(studentId);
    } else {
      newSet.add(studentId);
    }
    setPresentIds(newSet);
    setIsSaved(false);
  };

  const toggleAll = () => {
    if (presentIds.size === classStudents.length) {
      setPresentIds(new Set()); // Uncheck all
    } else {
      setPresentIds(new Set(classStudents.map(s => s.id))); // Check all
    }
    setIsSaved(false);
  };

  const handleSave = () => {
    if (!selectedClassId) return;

    // Find existing ID or create new
    const existingRecord = attendanceRecords.find(
      r => r.classId === selectedClassId && r.date === selectedDate
    );

    const record: AttendanceModel = {
      id: existingRecord ? existingRecord.id : `ATT-${Date.now()}`,
      classId: selectedClassId,
      date: selectedDate,
      presentStudentIds: Array.from(presentIds),
      note: note
    };

    saveAttendance(record);
    setIsSaved(true);
    
    // Show temporary success feedback? handled by button state usually
  };

  // Stats for current view
  const presentCount = presentIds.size;
  const absentCount = classStudents.length - presentCount;

  if (classes.length === 0) {
    return <div className="p-8 text-center text-gray-500">Vui lòng tạo lớp học trước.</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h2 className="text-xl md:text-2xl font-bold text-gray-800">Điểm Danh</h2>
           <p className="text-gray-500 text-sm mt-1">Ghi nhận chuyên cần của học sinh</p>
        </div>
        
        {/* Date Navigator */}
        <div className="bg-white p-1 rounded-lg border border-gray-200 shadow-sm flex items-center gap-2">
            <input 
                type="date" 
                className="px-3 py-2 rounded-md outline-none text-gray-700 font-medium bg-transparent"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
            />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-1 space-y-4">
            <Card title="Thông tin buổi học">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Lớp</label>
                        <div className="relative">
                            <select
                                className="w-full pl-3 pr-8 py-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 bg-white appearance-none font-medium text-gray-800"
                                value={selectedClassId}
                                onChange={e => setSelectedClassId(e.target.value)}
                            >
                                {classes.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                            <Filter className="absolute right-3 top-3.5 text-gray-400 pointer-events-none" size={16} />
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <div className="flex-1 bg-green-50 p-3 rounded-xl border border-green-100 text-center">
                            <div className="text-xs text-green-600 font-bold uppercase">Có mặt</div>
                            <div className="text-2xl font-bold text-green-700">{presentCount}</div>
                        </div>
                        <div className="flex-1 bg-red-50 p-3 rounded-xl border border-red-100 text-center">
                             <div className="text-xs text-red-600 font-bold uppercase">Vắng</div>
                             <div className="text-2xl font-bold text-red-700">{absentCount}</div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung / Ghi chú</label>
                        <textarea
                            className="w-full px-3 py-2 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                            rows={3}
                            placeholder="VD: Kiểm tra 15p, Bài 5..."
                            value={note}
                            onChange={(e) => { setNote(e.target.value); setIsSaved(false); }}
                        />
                    </div>

                    <button
                        onClick={handleSave}
                        className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg transition-all active:scale-95 ${
                            isSaved 
                            ? 'bg-green-600 text-white hover:bg-green-700 shadow-green-200' 
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200 animate-pulse'
                        }`}
                    >
                        {isSaved ? <Check size={20} /> : <Save size={20} />}
                        {isSaved ? 'Đã Lưu Xong' : 'Lưu Điểm Danh'}
                    </button>
                </div>
            </Card>
        </div>

        {/* List Column */}
        <div className="lg:col-span-2">
            <Card className="min-h-[500px]">
                <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
                    <h3 className="font-bold text-gray-800">Danh sách học sinh ({classStudents.length})</h3>
                    <button 
                        onClick={toggleAll}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition"
                    >
                        {presentIds.size === classStudents.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                    </button>
                </div>
                
                <div className="space-y-2">
                    {classStudents.length === 0 ? (
                        <div className="text-center py-10 text-gray-400">
                            Không có học sinh nào trong lớp này.
                        </div>
                    ) : (
                        classStudents.map((student) => {
                            const isPresent = presentIds.has(student.id);
                            return (
                                <div 
                                    key={student.id}
                                    onClick={() => toggleStudent(student.id)}
                                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                                        isPresent 
                                        ? 'bg-white border-green-200 shadow-sm' 
                                        : 'bg-gray-50 border-transparent opacity-70 hover:opacity-100'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                                            isPresent ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-500'
                                        }`}>
                                            {isPresent ? <UserCheck size={20} /> : <UserX size={20} />}
                                        </div>
                                        <div>
                                            <div className={`font-bold ${isPresent ? 'text-gray-800' : 'text-gray-500'}`}>
                                                {student.name}
                                            </div>
                                            <div className="text-xs text-gray-400 font-mono">{student.id}</div>
                                        </div>
                                    </div>
                                    
                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                                        isPresent 
                                        ? 'border-green-500 bg-green-500 text-white' 
                                        : 'border-gray-300 bg-white'
                                    }`}>
                                        {isPresent && <Check size={14} strokeWidth={3} />}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};
