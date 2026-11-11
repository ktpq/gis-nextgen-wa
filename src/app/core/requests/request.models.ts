/**
 * type ของคำร้อง — ตรงกับ DTO ฝั่ง backend แบบ 1:1
 *
 * ชื่อคีย์เป็น camelCase เพราะ ASP.NET Core ตั้ง JsonNamingPolicy.CamelCase ไว้เป็นค่าเริ่มต้น
 *
 * ฟิลด์ที่ฝั่ง C# เป็น nullable ประกาศเป็น `| null` ไม่ใช่ `?:`
 * เพราะ backend ไม่ได้ตั้ง JsonIgnoreCondition ไว้ คีย์จึงถูกส่งมาเสมอ แค่ค่าเป็น null
 * ถ้าประกาศเป็น `?:` เราจะเขียน `if (x === undefined)` ซึ่งไม่มีวันเป็นจริง
 */

/** สถานะดิบที่เก็บใน DB — 4 ค่า PascalCase */
export type RequestStatus = 'Submitted' | 'InProgress' | 'Completed' | 'Cancelled';

/**
 * สถานะที่ใช้แสดงผล — 6 ค่า camelCase
 *
 * SP เป็นคนแปลงจาก 4 ค่าข้างบนให้แล้ว (แยก approved / accepted / inProgress
 * ที่ล้วนมาจาก InProgress เหมือนกัน ด้วย technician_id กับ started_at)
 * ค่านี้คือค่าที่ query string ?status= รับ ไม่ใช่ 4 ค่าดิบ
 */
export type DisplayStatus =
  | 'submitted'
  | 'approved'
  | 'accepted'
  | 'inProgress'
  | 'completed'
  | 'cancelled';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ImageStage = 'before' | 'after';

/** คำร้องหนึ่งแถวในหน้ารายการ — ไม่มี images/history เพื่อให้ response เบา */
export interface RequestListItem {
  id: number;
  /** รหัสที่ผู้ใช้เห็น เช่น RR-69-0001 — SP ประกอบมาให้แล้ว */
  code: string;

  userId: number;
  reporterName: string | null;
  technicianId: number | null;
  technicianName: string | null;

  title: string;
  description: string | null;
  latitude: number;
  longitude: number;

  status: RequestStatus;
  displayStatus: DisplayStatus;
  priority: Priority | null;

  createdAt: string;
  completedAt: string | null;
  acceptedAt: string | null;
  approvedAt: string | null;
  startedAt: string | null;

  /** นับเฉพาะรูป stage = 'before' */
  imageCount: number;
  /** URL เต็มของรูปใบแรก · null = คำร้องนี้ไม่มีรูป */
  thumbnailUrl: string | null;
}

export interface RequestImage {
  imageId: number;
  /** ค่าที่เก็บจริงใน DB — ปกติ frontend ไม่ได้ใช้ ใช้ imageUrl แทน */
  objectKey: string;
  /** URL เต็มของ MinIO · bucket เปิด public read ใส่ใน <img src> ได้ตรง ๆ */
  imageUrl: string;
  stage: ImageStage;
  uploadedAt: string;
}

export interface StatusHistoryEntry {
  historyId: number;
  /** สถานะดิบ 4 ค่า ไม่ใช่ displayStatus */
  status: RequestStatus;
  changedBy: number;
  changedByName: string | null;
  /** ช่วยแยก "แอดมินอนุมัติ" ออกจาก "ช่างเริ่มงาน" ที่เป็น InProgress เหมือนกัน */
  changedByRole: string | null;
  changedAt: string;
  comment: string | null;
}

/**
 * คำร้องในหน้ารายละเอียด
 *
 * ฟิลด์ชุดเดียวกับ RequestListItem ยกเว้น:
 *   ไม่มี  imageCount / thumbnailUrl   (มี images เต็ม ๆ แล้ว)
 *   เพิ่ม  reporterPhone               (เป็น null เสมอถ้าไม่ใช่แอดมิน — SP ไม่ส่งออกมาเลย)
 *   เพิ่ม  images / history
 */
export interface RequestDetail {
  id: number;
  code: string;

  userId: number;
  reporterName: string | null;
  reporterPhone: string | null;
  technicianId: number | null;
  technicianName: string | null;

  title: string;
  description: string | null;
  latitude: number;
  longitude: number;

  status: RequestStatus;
  displayStatus: DisplayStatus;
  priority: Priority | null;

  createdAt: string;
  completedAt: string | null;
  acceptedAt: string | null;
  approvedAt: string | null;
  startedAt: string | null;

  /** เรียง before ก่อน after ให้แล้วจาก SP */
  images: RequestImage[];
  /** เรียงเก่า -> ใหม่ ให้แล้วจาก SP */
  history: StatusHistoryEntry[];
}

export interface RequestListResult {
  items: RequestListItem[];
  page: number;
  pageSize: number;
  /** ยอดรวมหลังกรองแต่ก่อนตัดหน้า ใช้แสดง "แสดง 1-10 จาก 57 รายการ" */
  totalCount: number;
  totalPages: number;
}

/** พารามิเตอร์ของ GET /request — ไม่ส่งฟิลด์ไหนก็ได้ */
export interface RequestListQuery {
  /** CSV ของ displayStatus เช่น 'accepted,inProgress' */
  status?: string;
  priority?: Priority;
  /** รูปแบบ yyyy-MM-dd เท่านั้น */
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRequestInput {
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  images: File[];
}

/**
 * response ของ POST /request
 *
 * ตั้งใจแยกจาก RequestListItem เพราะ SP ตอนสร้างไม่ได้คืน code / displayStatus /
 * imageCount มาด้วย ถ้าใช้ type เดียวกันจะเขียน res.code แล้วได้ undefined เงียบ ๆ
 */
export interface CreateRequestResult {
  id: number;
  userId: number;
  technicianId: number | null;
  title: string;
  description: string | null;
  latitude: number;
  longitude: number;
  status: RequestStatus;
  priority: Priority | null;
  createdAt: string;
  completedAt: string | null;
  images: { objectKey: string; imageUrl: string; stage: ImageStage }[];
}

/**
 * สิ่งที่แอดมินส่งไปตอนอนุมัติคำร้อง
 *
 * ไม่มีฟิลด์สถานะปลายทาง เพราะการอนุมัติมีความหมายเดียวคือ
 * Submitted -> InProgress (ปล่อยเข้าคิวช่าง) เสมอ
 */
export interface ApproveRequestInput {
  priority: Priority;
  /** ไม่ส่งมา backend จะประกอบข้อความมาตรฐานให้เอง */
  comment?: string;
}

/** สิ่งที่ช่างส่งไปตอนกดเริ่มงาน */
export interface StartJobInput {
  /** บันทึกหน้างาน ไม่บังคับ — ถูกเก็บลง status_history แล้วโชว์บนไทม์ไลน์ */
  comment?: string;
}

/**
 * สิ่งที่ช่างส่งไปตอนปิดงาน
 *
 * รูปหลังซ่อมบังคับอย่างน้อย 1 ใบ เป็นหลักฐานว่าซ่อมจริง
 * ไม่ส่ง summary มา backend จะใส่ข้อความอัตโนมัติว่าปิดงานพร้อมแนบรูปกี่รูป
 */
export interface CompleteJobInput {
  summary?: string;
  images: File[];
}

/**
 * ประกอบรหัสคำร้อง เช่น 'RR-69-0142'
 *
 * สูตรเดียวกับที่ SP ใช้ (พ.ศ. 2 หลักท้าย + id เติมศูนย์ให้ครบ 4 หลัก)
 * จำเป็นเพราะ POST /request ไม่ได้คืน code มาให้ แต่หน้าแจ้งปัญหาต้องโชว์รหัสหลังส่งสำเร็จ
 */
export function formatRequestCode(id: number, createdAt: string): string {
  const buddhistYear = new Date(createdAt).getFullYear() + 543;
  return `RR-${String(buddhistYear).slice(-2)}-${String(id).padStart(4, '0')}`;
}
