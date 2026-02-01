
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ViewState, ClassModel, StudentModel, PaymentModel, AttendanceModel, AppSettings } from './types';
import { INITIAL_CLASSES, INITIAL_PAYMENTS, INITIAL_STUDENTS } from './constants';
import { Dashboard } from './components/Dashboard';
import { ClassManager } from './components/ClassManager';
import { StudentManager } from './components/StudentManager';
import { TuitionManager } from './components/TuitionManager';
import { AttendanceManager } from './components/AttendanceManager';
import { 
  LayoutDashboard, Users, BookOpen, DollarSign, Settings, 
  Upload, Save, RefreshCw, AlertCircle, Copy, Check, 
  Bell, Lock, Unlock, Shield, CalendarCheck, Info
} from 'lucide-react';

const GOOGLE_APPS_SCRIPT_CODE = `// Google Apps Script cho TuitionApp
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Lưu Classes
  var sheetClasses = getOrCreateSheet(ss, 'Classes');
  sheetClasses.clear();
  sheetClasses.appendRow(['id', 'name', 'teacher', 'tuitionFee', 'schedule']);
  data.classes.forEach(function(c) { 
    sheetClasses.appendRow([c.id, c.name, c.teacher, c.tuitionFee, c.schedule || '']); 
  });

  // 2. Lưu Students
  var sheetStudents = getOrCreateSheet(ss, 'Students');
  sheetStudents.clear();
  sheetStudents.appendRow(['id', 'name', 'classId', 'parentPhone', 'status']);
  data.students.forEach(function(s) { 
    sheetStudents.appendRow([s.id, s.name, s.classId, s.parentPhone, s.status]); 
  });

  // 3. Lưu Payments
  var sheetPayments = getOrCreateSheet(ss, 'Payments');
  sheetPayments.clear();
  sheetPayments.appendRow(['id', 'studentId', 'month', 'amountDue', 'amountPaid', 'note']);
  data.payments.forEach(function(p) { 
    sheetPayments.appendRow([p.id, p.studentId, p.month, p.amountDue, p.amountPaid, p.note]); 
  });

  // 4. Lưu Attendance (Mới)
  if (data.attendance) {
    var sheetAttendance = getOrCreateSheet(ss, 'Attendance');
    sheetAttendance.clear();
    sheetAttendance.appendRow(['id', 'classId', 'date', 'presentStudentIds', 'note']);
    data.attendance.forEach(function(a) {
        // presentStudentIds là mảng, cần chuyển sang JSON string để lưu vào 1 ô
        sheetAttendance.appendRow([a.id, a.classId, a.date, JSON.stringify(a.presentStudentIds), a.note || '']);
    });
  }

  return ContentService.createTextOutput(JSON.stringify({status: 'success'})).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = {
    classes: getRows(ss, 'Classes'),
    students: getRows(ss, 'Students'),
    payments: getRows(ss, 'Payments'),
    attendance: getRows(ss, 'Attendance')
  };
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) { sheet = ss.insertSheet(name); }
  return sheet;
}

function getRows(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) return [];
  var rows = sheet.getDataRange().getValues();
  var headers = rows.shift();
  if (!headers) return []; 
  return rows.map(function(row) {
    var obj = {};
    headers.forEach(function(h, i) { obj[h] = row[i]; });
    return obj;
  });
}`;

const ADMIN_PIN = '1234'; 

const App: React.FC = () => {
  const [classes, setClasses] = useState<ClassModel[]>(() => {
    const saved = localStorage.getItem('tuition_classes');
    return saved ? JSON.parse(saved) : INITIAL_CLASSES;
  });

  const [students, setStudents] = useState<StudentModel[]>(() => {
    const saved = localStorage.getItem('tuition_students');
    return saved ? JSON.parse(saved) : INITIAL_STUDENTS;
  });

  const [payments, setPayments] = useState<PaymentModel[]>(() => {
    const saved = localStorage.getItem('tuition_payments');
    return saved ? JSON.parse(saved) : INITIAL_PAYMENTS;
  });

  // ATTENDANCE STATE
  const [attendance, setAttendance] = useState<AttendanceModel[]>(() => {
    const saved = localStorage.getItem('tuition_attendance');
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('tuition_settings');
    return saved ? JSON.parse(saved) : { googleSheetUrl: '', lastSynced: null };
  });

  const [currentView, setCurrentView] = useState<ViewState>(() => {
    const savedView = localStorage.getItem('tuition_current_view');
    // Validate view
    if (['DASHBOARD', 'STUDENTS', 'CLASSES', 'TUITION', 'ATTENDANCE', 'SETTINGS'].includes(savedView as string)) {
      return savedView as ViewState;
    }
    return 'DASHBOARD';
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showSyncReminder, setShowSyncReminder] = useState(false);
  const [isCloudSyncedOnce, setIsCloudSyncedOnce] = useState(false);

  const [isAdminLocked, setIsAdminLocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const isFirstRender = useRef(true);
  const reminderTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sortedClasses = useMemo(() => {
    return [...classes].sort((a, b) => {
        const getNumber = (str: string) => {
            const match = str.match(/\d+/);
            return match ? parseInt(match[0], 10) : 999; 
        };
        const numA = getNumber(a.name);
        const numB = getNumber(b.name);
        if (numA !== numB) return numA - numB; 
        return a.name.localeCompare(b.name, 'vi');
    });
  }, [classes]);

  useEffect(() => {
    if (settings.googleSheetUrl) {
      console.log("Auto-fetching data from cloud...");
      fetchFromGoogleSheets(true);
    }
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; 
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    localStorage.setItem('tuition_classes', JSON.stringify(classes));
    localStorage.setItem('tuition_students', JSON.stringify(students));
    localStorage.setItem('tuition_payments', JSON.stringify(payments));
    localStorage.setItem('tuition_attendance', JSON.stringify(attendance)); // Save Attendance
    localStorage.setItem('tuition_settings', JSON.stringify(settings));
    localStorage.setItem('tuition_current_view', currentView);

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (settings.googleSheetUrl && isCloudSyncedOnce) {
      setHasUnsavedChanges(true);
      if (reminderTimeoutRef.current) clearTimeout(reminderTimeoutRef.current);
      reminderTimeoutRef.current = setTimeout(() => {
        setShowSyncReminder(true);
      }, 5 * 60 * 1000); 
    }
  }, [classes, students, payments, attendance, settings.googleSheetUrl, isCloudSyncedOnce, currentView]);

  const fetchFromGoogleSheets = async (silent = false) => {
    if (!settings.googleSheetUrl) return;
    if (!silent) setIsSyncing(true);
    setSyncError(null);
    try {
      const response = await fetch(settings.googleSheetUrl);
      const data = await response.json();
      
      if (data.classes && Array.isArray(data.classes)) {
        const cleanClasses = data.classes.map((c: any) => ({
            ...c,
            tuitionFee: Number(c.tuitionFee) || 0,
            schedule: c.schedule || ''
        }));
        if(cleanClasses.length > 0) setClasses(cleanClasses);
      }

      if (data.students && Array.isArray(data.students)) {
         if(data.students.length > 0) setStudents(data.students);
      }

      if (data.payments && Array.isArray(data.payments)) {
        const cleanPayments = data.payments.map((p: any) => {
            let monthStr = String(p.month || '');
            const dateAttempt = new Date(monthStr);
            if (!isNaN(dateAttempt.getTime()) && monthStr.length > 7) {
                const year = dateAttempt.getFullYear();
                const month = String(dateAttempt.getMonth() + 1).padStart(2, '0');
                monthStr = `${year}-${month}`;
            } else if (monthStr.length > 7) {
                monthStr = monthStr.slice(0, 7);
            }
            return {
                ...p,
                month: monthStr,
                amountDue: Number(p.amountDue) || 0, 
                amountPaid: Number(p.amountPaid) || 0
            };
        });
        if (cleanPayments.length > 0) setPayments(cleanPayments);
      }

      // HANDLE ATTENDANCE DATA
      if (data.attendance && Array.isArray(data.attendance)) {
        const cleanAttendance = data.attendance.map((a: any) => {
            let presentIds: string[] = [];
            try {
                // Try parsing JSON string from sheet
                if (typeof a.presentStudentIds === 'string') {
                    presentIds = JSON.parse(a.presentStudentIds);
                } else if (Array.isArray(a.presentStudentIds)) {
                    presentIds = a.presentStudentIds;
                }
            } catch (e) {
                console.warn("Error parsing attendance IDs", e);
                presentIds = [];
            }
            return {
                id: a.id,
                classId: a.classId,
                date: a.date, // Keep as string format YYYY-MM-DD from Sheet
                presentStudentIds: presentIds,
                note: a.note
            } as AttendanceModel;
        });
        if (cleanAttendance.length > 0) setAttendance(cleanAttendance);
      }
      
      setSettings(prev => ({ ...prev, lastSynced: new Date().toLocaleString() }));
      
      setIsCloudSyncedOnce(true); 
      setHasUnsavedChanges(false);
      setShowSyncReminder(false);
      if (reminderTimeoutRef.current) clearTimeout(reminderTimeoutRef.current);
      
      if (!silent) alert("Đã tải dữ liệu thành công!");
    } catch (err) {
      console.error("Fetch error:", err);
      if (!silent) setSyncError("Lỗi: Không thể kết nối Cloud.");
    } finally {
      if (!silent) setIsSyncing(false);
    }
  };

  const syncToGoogleSheets = useCallback(async (silent = false) => {
    if (!settings.googleSheetUrl) return;
    if (!silent) setIsSyncing(true);
    setSyncError(null);
    try {
      const payload = { classes, students, payments, attendance };
      await fetch(settings.googleSheetUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      setSettings(prev => ({ ...prev, lastSynced: new Date().toLocaleString() }));
      
      setHasUnsavedChanges(false);
      setShowSyncReminder(false);
      if (reminderTimeoutRef.current) clearTimeout(reminderTimeoutRef.current);
      
      console.log("Synced to cloud successfully");
    } catch (err) {
      console.error("Sync error:", err);
      if (!silent) setSyncError("Lỗi đồng bộ Cloud.");
    } finally {
      if (!silent) setIsSyncing(false);
    }
  }, [classes, students, payments, attendance, settings.googleSheetUrl]);

  const handleCopyScript = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === ADMIN_PIN) {
        setIsAdminLocked(false);
        setPinError(false);
        setPinInput('');
    } else {
        setPinError(true);
    }
  };

  const SidebarItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors ${
        currentView === view ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-indigo-50'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const MobileNavItem = ({ view, icon: Icon, label }: { view: ViewState, icon: any, label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`flex flex-col items-center justify-center w-full py-2 ${currentView === view ? 'text-indigo-600' : 'text-gray-400'}`}
    >
      <Icon size={24} />
      <span className="text-[10px] font-medium mt-1">{label}</span>
    </button>
  );

  return (
    <div className="flex min-h-screen bg-gray-50 pb-20 md:pb-0">
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 fixed h-full z-10">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600">
            <BookOpen size={24} />
            <h1 className="text-xl font-bold">Tuition App</h1>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <SidebarItem view="DASHBOARD" icon={LayoutDashboard} label="Tổng Quan" />
          <SidebarItem view="CLASSES" icon={BookOpen} label="Lớp Học" />
          <SidebarItem view="STUDENTS" icon={Users} label="Học Sinh" />
          <SidebarItem view="ATTENDANCE" icon={CalendarCheck} label="Điểm Danh" />
          <SidebarItem view="TUITION" icon={DollarSign} label="Thu Phí" />
          <SidebarItem view="SETTINGS" icon={Settings} label="Cài Đặt" />
        </nav>
        {settings.googleSheetUrl && (
          <div className="p-4 border-t border-gray-100">
            <div className={`flex items-center gap-2 text-[10px] font-bold px-3 py-2 rounded-lg uppercase ${
                showSyncReminder ? 'text-red-600 bg-red-50 animate-pulse' :
                hasUnsavedChanges ? 'text-amber-600 bg-amber-50' :
                isCloudSyncedOnce ? 'text-green-600 bg-green-50' : 
                'text-gray-600 bg-gray-50'
            }`}>
               <div className={`w-2 h-2 rounded-full ${
                    showSyncReminder ? 'bg-red-500' :
                    hasUnsavedChanges ? 'bg-amber-500' :
                    isCloudSyncedOnce ? 'bg-green-500' : 
                    'bg-gray-400'
               }`}></div>
               {showSyncReminder ? 'Cần lưu ngay!' : 
                hasUnsavedChanges ? 'Chưa lưu' :
                isCloudSyncedOnce ? 'Đã an toàn' : 'Chờ tải...'}
            </div>
          </div>
        )}
      </aside>

      <div className="md:hidden fixed top-0 w-full bg-white z-20 border-b border-gray-200 px-4 py-3 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2 text-indigo-600">
          <BookOpen size={20} />
          <span className="font-bold text-lg">Tuition App</span>
        </div>
        <div className="flex items-center gap-3">
          {settings.googleSheetUrl && (
            <div 
                onClick={() => hasUnsavedChanges && syncToGoogleSheets(false)}
                className={`p-1.5 rounded-full flex items-center gap-1 cursor-pointer transition-colors ${
                    showSyncReminder ? 'bg-red-100 text-red-600 animate-pulse' :
                    hasUnsavedChanges ? 'bg-amber-100 text-amber-600' :
                    isCloudSyncedOnce ? 'bg-green-100 text-green-600' : 
                    'bg-gray-100 text-gray-400'
                }`}
            >
              {showSyncReminder ? <Bell size={18} /> : 
               hasUnsavedChanges ? <Save size={18} /> :
               isCloudSyncedOnce ? <Check size={18} /> : <RefreshCw size={18} className="animate-spin" />}
            </div>
          )}
          <button onClick={() => setCurrentView('SETTINGS')} className={`p-2 rounded-full ${currentView === 'SETTINGS' ? 'bg-indigo-100 text-indigo-600' : 'text-gray-500'}`}>
            <Settings size={20} />
          </button>
        </div>
      </div>

      <div className="md:hidden fixed bottom-0 w-full bg-white z-30 border-t border-gray-200 flex justify-between items-center px-2 pb-safe shadow-lg">
        <MobileNavItem view="DASHBOARD" icon={LayoutDashboard} label="Tổng Quan" />
        <MobileNavItem view="CLASSES" icon={BookOpen} label="Lớp" />
        <MobileNavItem view="STUDENTS" icon={Users} label="HS" />
        <MobileNavItem view="ATTENDANCE" icon={CalendarCheck} label="Đ.Danh" />
        <MobileNavItem view="TUITION" icon={DollarSign} label="Học Phí" />
      </div>
      
      {hasUnsavedChanges && currentView !== 'SETTINGS' && (
        <button 
            onClick={() => syncToGoogleSheets(false)}
            className={`md:hidden fixed bottom-20 right-4 z-50 flex items-center gap-2 text-white px-4 py-3 rounded-full shadow-xl font-bold transition-all ${
                showSyncReminder ? 'bg-red-600 animate-bounce' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
        >
            <Save size={20} />
            {showSyncReminder ? 'Lưu ngay!' : 'Lưu'}
        </button>
      )}

      <main className="flex-1 md:ml-64 p-4 md:p-8 mt-14 md:mt-0">
        <div className="max-w-4xl mx-auto">
          {currentView === 'DASHBOARD' && (
            <Dashboard 
              students={students} 
              classes={sortedClasses} 
              payments={payments}
              syncStatus={{
                url: settings.googleSheetUrl,
                lastSynced: settings.lastSynced,
                isSyncing: isSyncing,
                hasUnsavedChanges: hasUnsavedChanges,
                showSyncReminder: showSyncReminder
              }}
              onSync={() => syncToGoogleSheets(false)}
              onFetch={() => fetchFromGoogleSheets(false)}
            />
          )}
          {currentView === 'CLASSES' && <ClassManager 
            classes={sortedClasses} 
            addClass={(c) => setClasses(prev => [...prev, c])} 
            updateClass={(uc) => setClasses(prev => prev.map(c => c.id === uc.id ? uc : c))}
            deleteClass={(id) => setClasses(prev => prev.filter(c => c.id !== id))} 
          />}
          {currentView === 'STUDENTS' && <StudentManager 
            students={students} 
            classes={sortedClasses} 
            addStudent={(s) => setStudents(prev => [...prev, s])} 
            updateStudent={(us) => setStudents(prev => prev.map(s => s.id === us.id ? us : s))}
            deleteStudent={(id) => {
               setStudents(prev => prev.filter(s => s.id !== id));
               setPayments(prev => prev.filter(p => p.studentId !== id));
            }}
          />}
          {currentView === 'ATTENDANCE' && <AttendanceManager 
            students={students} 
            classes={sortedClasses} 
            attendanceRecords={attendance}
            saveAttendance={(record) => {
               setAttendance(prev => {
                   const index = prev.findIndex(r => r.classId === record.classId && r.date === record.date);
                   if (index >= 0) {
                       const newArr = [...prev];
                       newArr[index] = record;
                       return newArr;
                   }
                   return [...prev, record];
               })
            }}
          />}
          {currentView === 'TUITION' && <TuitionManager students={students} classes={sortedClasses} payments={payments} savePayment={(p) => {
            setPayments(prev => {
                const exists = prev.find(item => item.id === p.id);
                return exists ? prev.map(item => item.id === p.id ? p : item) : [...prev, p];
            });
          }} />}
          
          {currentView === 'SETTINGS' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Hoạt Động Dữ Liệu</h2>
                  <p className="text-gray-500 text-sm">Đồng bộ dữ liệu với máy chủ</p>
                </div>
              </div>

              {syncError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-3 text-sm">
                  <AlertCircle size={20} /> {syncError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
                  {/* PHẦN DÀNH CHO NHÂN VIÊN */}
                  <div className="space-y-4 pt-2">
                     <div className={`border p-4 rounded-xl flex items-center gap-3 ${
                             showSyncReminder ? 'bg-red-50 border-red-200' :
                             hasUnsavedChanges ? 'bg-amber-50 border-amber-200' : 
                             isCloudSyncedOnce ? 'bg-green-50 border-green-100' : 
                             'bg-gray-50 border-gray-100'
                        }`}>
                            {showSyncReminder ? <Bell className="text-red-600" size={24} /> :
                             hasUnsavedChanges ? <Save className="text-amber-600" size={24} /> :
                             isCloudSyncedOnce ? <Check className="text-green-600" size={24} /> : 
                             <Info className="text-gray-600" size={24} />}
                            <div>
                               <p className={`text-sm font-bold ${
                                   showSyncReminder ? 'text-red-800' :
                                   hasUnsavedChanges ? 'text-amber-800' :
                                   isCloudSyncedOnce ? 'text-green-800' : 'text-gray-800'
                                }`}>
                                 {showSyncReminder ? 'CẢNH BÁO: ĐÃ 5 PHÚT CHƯA LƯU' :
                                  hasUnsavedChanges ? 'Dữ liệu chưa được lưu lên Cloud' :
                                  isCloudSyncedOnce ? 'Trạng thái ổn định' : 'Đang chờ tải dữ liệu...'}
                               </p>
                               <p className={`text-xs ${
                                   showSyncReminder ? 'text-red-700' :
                                   hasUnsavedChanges ? 'text-amber-700' : 'text-green-700'
                               }`}>
                                 {showSyncReminder ? 'Bấm nút "Lưu lên Cloud" ngay để tránh mất dữ liệu.' :
                                  hasUnsavedChanges ? 'Hãy nhớ bấm lưu sau khi hoàn thành công việc.' :
                                  settings.googleSheetUrl ? 'Hệ thống đã kết nối và sẵn sàng.' : 'Chưa kết nối Cloud.'}
                               </p>
                            </div>
                     </div>

                     <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => syncToGoogleSheets(false)} 
                          disabled={isSyncing || !settings.googleSheetUrl}
                          className={`text-white py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg active:scale-95 transition ${
                              showSyncReminder ? 'bg-red-600 hover:bg-red-700 shadow-red-200 animate-pulse' :
                              hasUnsavedChanges ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200' :
                              'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                          }`}
                        >
                          {isSyncing ? <RefreshCw size={20} className="animate-spin" /> : <Upload size={20} />}
                          <span className="font-bold">Lưu lên Cloud</span>
                        </button>
                        <button 
                          onClick={() => fetchFromGoogleSheets(false)}
                          disabled={isSyncing || !settings.googleSheetUrl}
                          className="bg-white border-2 border-indigo-50 text-indigo-600 py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-50 disabled:opacity-50 active:scale-95 transition"
                        >
                          <RefreshCw size={20} className={isSyncing ? 'animate-spin' : ''} />
                          <span className="font-bold">Tải mới nhất</span>
                        </button>
                      </div>
                  </div>

                  {/* PHẦN QUẢN TRỊ VIÊN */}
                  <div className="border-t border-gray-100 pt-6">
                     <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2">
                           <Shield size={18} className="text-gray-500"/> Cấu Hình Hệ Thống
                        </h3>
                        <button 
                            onClick={() => setIsAdminLocked(!isAdminLocked)}
                            className="text-xs text-gray-400 hover:text-indigo-600 flex items-center gap-1"
                        >
                            {isAdminLocked ? <Lock size={14}/> : <Unlock size={14}/>}
                            {isAdminLocked ? 'Đang khóa' : 'Đang mở'}
                        </button>
                     </div>

                     {isAdminLocked ? (
                         <div className="bg-gray-50 rounded-xl p-6 border border-gray-200 text-center">
                             <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-500">
                                 <Lock size={24} />
                             </div>
                             <p className="text-sm text-gray-600 mb-4">Cài đặt nâng cao đã bị khóa để đảm bảo an toàn.</p>
                             <form onSubmit={handleUnlockAdmin} className="flex gap-2 max-w-xs mx-auto">
                                <input 
                                    type="password" 
                                    className={`flex-1 px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 text-center tracking-widest ${pinError ? 'border-red-500 bg-red-50' : ''}`}
                                    placeholder="Nhập mã PIN"
                                    value={pinInput}
                                    onChange={e => setPinInput(e.target.value)}
                                    maxLength={4}
                                />
                                <button type="submit" className="bg-gray-800 text-white px-4 rounded-lg font-bold text-sm hover:bg-gray-900">Mở</button>
                             </form>
                             {pinError && <p className="text-xs text-red-500 mt-2">Mã PIN không đúng (Mặc định: 1234)</p>}
                         </div>
                     ) : (
                        <div className="space-y-4 animate-in slide-in-from-top-2 fade-in">
                            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl">
                                <label className="block text-xs font-bold text-indigo-800 mb-2 uppercase">Google Apps Script URL (Web App)</label>
                                <input
                                    type="url"
                                    placeholder="https://script.google.com/macros/s/.../exec"
                                    className="w-full px-4 py-3 border-2 border-white rounded-xl focus:border-indigo-500 focus:ring-0 outline-none transition-all text-sm font-mono shadow-sm"
                                    value={settings.googleSheetUrl}
                                    onChange={e => setSettings({ ...settings, googleSheetUrl: e.target.value })}
                                />
                                <p className="text-[10px] text-indigo-600 mt-2">
                                    * Chỉ thay đổi link này khi bạn biết chắc chắn mình đang làm gì.
                                </p>
                            </div>

                            <button 
                                onClick={handleCopyScript}
                                className={`w-full py-3 rounded-xl border-2 flex items-center justify-center gap-2 font-medium transition-all ${
                                copySuccess ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-100 bg-gray-50 text-gray-600 hover:bg-gray-100'
                                }`}
                            >
                                {copySuccess ? <Check size={18} /> : <Copy size={18} />}
                                {copySuccess ? 'Đã sao chép Script!' : 'Lấy mã Script (Apps Script Code)'}
                            </button>

                            <div className="flex justify-center mt-4">
                                <button 
                                    onClick={() => { setIsAdminLocked(true); setPinInput(''); }}
                                    className="text-gray-500 hover:text-gray-800 text-sm flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg transition"
                                >
                                    <Lock size={16} /> Khóa lại
                                </button>
                            </div>
                        </div>
                     )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
