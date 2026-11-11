import { DisplayStatus, RequestDetail, StatusHistoryEntry } from '../../core';
import { STATUS_LABEL, TimelineStep, thaiDateTime } from './mock-data';

/**
 * แปลงคำร้องจาก API เป็นขั้นตอนบนไทม์ไลน์
 *
 * ทำไมไม่ใช้ timelineSteps() ใน mock-data:
 *   ตัวนั้นรับ StatusHistory[] ที่มีฟิลด์ requestId แล้วไปกรองเอาแถวของใบนี้เอง
 *   แต่ API ไม่ได้ส่ง requestId มาด้วย (ไม่จำเป็น เพราะทุกแถวเป็นของใบนี้อยู่แล้ว)
 *   และตัวนั้นต้องเดาสถานะที่แสดงผลจาก history เอง ส่วน API คำนวณมาให้แล้วใน displayStatus
 *
 * ผลลัพธ์เป็น TimelineStep รูปร่างเดิม <app-timeline-item> จึงใช้ต่อได้โดยไม่ต้องแก้
 */

/** ลำดับขั้นหลักที่แสดงเสมอ (เส้นทางที่ไม่ถูกยกเลิก) */
const STEP_ORDER: DisplayStatus[] = ['submitted', 'approved', 'accepted', 'inProgress', 'completed'];

/** ข้อความเมื่อยังมาไม่ถึงขั้นนั้น */
const PENDING_NOTE: Record<DisplayStatus, string> = {
  submitted: '',
  approved: 'รอแอดมินตรวจสอบและตั้งความสำคัญ',
  accepted: 'รอช่างกดรับงานจากคิว',
  inProgress: 'ยังไม่ถึงขั้นตอนนี้',
  completed: 'รอช่างปิดงานและแนบรูปหลังซ่อม',
  cancelled: '',
};

const ACTOR_ROLE: Record<string, string> = {
  User: 'ผู้แจ้ง',
  Admin: 'เจ้าหน้าที่',
  Technician: 'ช่าง',
};

interface StepDetail {
  actor: string;
  time: string;
  note: string;
}

/** ชื่อ + บทบาท จากแถวประวัติ เช่น 'สมชาย ใจดี · ช่าง' */
function actorOf(row: StatusHistoryEntry | undefined): string {
  if (!row?.changedByName) return '';

  const role = row.changedByRole ? ACTOR_ROLE[row.changedByRole] : undefined;
  return role ? `${row.changedByName} · ${role}` : row.changedByName;
}

function describe(row: StatusHistoryEntry | undefined, fallbackTime: string | null): StepDetail {
  // เวลาเอาจากฟิลด์ของคำร้องเป็นหลัก (approvedAt / startedAt / ...) เพราะ SP คำนวณมาให้ตรงแล้ว
  // ส่วนชื่อคนทำกับหมายเหตุมีแต่ใน history เท่านั้น
  const time = fallbackTime ?? row?.changedAt ?? '';

  return {
    actor: actorOf(row),
    time: time ? thaiDateTime(time) : '',
    note: row?.comment ?? '',
  };
}

export function buildTimelineSteps(detail: RequestDetail): TimelineStep[] {
  const rows = detail.history;
  const rowOf = (match: (h: StatusHistoryEntry) => boolean) => rows.find(match);

  const submittedRow = rowOf((h) => h.status === 'Submitted');

  if (detail.displayStatus === 'cancelled') {
    const cancelledRow = rowOf((h) => h.status === 'Cancelled');

    return [
      {
        key: 'submitted',
        title: STATUS_LABEL['submitted'],
        state: 'done',
        ...describe(submittedRow, detail.createdAt),
      },
      {
        key: 'cancelled',
        title: STATUS_LABEL['cancelled'],
        state: 'current',
        ...describe(cancelledRow, null),
      },
    ];
  }

  const activeIndex = STEP_ORDER.indexOf(detail.displayStatus);

  return STEP_ORDER.map((step, index) => {
    const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'upcoming';

    if (state === 'upcoming') {
      return { key: step, title: STATUS_LABEL[step], state, actor: '', time: '', note: PENDING_NOTE[step] };
    }

    return { key: step, title: STATUS_LABEL[step], state, ...detailOfStep(step, detail, rowOf) };
  });
}

function detailOfStep(
  step: DisplayStatus,
  detail: RequestDetail,
  rowOf: (match: (h: StatusHistoryEntry) => boolean) => StatusHistoryEntry | undefined,
): StepDetail {
  switch (step) {
    case 'submitted':
      return describe(
        rowOf((h) => h.status === 'Submitted'),
        detail.createdAt,
      );

    // แอดมินอนุมัติกับช่างเริ่มงาน บันทึกเป็น InProgress เหมือนกัน
    // แยกกันที่บทบาทของคนที่เปลี่ยน ซึ่ง SP ส่ง changedByRole มาให้แล้ว
    case 'approved':
      return describe(
        rowOf((h) => h.status === 'InProgress' && h.changedByRole === 'Admin'),
        detail.approvedAt,
      );

    // ขั้น "ช่างรับงาน" ไม่ได้บันทึกลง status_history (สถานะไม่เปลี่ยน)
    // มีแต่คอลัมน์ accepted_at จึงต้องประกอบข้อความเอง
    case 'accepted':
      return {
        actor: detail.technicianName ? `${detail.technicianName} · ช่าง` : '',
        time: detail.acceptedAt ? thaiDateTime(detail.acceptedAt) : '',
        note: 'ช่างกดรับงานจากคิวแล้ว',
      };

    case 'inProgress':
      return describe(
        rowOf((h) => h.status === 'InProgress' && h.changedByRole === 'Technician'),
        detail.startedAt,
      );

    default:
      return describe(
        rowOf((h) => h.status === 'Completed'),
        detail.completedAt,
      );
  }
}
