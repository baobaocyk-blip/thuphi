
export interface ClassModel {
  id: string;
  name: string;
  teacher: string;
  tuitionFee: number;
  schedule?: string; // Thêm trường lịch học
}

export interface StudentModel {
  id: string;
  name: string;
  classId: string;
  parentPhone: string;
  status: 'Active' | 'Inactive';
}

export interface PaymentModel {
  id: string;
  studentId: string;
  month: string;
  amountDue: number;
  amountPaid: number;
  note?: string;
}

export interface AttendanceModel {
  id: string;
  classId: string;
  date: string; // YYYY-MM-DD
  presentStudentIds: string[]; // Danh sách ID học sinh có mặt
  note?: string; // Ghi chú buổi học (VD: Bài kiểm tra 15p)
}

export type ViewState = 'DASHBOARD' | 'STUDENTS' | 'CLASSES' | 'TUITION' | 'ATTENDANCE' | 'SETTINGS';

export interface AppSettings {
  googleSheetUrl: string;
  lastSynced: string | null;
}
