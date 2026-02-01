import { ClassModel, PaymentModel, StudentModel } from "./types";

export const INITIAL_CLASSES: ClassModel[] = [
  { id: 'C01', name: 'Toán Lớp 9A', teacher: 'Thầy Hùng', tuitionFee: 500000, schedule: 'T2, T4 (17h30 - 19h)' },
  { id: 'C02', name: 'Tiếng Anh 5B', teacher: 'Cô Lan', tuitionFee: 400000, schedule: 'T3, T5 (18h - 19h30)' },
  { id: 'C03', name: 'Luyện Thi 12', teacher: 'Thầy Minh', tuitionFee: 800000, schedule: 'CN (8h - 11h)' },
];

export const INITIAL_STUDENTS: StudentModel[] = [
  { id: 'S01', name: 'Nguyễn Văn An', classId: 'C01', parentPhone: '0901234567', status: 'Active' },
  { id: 'S02', name: 'Trần Thị Bích', classId: 'C01', parentPhone: '0912345678', status: 'Active' },
  { id: 'S03', name: 'Lê Hoàng Cường', classId: 'C02', parentPhone: '0987654321', status: 'Inactive' },
  { id: 'S04', name: 'Phạm Minh Đức', classId: 'C02', parentPhone: '0999888777', status: 'Active' },
  { id: 'S05', name: 'Hoàng Thùy Linh', classId: 'C03', parentPhone: '0911223344', status: 'Active' },
];

const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

export const INITIAL_PAYMENTS: PaymentModel[] = [
  // Sample data for current month
  { id: 'P01', studentId: 'S01', month: currentMonth, amountDue: 500000, amountPaid: 500000, note: 'Đã chuyển khoản' },
  { id: 'P02', studentId: 'S02', month: currentMonth, amountDue: 500000, amountPaid: 0, note: '' }, 
  { id: 'P04', studentId: 'S04', month: currentMonth, amountDue: 400000, amountPaid: 200000, note: 'Nợ 200k' },
];