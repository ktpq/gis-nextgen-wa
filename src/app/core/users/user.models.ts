/**
 * type ของบัญชีพนักงาน — ตรงกับ UserListItemResponse ฝั่ง backend
 *
 * หน้านี้ดูแลเฉพาะแอดมินกับช่าง ไม่เคยแตะบัญชีประชาชน
 * ประชาชนสมัครเองผ่าน /auth/register และ API จะปฏิเสธถ้าส่ง role=User มา
 */

export type ManagedRole = 'Admin' | 'Technician';

export interface UserListItem {
  id: number;
  name: string;
  email: string;

  /** เก็บในรูปแบบมีขีด เช่น 081-234-5678 ตรงกับที่ฟอร์มบังคับไว้ */
  phone: string | null;

  role: ManagedRole;
  isActive: boolean;
  createdAt: string;

  /** จำนวนงานที่ช่างถืออยู่ — SP นับมาให้แล้ว ไม่ต้องไปไล่นับจากรายการคำร้องเอง */
  activeJobs: number;
}

/** ไม่มี page/pageSize เพราะจำนวนพนักงานอยู่ในหลักสิบ API จึงไม่ได้แบ่งหน้า */
export interface UserListResult {
  items: UserListItem[];
  totalCount: number;
}

export interface UserListQuery {
  role?: ManagedRole;
  /** true = เห็นบัญชีที่ถูกปิดการใช้งานด้วย ใช้ตอนอยากเปิดกลับ */
  includeInactive?: boolean;
}

export interface CreateUserInput {
  role: ManagedRole;
  name: string;
  phone: string;
  email: string;
  /** รหัสผ่านเริ่มต้นที่แอดมินตั้งให้ อย่างน้อย 8 ตัวอักษร */
  password: string;
}

/** ไม่มี password เพราะการแก้บัญชีไม่ได้ตั้งรหัสใหม่ให้ */
export type UpdateUserInput = Omit<CreateUserInput, 'password'>;
