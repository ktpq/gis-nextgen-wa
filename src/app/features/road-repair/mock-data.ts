/**
 * ข้อมูลตัวอย่างของระบบแจ้งซ่อมถนน (UI mockup)
 *
 * โครงสร้างสะท้อน ER 1 ต่อ 1 (users / requests / request_images / status_history)
 * ชื่อฟิลด์เป็น camelCase ที่แมปตรงกับคอลัมน์ snake_case เช่น user_id -> userId
 * เมื่อต่อ API จริงให้ย้าย helper ท้ายไฟล์ไปไว้ใน service ได้เลยโดยไม่ต้องแก้ template
 */

// ─── enum ตรงกับ ER ────────────────────────────────────────────────
export type UserRole = 'User' | 'Admin' | 'Technician';
export type RequestStatus = 'Submitted' | 'InProgress' | 'Completed' | 'Cancelled';
export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ImageStage = 'before' | 'after';

/** สถานะที่ "แสดงผล" 6 แบบตาม design — แปลงมาจาก 4 สถานะใน DB ด้วย displayStatus() */
export type DisplayStatus =
  'submitted' | 'approved' | 'accepted' | 'inProgress' | 'completed' | 'cancelled';

// ─── interface 1 ตัวต่อ 1 ตาราง ─────────────────────────────────────
export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
}

export interface RepairRequest {
  id: number;
  userId: number;
  technicianId: number | null;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  status: RequestStatus;
  priority: Priority | null;
  createdAt: string;
  completedAt: string | null;
}

export interface RequestImage {
  imageId: number;
  requestId: number;
  imageUrl: string;
  stage: ImageStage;
  uploadedAt: string;
}

export interface StatusHistory {
  historyId: number;
  requestId: number;
  status: RequestStatus;
  changedBy: number;
  changedAt: string;
  comment: string | null;
}

// ─── ป้ายข้อความภาษาไทย ─────────────────────────────────────────────
export const STATUS_LABEL: Record<DisplayStatus, string> = {
  submitted: 'ส่งคำร้อง',
  approved: 'รับเรื่อง/อนุมัติ',
  accepted: 'ช่างรับงาน',
  inProgress: 'กำลังดำเนินการ',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

export const PRIORITY_LABEL: Record<Priority | 'unset', string> = {
  unset: 'ยังไม่กำหนด',
  Low: 'ไม่เร่งด่วน',
  Medium: 'ปานกลาง',
  High: 'เร่งด่วน',
  Critical: 'วิกฤต',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  User: 'ประชาชน',
  Admin: 'แอดมิน',
  Technician: 'ช่าง',
};

/** ลำดับความสำคัญสำหรับเรียงคิวงานของช่าง (มากไปน้อย) */
export const PRIORITY_RANK: Record<Priority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

/** เกณฑ์เวลาซ่อม (วัน) ต่อระดับความสำคัญ — ใช้คำนวณ KPI "เกินกำหนด" */
export const SLA_DAYS: Record<Priority, number> = {
  Critical: 1,
  High: 3,
  Medium: 7,
  Low: 14,
};

// ─── users ─────────────────────────────────────────────────────────
export const MOCK_USERS: User[] = [
  // ประชาชน
  {
    id: 1,
    name: 'สมศรี รักถิ่น',
    email: 'somsri.r@example.com',
    phone: '081-111-2233',
    role: 'User',
    createdAt: '2026-08-02T10:00:00',
  },
  {
    id: 2,
    name: 'วิชัย ตั้งใจ',
    email: 'wichai.t@example.com',
    phone: '089-123-4567',
    role: 'User',
    createdAt: '2026-09-11T09:30:00',
  },
  {
    id: 3,
    name: 'มาลี แสนสุข',
    email: 'malee.s@example.com',
    phone: '086-222-3344',
    role: 'User',
    createdAt: '2026-09-18T14:10:00',
  },
  {
    id: 4,
    name: 'ธนากร พงษ์เจริญ',
    email: 'thanakorn.p@example.com',
    phone: '087-333-4455',
    role: 'User',
    createdAt: '2026-10-01T11:25:00',
  },
  {
    id: 5,
    name: 'อรุณี เจริญพร',
    email: 'arunee.c@example.com',
    phone: '088-444-5566',
    role: 'User',
    createdAt: '2026-10-05T08:45:00',
  },
  {
    id: 6,
    name: 'บุญเลิศ ใจดี',
    email: 'boonlert.j@example.com',
    phone: '082-555-6677',
    role: 'User',
    createdAt: '2026-10-12T16:20:00',
  },
  {
    id: 7,
    name: 'ประยุทธ์ มีสุข',
    email: 'prayut.m@example.com',
    phone: '083-666-7788',
    role: 'User',
    createdAt: '2026-10-20T13:05:00',
  },

  // แอดมิน
  {
    id: 10,
    name: 'นภัสสร ใจเย็น',
    email: 'napatsorn.j@example.com',
    phone: '080-100-2000',
    role: 'Admin',
    createdAt: '2026-06-01T09:00:00',
  },
  {
    id: 11,
    name: 'ศิริพร ตรวจสอบ',
    email: 'siriporn.t@example.com',
    phone: '080-100-3000',
    role: 'Admin',
    createdAt: '2026-07-15T09:00:00',
  },
  {
    id: 12,
    name: 'ชัยวัฒน์ ดูแลดี',
    email: 'chaiwat.d@example.com',
    phone: '080-100-4000',
    role: 'Admin',
    createdAt: '2026-09-01T09:00:00',
  },

  // ช่าง
  {
    id: 20,
    name: 'ประเสริฐ วงศ์ดี',
    email: 'prasert.w@example.com',
    phone: '081-234-5678',
    role: 'Technician',
    createdAt: '2026-06-10T09:00:00',
  },
  {
    id: 21,
    name: 'อนันต์ สุขใจ',
    email: 'anan.s@example.com',
    phone: '082-345-6789',
    role: 'Technician',
    createdAt: '2026-06-10T09:00:00',
  },
  {
    id: 22,
    name: 'วิชัย ทองมา',
    email: 'wichai.tm@example.com',
    phone: '083-456-7890',
    role: 'Technician',
    createdAt: '2026-06-20T09:00:00',
  },
  {
    id: 23,
    name: 'กิตติ ศรีสุข',
    email: 'kitti.s@example.com',
    phone: '084-567-8901',
    role: 'Technician',
    createdAt: '2026-07-02T09:00:00',
  },
  {
    id: 24,
    name: 'นภา แก้วใส',
    email: 'napa.k@example.com',
    phone: '085-678-9012',
    role: 'Technician',
    createdAt: '2026-07-02T09:00:00',
  },
  {
    id: 25,
    name: 'ธีรพงษ์ ใจกว้าง',
    email: 'theeraphong.j@example.com',
    phone: '086-789-0123',
    role: 'Technician',
    createdAt: '2026-08-14T09:00:00',
  },
];

/** ผู้ใช้ที่ "ล็อกอินอยู่" ของแต่ละบทบาท — ใช้โชว์ชื่อบน layout */
export const CURRENT_CITIZEN_ID = 1;
export const CURRENT_ADMIN_ID = 10;
export const CURRENT_TECHNICIAN_ID = 20;

/** ตำแหน่งตั้งต้นของช่าง ใช้คำนวณระยะทาง "ห่างจากคุณ ... กม." */
export const TECHNICIAN_ORIGIN = { latitude: 13.7505, longitude: 100.5045 };

// ─── requests ──────────────────────────────────────────────────────
export const MOCK_REQUESTS: RepairRequest[] = [
  {
    id: 149,
    userId: 1,
    technicianId: null,
    title: 'ทางเท้าแตกร้าว หน้าร้านขายยา',
    description:
      'กระเบื้องทางเท้าแตกและยกตัวขึ้นหลายแผ่น คนสูงอายุที่มาซื้อยาเดินสะดุดบ่อย กลางคืนยิ่งมองไม่เห็น',
    latitude: 13.7546,
    longitude: 100.5031,
    status: 'Submitted',
    priority: null,
    createdAt: '2026-11-10T10:05:00',
    completedAt: null,
  },
  {
    id: 148,
    userId: 2,
    technicianId: null,
    title: 'ผิวถนนทรุดตัว บริเวณสะพานข้ามคลอง',
    description:
      'ผิวถนนบริเวณทางขึ้นสะพานข้ามคลองยุบเป็นแอ่งกว้างประมาณ 2 เมตร รถยนต์ต้องชะลอและเบี่ยงเลน ช่วงเย็นรถติดสะสมยาว ฝนตกแล้วน้ำขังเป็นแอ่ง',
    latitude: 13.7621,
    longitude: 100.4934,
    status: 'Submitted',
    priority: null,
    createdAt: '2026-11-10T08:47:00',
    completedAt: null,
  },
  {
    id: 147,
    userId: 3,
    technicianId: null,
    title: 'ไฟถนนดับ หน้าซอยสุขใจ 4',
    description: 'ไฟถนนหน้าปากซอยดับมา 3 คืนแล้ว ตอนกลางคืนมืดมาก คนเดินกลับบ้านไม่ปลอดภัย',
    latitude: 13.7558,
    longitude: 100.5162,
    status: 'Submitted',
    priority: null,
    createdAt: '2026-11-10T07:15:00',
    completedAt: null,
  },
  {
    id: 146,
    userId: 4,
    technicianId: null,
    title: 'ฝาท่อยุบ หน้าธนาคาร',
    description:
      'ฝาท่อระบายน้ำหน้าธนาคารยุบลงไปประมาณ 10 เซนติเมตร รถวิ่งผ่านแล้วเสียงดังมาก เสี่ยงล้อติด',
    latitude: 13.7489,
    longitude: 100.5121,
    status: 'InProgress',
    priority: 'High',
    createdAt: '2026-11-09T14:02:00',
    completedAt: null,
  },
  {
    id: 145,
    userId: 6,
    technicianId: null,
    title: 'ท่อระบายน้ำอุดตัน ซอยร่วมใจ',
    description: 'ท่อระบายน้ำอุดตัน ฝนตกทีไรน้ำท่วมขังปากซอยทุกครั้ง ระบายไม่ทัน',
    latitude: 13.7442,
    longitude: 100.5208,
    status: 'Submitted',
    priority: null,
    createdAt: '2026-11-09T18:40:00',
    completedAt: null,
  },
  {
    id: 144,
    userId: 5,
    technicianId: null,
    title: 'หลุมใหญ่กลางแยกไฟแดง รถเบี่ยงเลนกะทันหัน',
    description:
      'หลุมกว้างเกือบเต็มเลน อยู่กลางแยกไฟแดงพอดี รถเบี่ยงหลบกะทันหันเกือบชนกันหลายครั้ง',
    latitude: 13.7549,
    longitude: 100.5012,
    status: 'InProgress',
    priority: 'Critical',
    createdAt: '2026-11-09T21:30:00',
    completedAt: null,
  },
  {
    id: 143,
    userId: 7,
    technicianId: null,
    title: 'เสาไฟเอียง ริมถนนสายเก่า',
    description: 'เสาไฟต้นริมถนนเอียงออกมาทางผิวจราจร ดูไม่มั่นคง กลัวล้มทับรถที่จอด',
    latitude: 13.7398,
    longitude: 100.4971,
    status: 'Submitted',
    priority: null,
    createdAt: '2026-11-08T16:05:00',
    completedAt: null,
  },
  {
    id: 142,
    userId: 1,
    technicianId: 20,
    title: 'หลุมลึกกลางถนน หน้าตลาดสดเทศบาล',
    description:
      'หลุมกว้างประมาณ 1 เมตร ลึกประมาณ 20 เซนติเมตร อยู่กลางเลนซ้าย รถจักรยานยนต์เสี่ยงล้ม เวลาฝนตกน้ำขังจนมองไม่เห็นหลุม',
    latitude: 13.7563,
    longitude: 100.5018,
    status: 'InProgress',
    priority: 'High',
    createdAt: '2026-11-08T09:12:00',
    completedAt: null,
  },
  {
    id: 140,
    userId: 3,
    technicianId: null,
    title: 'ผิวถนนทรุดตัว หน้าโรงพยาบาล',
    description: 'ผิวถนนหน้าทางเข้าโรงพยาบาลทรุดเป็นแอ่ง รถพยาบาลเข้าออกลำบาก',
    latitude: 13.7712,
    longitude: 100.519,
    status: 'InProgress',
    priority: 'High',
    createdAt: '2026-11-08T06:50:00',
    completedAt: null,
  },
  {
    id: 139,
    userId: 5,
    technicianId: 21,
    title: 'ฝาท่อชำรุด ปากซอยหน้าโรงเรียน',
    description:
      'ฝาท่อแตกเป็นรูกว้าง อยู่ตรงทางข้ามหน้าโรงเรียนพอดี เด็กนักเรียนเดินผ่านทุกวัน อันตรายมาก',
    latitude: 13.753,
    longitude: 100.5085,
    status: 'InProgress',
    priority: 'Critical',
    createdAt: '2026-11-07T07:40:00',
    completedAt: null,
  },
  {
    id: 137,
    userId: 5,
    technicianId: 20,
    title: 'ถนนลูกรังเป็นหลุมลึก ทางเข้าชุมชน',
    description:
      'ถนนลูกรังทางเข้าชุมชนเป็นหลุมลึกหลายจุด รถบรรทุกเล็กและรถจักรยานยนต์ผ่านลำบาก หน้าฝนน้ำขังจนมองไม่เห็นความลึก',
    latitude: 13.7482,
    longitude: 100.5157,
    status: 'InProgress',
    priority: 'Medium',
    createdAt: '2026-11-07T10:15:00',
    completedAt: null,
  },
  {
    id: 136,
    userId: 6,
    technicianId: 22,
    title: 'ถนนแตกร้าว หน้าวัดประจำชุมชน',
    description: 'ผิวถนนแตกร้าวเป็นตาข่ายยาวประมาณ 30 เมตร เริ่มมีเศษหินหลุดออกมา',
    latitude: 13.7455,
    longitude: 100.4903,
    status: 'InProgress',
    priority: 'Medium',
    createdAt: '2026-11-06T13:20:00',
    completedAt: null,
  },
  {
    id: 135,
    userId: 1,
    technicianId: 23,
    title: 'ราวกันตกสะพานลอยหัก ทางข้ามหน้าตลาด',
    description:
      'ราวกันตกบนสะพานลอยหักหายไปช่วงหนึ่ง เด็กและผู้สูงอายุที่ใช้ทางข้ามเสี่ยงพลัดตกลงมา',
    latitude: 13.7588,
    longitude: 100.5072,
    status: 'InProgress',
    priority: 'High',
    createdAt: '2026-11-06T08:05:00',
    completedAt: null,
  },
  {
    id: 133,
    userId: 7,
    technicianId: null,
    title: 'ป้ายบอกทางซีดจาง สี่แยกบ้านใหม่',
    description: 'ป้ายบอกทางสีซีดจนอ่านไม่ออก คนต่างถิ่นเลี้ยวผิดบ่อย',
    latitude: 13.7601,
    longitude: 100.5241,
    status: 'InProgress',
    priority: 'Low',
    createdAt: '2026-11-05T15:30:00',
    completedAt: null,
  },
  {
    id: 131,
    userId: 1,
    technicianId: null,
    title: 'ไฟถนนดับต่อเนื่อง 3 ดวง ถนนริมคลอง',
    description: 'ไฟถนนริมคลองดับติดกัน 3 ดวง ช่วงกลางคืนมืดสนิท มีคนวิ่งออกกำลังกายผ่านเยอะ',
    latitude: 13.7419,
    longitude: 100.5064,
    status: 'InProgress',
    priority: 'Medium',
    createdAt: '2026-11-05T19:05:00',
    completedAt: null,
  },
  {
    id: 128,
    userId: 7,
    technicianId: null,
    title: 'ป้ายจราจรล้มขวางทางเท้า',
    description: 'ป้ายจราจรล้มขวางทางเท้าหลังลมแรงเมื่อคืน คนเดินต้องลงไปเดินบนถนน',
    latitude: 13.7375,
    longitude: 100.5112,
    status: 'Cancelled',
    priority: null,
    createdAt: '2026-11-03T08:10:00',
    completedAt: null,
  },
  {
    id: 126,
    userId: 1,
    technicianId: null,
    title: 'กิ่งไม้หักขวางช่องจราจร ถนนหน้าโรงเรียน',
    description: 'กิ่งไม้ใหญ่หักลงมาขวางช่องจราจรซ้าย รถต้องเบี่ยงออกมาเลนขวากะทันหัน',
    latitude: 13.7503,
    longitude: 100.5098,
    status: 'Cancelled',
    priority: null,
    createdAt: '2026-11-02T07:20:00',
    completedAt: null,
  },
  {
    id: 121,
    userId: 3,
    technicianId: 20,
    title: 'ไหล่ทางทรุด ถนนเลียบคลองส่งน้ำ',
    description: 'ไหล่ทางทรุดตัวลงไปประมาณ 15 เซนติเมตร ยาวราว 5 เมตร รถเลี่ยงลงไหล่ทางไม่ได้',
    latitude: 13.7524,
    longitude: 100.4958,
    status: 'Completed',
    priority: 'Medium',
    createdAt: '2026-10-30T09:40:00',
    completedAt: '2026-11-04T16:10:00',
  },
  {
    id: 117,
    userId: 1,
    technicianId: 24,
    title: 'แอสฟัลต์แตกร้าวเป็นแนวยาว ซอยเข้าหมู่บ้าน',
    description: 'ผิวแอสฟัลต์แตกร้าวเป็นแนวยาวตลอดซอย ยังไม่ลึกมากแต่เริ่มกว้างขึ้นเรื่อย ๆ',
    latitude: 13.7466,
    longitude: 100.5201,
    status: 'Completed',
    priority: 'Low',
    createdAt: '2026-10-28T11:05:00',
    completedAt: '2026-11-06T14:30:00',
  },
  {
    id: 109,
    userId: 6,
    technicianId: 20,
    title: 'ฝาท่อเสียงดัง หน้าตลาดเช้า',
    description: 'ฝาท่อไม่แน่น รถวิ่งผ่านแล้วกระแทกเสียงดังทั้งวัน ชาวบ้านแถวนั้นเดือดร้อน',
    latitude: 13.7571,
    longitude: 100.5003,
    status: 'Completed',
    priority: 'Medium',
    createdAt: '2026-10-20T08:25:00',
    completedAt: '2026-10-26T15:45:00',
  },
  {
    id: 102,
    userId: 1,
    technicianId: 20,
    title: 'หลุมบ่อหลายจุด หน้าวัด',
    description: 'หน้าวัดมีหลุมบ่อกระจายหลายจุด ช่วงงานบุญรถเข้าออกเยอะ เสี่ยงเกิดอุบัติเหตุ',
    latitude: 13.7438,
    longitude: 100.4989,
    status: 'Completed',
    priority: 'Medium',
    createdAt: '2026-10-15T10:50:00',
    completedAt: '2026-10-22T11:20:00',
  },
];

// ─── request_images ────────────────────────────────────────────────
/** imageUrl ว่างไว้ในรอบ mockup — UI จะแสดงกรอบรูป placeholder แทน */
function imageRows(startId: number, requestId: number, before: number, after = 0): RequestImage[] {
  const rows: RequestImage[] = [];
  for (let i = 0; i < before; i++) {
    rows.push({
      imageId: startId + i,
      requestId,
      imageUrl: '',
      stage: 'before',
      uploadedAt: '2026-11-01T09:00:00',
    });
  }
  for (let i = 0; i < after; i++) {
    rows.push({
      imageId: startId + before + i,
      requestId,
      imageUrl: '',
      stage: 'after',
      uploadedAt: '2026-11-06T15:00:00',
    });
  }
  return rows;
}

export const MOCK_REQUEST_IMAGES: RequestImage[] = [
  ...imageRows(1, 148, 4),
  ...imageRows(11, 147, 2),
  ...imageRows(21, 146, 3),
  ...imageRows(31, 145, 2),
  ...imageRows(41, 144, 3),
  ...imageRows(51, 143, 1),
  ...imageRows(61, 142, 3),
  ...imageRows(71, 140, 2),
  ...imageRows(81, 139, 3),
  ...imageRows(91, 137, 3),
  ...imageRows(101, 136, 2),
  ...imageRows(111, 133, 1),
  ...imageRows(121, 131, 2),
  ...imageRows(131, 128, 1),
  ...imageRows(141, 121, 3, 2),
  ...imageRows(151, 117, 2, 2),
  ...imageRows(161, 109, 2, 1),
  ...imageRows(171, 102, 3, 2),
  ...imageRows(181, 149, 2),
  ...imageRows(191, 126, 1),
  ...imageRows(201, 135, 3),
];

// ─── status_history ────────────────────────────────────────────────
export const MOCK_STATUS_HISTORY: StatusHistory[] = [
  // 149 — ส่งคำร้อง (ของผู้ใช้ปัจจุบัน)
  {
    historyId: 43,
    requestId: 149,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-11-10T10:05:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  // 126 — ยกเลิกโดยผู้แจ้ง (ของผู้ใช้ปัจจุบัน)
  {
    historyId: 44,
    requestId: 126,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-11-02T07:20:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 1 รูป',
  },
  {
    historyId: 45,
    requestId: 126,
    status: 'Cancelled',
    changedBy: 1,
    changedAt: '2026-11-02T09:10:00',
    comment: 'มีเจ้าหน้าที่มาตัดกิ่งไม้ออกแล้ว จึงขอยกเลิกคำร้อง',
  },
  // 148 — ส่งคำร้อง
  {
    historyId: 1,
    requestId: 148,
    status: 'Submitted',
    changedBy: 2,
    changedAt: '2026-11-10T08:47:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 4 รูป',
  },
  // 147
  {
    historyId: 2,
    requestId: 147,
    status: 'Submitted',
    changedBy: 3,
    changedAt: '2026-11-10T07:15:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  // 146 — รับเรื่อง/อนุมัติ
  {
    historyId: 3,
    requestId: 146,
    status: 'Submitted',
    changedBy: 4,
    changedAt: '2026-11-09T14:02:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 4,
    requestId: 146,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-10T09:20:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  // 145
  {
    historyId: 5,
    requestId: 145,
    status: 'Submitted',
    changedBy: 6,
    changedAt: '2026-11-09T18:40:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  // 144 — รับเรื่อง/อนุมัติ (วิกฤต)
  {
    historyId: 6,
    requestId: 144,
    status: 'Submitted',
    changedBy: 5,
    changedAt: '2026-11-09T21:30:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 7,
    requestId: 144,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-10T09:45:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “วิกฤต” และปล่อยงานเข้าคิวช่าง',
  },
  // 143
  {
    historyId: 8,
    requestId: 143,
    status: 'Submitted',
    changedBy: 7,
    changedAt: '2026-11-08T16:05:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 1 รูป',
  },
  // 142 — กำลังดำเนินการ (timeline เต็มตาม design)
  {
    historyId: 9,
    requestId: 142,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-11-08T09:12:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 10,
    requestId: 142,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-08T10:40:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 11,
    requestId: 142,
    status: 'InProgress',
    changedBy: 20,
    changedAt: '2026-11-09T08:30:00',
    comment: 'เริ่มซ่อมหลุมด้วยแอสฟัลต์ คาดว่าเสร็จภายใน 1–2 วัน',
  },
  // 140
  {
    historyId: 12,
    requestId: 140,
    status: 'Submitted',
    changedBy: 3,
    changedAt: '2026-11-08T06:50:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  {
    historyId: 13,
    requestId: 140,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-10T07:30:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  // 139 — ช่างรับงานแล้วแต่ยังไม่เริ่ม
  {
    historyId: 14,
    requestId: 139,
    status: 'Submitted',
    changedBy: 5,
    changedAt: '2026-11-07T07:40:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 15,
    requestId: 139,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-07T09:15:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “วิกฤต” และปล่อยงานเข้าคิวช่าง',
  },
  // 137 — ช่างรับงานแล้วแต่ยังไม่เริ่ม (ตาม design หน้า 13)
  {
    historyId: 16,
    requestId: 137,
    status: 'Submitted',
    changedBy: 5,
    changedAt: '2026-11-07T10:15:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 17,
    requestId: 137,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-07T11:50:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  // 136 — กำลังดำเนินการ
  {
    historyId: 18,
    requestId: 136,
    status: 'Submitted',
    changedBy: 6,
    changedAt: '2026-11-06T13:20:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  {
    historyId: 19,
    requestId: 136,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-06T15:00:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 20,
    requestId: 136,
    status: 'InProgress',
    changedBy: 22,
    changedAt: '2026-11-08T09:00:00',
    comment: 'เริ่มงานซ่อมผิวถนนบริเวณที่แตกร้าว',
  },
  // 135 — ช่างรับงานแล้วแต่ยังไม่เริ่ม (ของผู้ใช้ปัจจุบัน)
  {
    historyId: 46,
    requestId: 135,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-11-06T08:05:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 47,
    requestId: 135,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-06T10:25:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  // 133
  {
    historyId: 21,
    requestId: 133,
    status: 'Submitted',
    changedBy: 7,
    changedAt: '2026-11-05T15:30:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 1 รูป',
  },
  {
    historyId: 22,
    requestId: 133,
    status: 'InProgress',
    changedBy: 11,
    changedAt: '2026-11-05T17:10:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ไม่เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  // 131
  {
    historyId: 23,
    requestId: 131,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-11-05T19:05:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  {
    historyId: 24,
    requestId: 131,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-11-06T08:30:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  // 128 — ยกเลิกโดยผู้แจ้ง
  {
    historyId: 25,
    requestId: 128,
    status: 'Submitted',
    changedBy: 7,
    changedAt: '2026-11-03T08:10:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 1 รูป',
  },
  {
    historyId: 26,
    requestId: 128,
    status: 'Cancelled',
    changedBy: 7,
    changedAt: '2026-11-03T12:45:00',
    comment: 'เทศบาลมาเก็บป้ายออกแล้ว จึงขอยกเลิกคำร้อง',
  },
  // 121 — เสร็จสิ้น
  {
    historyId: 27,
    requestId: 121,
    status: 'Submitted',
    changedBy: 3,
    changedAt: '2026-10-30T09:40:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 28,
    requestId: 121,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-10-30T13:15:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 29,
    requestId: 121,
    status: 'InProgress',
    changedBy: 20,
    changedAt: '2026-11-02T08:20:00',
    comment: 'เริ่มงานถมไหล่ทางและบดอัด',
  },
  {
    historyId: 30,
    requestId: 121,
    status: 'Completed',
    changedBy: 20,
    changedAt: '2026-11-04T16:10:00',
    comment: 'ถมไหล่ทางและบดอัดเรียบร้อย ทดสอบรถวิ่งผ่านแล้วปกติ',
  },
  // 117 — เสร็จสิ้น
  {
    historyId: 31,
    requestId: 117,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-10-28T11:05:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  {
    historyId: 32,
    requestId: 117,
    status: 'InProgress',
    changedBy: 11,
    changedAt: '2026-10-29T09:00:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ไม่เร่งด่วน” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 33,
    requestId: 117,
    status: 'InProgress',
    changedBy: 24,
    changedAt: '2026-11-04T10:30:00',
    comment: 'เริ่มงานยาแนวรอยแตกตลอดแนว',
  },
  {
    historyId: 34,
    requestId: 117,
    status: 'Completed',
    changedBy: 24,
    changedAt: '2026-11-06T14:30:00',
    comment: 'ยาแนวรอยแตกเสร็จทั้งซอย เก็บงานเรียบร้อย',
  },
  // 109 — เสร็จสิ้น
  {
    historyId: 35,
    requestId: 109,
    status: 'Submitted',
    changedBy: 6,
    changedAt: '2026-10-20T08:25:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 2 รูป',
  },
  {
    historyId: 36,
    requestId: 109,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-10-20T14:00:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 37,
    requestId: 109,
    status: 'InProgress',
    changedBy: 20,
    changedAt: '2026-10-24T09:10:00',
    comment: 'เริ่มงานปรับระดับและยึดฝาท่อใหม่',
  },
  {
    historyId: 38,
    requestId: 109,
    status: 'Completed',
    changedBy: 20,
    changedAt: '2026-10-26T15:45:00',
    comment: 'เปลี่ยนยางรองฝาท่อและยึดใหม่ ไม่มีเสียงกระแทกแล้ว',
  },
  // 102 — เสร็จสิ้น
  {
    historyId: 39,
    requestId: 102,
    status: 'Submitted',
    changedBy: 1,
    changedAt: '2026-10-15T10:50:00',
    comment: 'ส่งคำร้องพร้อมแนบรูป 3 รูป',
  },
  {
    historyId: 40,
    requestId: 102,
    status: 'InProgress',
    changedBy: 10,
    changedAt: '2026-10-15T15:30:00',
    comment: 'ตรวจสอบแล้ว กำหนดความสำคัญ “ปานกลาง” และปล่อยงานเข้าคิวช่าง',
  },
  {
    historyId: 41,
    requestId: 102,
    status: 'InProgress',
    changedBy: 20,
    changedAt: '2026-10-19T08:00:00',
    comment: 'เริ่มงานซ่อมหลุมทีละจุด',
  },
  {
    historyId: 42,
    requestId: 102,
    status: 'Completed',
    changedBy: 20,
    changedAt: '2026-10-22T11:20:00',
    comment: 'ซ่อมหลุมครบทุกจุดหน้าวัด ผิวถนนเรียบแล้ว',
  },
];

// ─── กราฟจำนวนคำร้องรายสัปดาห์ (Dashboard) ──────────────────────────
export interface WeeklyPoint {
  label: string;
  value: number;
  current: boolean;
}

export const MOCK_WEEKLY_CHART: WeeklyPoint[] = [
  { label: '22 ก.ย.', value: 18, current: false },
  { label: '29 ก.ย.', value: 24, current: false },
  { label: '6 ต.ค.', value: 21, current: false },
  { label: '13 ต.ค.', value: 30, current: false },
  { label: '20 ต.ค.', value: 27, current: false },
  { label: '27 ต.ค.', value: 35, current: false },
  { label: '3 พ.ย.', value: 31, current: false },
  { label: '10 พ.ย.', value: 19, current: true },
];

// ════════════════════════════════════════════════════════════════════
// helper — ทุกหน้าจอเรียกใช้จากที่นี่ที่เดียว
// ════════════════════════════════════════════════════════════════════

export function findUser(id: number | null): User | undefined {
  if (id === null) return undefined;
  return MOCK_USERS.find((u) => u.id === id);
}

export function userName(id: number | null, fallback = 'ยังไม่มีผู้รับ'): string {
  return findUser(id)?.name ?? fallback;
}

export function imagesOf(
  requestId: number,
  stage?: ImageStage,
  source: RequestImage[] = MOCK_REQUEST_IMAGES,
): RequestImage[] {
  return source.filter((img) => img.requestId === requestId && (!stage || img.stage === stage));
}

export function historyOf(
  requestId: number,
  source: StatusHistory[] = MOCK_STATUS_HISTORY,
): StatusHistory[] {
  return source
    .filter((h) => h.requestId === requestId)
    .sort((a, b) => a.changedAt.localeCompare(b.changedAt));
}

/** RR-69-0142 — สร้างจาก id อัตโนมัติ ไม่มีช่องให้กรอกที่ไหน */
export function requestCode(r: RepairRequest): string {
  const buddhistYear = new Date(r.createdAt).getFullYear() + 543;
  return `RR-${String(buddhistYear).slice(-2)}-${String(r.id).padStart(4, '0')}`;
}

/**
 * แปลง 4 สถานะใน DB เป็น 6 สถานะที่ design ต้องการ
 * - Submitted                                  -> ส่งคำร้อง
 * - InProgress + ยังไม่มีช่าง                     -> รับเรื่อง/อนุมัติ
 * - InProgress + มีช่าง + ช่างยังไม่บันทึกเริ่มงาน -> ช่างรับงาน
 * - InProgress + ช่างบันทึกเริ่มงานแล้ว            -> กำลังดำเนินการ
 */
export function displayStatus(
  r: RepairRequest,
  history: StatusHistory[] = MOCK_STATUS_HISTORY,
): DisplayStatus {
  if (r.status === 'Cancelled') return 'cancelled';
  if (r.status === 'Completed') return 'completed';
  if (r.status === 'Submitted') return 'submitted';
  if (r.technicianId === null) return 'approved';

  const started = history.some(
    (h) => h.requestId === r.id && h.status === 'InProgress' && h.changedBy === r.technicianId,
  );
  return started ? 'inProgress' : 'accepted';
}

/** เวลาที่แอดมินอนุมัติ = เวลาที่ปล่อยงานเข้าคิวช่าง */
export function approvedAt(
  requestId: number,
  history: StatusHistory[] = MOCK_STATUS_HISTORY,
): string | null {
  return historyOf(requestId, history).find((h) => h.status === 'InProgress')?.changedAt ?? null;
}

/** เวลาที่ช่างกดเริ่มงาน — null แปลว่ายังไม่เริ่ม */
export function startedAt(
  r: RepairRequest,
  history: StatusHistory[] = MOCK_STATUS_HISTORY,
): string | null {
  if (r.technicianId === null) return null;
  return (
    historyOf(r.id, history).find(
      (h) => h.status === 'InProgress' && h.changedBy === r.technicianId,
    )?.changedAt ?? null
  );
}

/** เกินเวลาซ่อมตามระดับความสำคัญหรือยัง — ใช้กับ KPI หน้า Dashboard */
export function isOverdue(r: RepairRequest, now: Date = new Date()): boolean {
  if (r.status === 'Completed' || r.status === 'Cancelled') return false;
  if (r.priority === null) return false;

  const deadline = new Date(r.createdAt);
  deadline.setDate(deadline.getDate() + SLA_DAYS[r.priority]);
  return now > deadline;
}

/** ระยะทางเส้นตรงจากตำแหน่งตั้งต้นของช่าง (กม.) */
export function distanceKm(latitude: number, longitude: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(latitude - TECHNICIAN_ORIGIN.latitude);
  const dLng = toRad(longitude - TECHNICIAN_ORIGIN.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(TECHNICIAN_ORIGIN.latitude)) *
      Math.cos(toRad(latitude)) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}

// ─── วันที่แบบไทย ───────────────────────────────────────────────────
const THAI_MONTH_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTH_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_DAY_FULL = [
  'วันอาทิตย์',
  'วันจันทร์',
  'วันอังคาร',
  'วันพุธ',
  'วันพฤหัสบดี',
  'วันศุกร์',
  'วันเสาร์',
];

/** '8 พ.ย. 2569' */
export function thaiDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${THAI_MONTH_SHORT[d.getMonth()]} ${d.getFullYear() + 543}`;
}

/** '8 พ.ย. 69' สำหรับตารางที่พื้นที่แคบ */
export function thaiDateShort(iso: string): string {
  const d = new Date(iso);
  const year = String(d.getFullYear() + 543).slice(-2);
  return `${d.getDate()} ${THAI_MONTH_SHORT[d.getMonth()]} ${year}`;
}

/** '09:12 น.' */
export function thaiTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} น.`;
}

/** '8 พ.ย. 2569 · 09:12 น.' */
export function thaiDateTime(iso: string): string {
  return `${thaiDate(iso)} · ${thaiTime(iso)}`;
}

/** 'วันอังคารที่ 10 พฤศจิกายน 2569' สำหรับ topbar ของแอดมิน */
export function thaiDateFull(date: Date = new Date()): string {
  const day = THAI_DAY_FULL[date.getDay()];
  const month = THAI_MONTH_FULL[date.getMonth()];
  return `${day}ที่ ${date.getDate()} ${month} ${date.getFullYear() + 543}`;
}

/** '35 นาทีที่แล้ว' / '3 ชั่วโมงที่แล้ว' / '5 วันที่แล้ว' */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const diffMin = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'เมื่อสักครู่';
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} ชั่วโมงที่แล้ว`;

  return `${Math.floor(diffHour / 24)} วันที่แล้ว`;
}

// ─── timeline ความคืบหน้า ───────────────────────────────────────────
// ใช้ร่วมกันทั้งหน้ารายละเอียดของประชาชน หน้าตรวจสอบของแอดมิน และหน้างานของช่าง

export interface TimelineStep {
  key: string;
  title: string;
  actor: string;
  time: string;
  note: string;
  state: 'done' | 'current' | 'upcoming';
}

/** ลำดับขั้นหลักที่แสดงเสมอ (เส้นทางที่ไม่ถูกยกเลิก) */
const STEP_ORDER: DisplayStatus[] = [
  'submitted',
  'approved',
  'accepted',
  'inProgress',
  'completed',
];

/** ข้อความเมื่อยังไม่ถึงขั้นตอนนั้น */
const PENDING_NOTE: Record<DisplayStatus, string> = {
  submitted: '',
  approved: 'รอแอดมินตรวจสอบและตั้งความสำคัญ',
  accepted: 'รอช่างกดรับงานจากคิว',
  inProgress: 'ยังไม่ถึงขั้นตอนนี้',
  completed: 'รอช่างปิดงานและแนบรูปหลังซ่อม',
  cancelled: '',
};

/** คำเรียกบทบาทบน timeline (ต่างจาก ROLE_LABEL ที่ใช้ในหน้าจัดการบัญชี) */
const ACTOR_ROLE: Record<UserRole, string> = {
  User: 'ผู้แจ้ง',
  Admin: 'เจ้าหน้าที่',
  Technician: 'ช่าง',
};

function describeRow(row: StatusHistory | undefined) {
  if (!row) return { actor: '', time: '', note: '' };

  const user = findUser(row.changedBy);
  return {
    actor: user ? `${user.name} · ${ACTOR_ROLE[user.role]}` : '',
    time: thaiDateTime(row.changedAt),
    note: row.comment ?? '',
  };
}

export function timelineSteps(
  r: RepairRequest,
  history: StatusHistory[] = MOCK_STATUS_HISTORY,
): TimelineStep[] {
  const current = displayStatus(r, history);
  const rows = historyOf(r.id, history);
  const rowOf = (match: (h: StatusHistory) => boolean) => rows.find(match);

  if (current === 'cancelled') {
    return [
      {
        key: 'submitted',
        title: STATUS_LABEL['submitted'],
        state: 'done',
        ...describeRow(rowOf((h) => h.status === 'Submitted')),
      },
      {
        key: 'cancelled',
        title: STATUS_LABEL['cancelled'],
        state: 'current',
        ...describeRow(rowOf((h) => h.status === 'Cancelled')),
      },
    ];
  }

  const activeIndex = STEP_ORDER.indexOf(current);

  return STEP_ORDER.map((step, index) => {
    const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'upcoming';
    let detail = { actor: '', time: '', note: PENDING_NOTE[step] };

    if (state !== 'upcoming') {
      if (step === 'submitted') {
        detail = describeRow(rowOf((h) => h.status === 'Submitted'));
      } else if (step === 'approved') {
        detail = describeRow(rowOf((h) => h.status === 'InProgress'));
      } else if (step === 'accepted') {
        const tech = findUser(r.technicianId);
        detail = {
          actor: tech ? `${tech.name} · ช่าง` : '',
          time: '',
          note: 'ช่างกดรับงานจากคิวแล้ว',
        };
      } else if (step === 'inProgress') {
        detail = describeRow(
          rowOf((h) => h.status === 'InProgress' && h.changedBy === r.technicianId),
        );
      } else {
        detail = describeRow(rowOf((h) => h.status === 'Completed'));
      }
    }

    return { key: step, title: STATUS_LABEL[step], state, ...detail };
  });
}
