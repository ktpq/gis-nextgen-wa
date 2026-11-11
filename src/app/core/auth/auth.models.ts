/**
 * บทบาทผู้ใช้ — ค่าต้องตรงกับคอลัมน์ users.role ฝั่ง backend เป๊ะ ๆ
 *
 * ประกาศซ้ำกับใน mock-data.ts ชั่วคราว เพราะ core ไม่ควรพึ่งไฟล์ของ feature
 * พอย้ายหน้าจอมาใช้ API ครบแล้วจะลบของฝั่ง mock-data ทิ้ง
 */
export type UserRole = 'User' | 'Admin' | 'Technician';

/** ผู้ใช้ที่ล็อกอินอยู่ — รูปร่างเดียวกันทั้งจาก /auth/login และ /auth/me */
export interface CurrentUser {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * ไม่มีฟิลด์ role เพราะ API บังคับให้ผู้สมัครเองเป็น 'User' เสมอ
 * บัญชีแอดมินกับช่างสร้างได้จากหน้าจัดการผู้ใช้เท่านั้น
 */
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

/** หน้าแรกของแต่ละบทบาท ใช้ทั้งตอน login สำเร็จ และตอน guard เด้งคนที่เข้าผิดหน้า */
export const HOME_BY_ROLE: Record<UserRole, string> = {
  User: '/road-repair/citizen/requests',
  Admin: '/road-repair/admin/requests',
  Technician: '/road-repair/technician/queue',
};

export const LOGIN_URL = '/road-repair/login';
