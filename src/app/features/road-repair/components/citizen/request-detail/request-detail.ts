import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CURRENT_CITIZEN_ID,
  DisplayStatus,
  MOCK_REQUESTS,
  MOCK_STATUS_HISTORY,
  STATUS_LABEL,
  StatusHistory,
  UserRole,
  displayStatus,
  findUser,
  historyOf,
  imagesOf,
  requestCode,
  thaiDateTime,
} from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { StatusChip } from '../../shared/status-chip/status-chip';
import { TimelineItem } from '../../shared/timeline-item/timeline-item';

/** ลำดับขั้นหลักที่ timeline แสดงเสมอ (เส้นทางที่ไม่ถูกยกเลิก) */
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

export interface TimelineStep {
  key: string;
  title: string;
  actor: string;
  time: string;
  note: string;
  state: 'done' | 'current' | 'upcoming';
}

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, StatusChip, PriorityBadge, MapPlaceholder, TimelineItem],
  templateUrl: './request-detail.html',
  styleUrl: './request-detail.scss',
})
export class RequestDetail {
  private route = inject(ActivatedRoute);

  /** แถว status_history ที่เกิดจากการกดปุ่มในหน้านี้ (ยกเลิกคำร้อง) */
  private extraHistory = signal<StatusHistory[]>([]);

  request = signal(
    MOCK_REQUESTS.find((r) => r.id === Number(this.route.snapshot.paramMap.get('id'))) ?? null,
  );

  history = computed(() => [...MOCK_STATUS_HISTORY, ...this.extraHistory()]);

  code = computed(() => {
    const r = this.request();
    return r ? requestCode(r) : '';
  });

  status = computed<DisplayStatus | null>(() => {
    const r = this.request();
    return r ? displayStatus(r, this.history()) : null;
  });

  reportedAt = computed(() => {
    const r = this.request();
    return r ? thaiDateTime(r.createdAt) : '';
  });

  photos = computed(() => {
    const r = this.request();
    return r ? imagesOf(r.id, 'before') : [];
  });

  pins = computed(() => {
    const r = this.request();
    return r
      ? [{ id: r.id, latitude: r.latitude, longitude: r.longitude, priority: r.priority }]
      : [];
  });

  coords = computed(() => {
    const r = this.request();
    return r ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : '';
  });

  canCancel = computed(() => this.request()?.status === 'Submitted');

  steps = computed<TimelineStep[]>(() => {
    const r = this.request();
    const current = this.status();
    if (!r || !current) return [];

    const rows = historyOf(r.id, this.history());
    const rowOf = (match: (h: StatusHistory) => boolean) => rows.find(match);
    const describe = (row: StatusHistory | undefined) => {
      if (!row) return { actor: '', time: '', note: '' };
      const user = findUser(row.changedBy);
      return {
        actor: user ? `${user.name} · ${ACTOR_ROLE[user.role]}` : '',
        time: thaiDateTime(row.changedAt),
        note: row.comment ?? '',
      };
    };

    if (current === 'cancelled') {
      return [
        {
          key: 'submitted',
          title: STATUS_LABEL['submitted'],
          state: 'done',
          ...describe(rowOf((h) => h.status === 'Submitted')),
        },
        {
          key: 'cancelled',
          title: STATUS_LABEL['cancelled'],
          state: 'current',
          ...describe(rowOf((h) => h.status === 'Cancelled')),
        },
      ];
    }

    const activeIndex = STEP_ORDER.indexOf(current);

    return STEP_ORDER.map((step, index) => {
      const state = index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'upcoming';
      let detail = { actor: '', time: '', note: PENDING_NOTE[step] };

      if (state !== 'upcoming') {
        if (step === 'submitted') {
          detail = describe(rowOf((h) => h.status === 'Submitted'));
        } else if (step === 'approved') {
          detail = describe(rowOf((h) => h.status === 'InProgress'));
        } else if (step === 'accepted') {
          const tech = findUser(r.technicianId);
          detail = {
            actor: tech ? `${tech.name} · ช่าง` : '',
            time: '',
            note: 'ช่างกดรับงานจากคิวแล้ว',
          };
        } else if (step === 'inProgress') {
          detail = describe(
            rowOf((h) => h.status === 'InProgress' && h.changedBy === r.technicianId),
          );
        } else {
          detail = describe(rowOf((h) => h.status === 'Completed'));
        }
      }

      return { key: step, title: STATUS_LABEL[step], state, ...detail };
    });
  });

  cancelRequest() {
    const r = this.request();
    if (!r || r.status !== 'Submitted') return;

    this.request.set({ ...r, status: 'Cancelled' });
    this.extraHistory.update((rows) => [
      ...rows,
      {
        historyId: Date.now(),
        requestId: r.id,
        status: 'Cancelled',
        changedBy: CURRENT_CITIZEN_ID,
        changedAt: new Date().toISOString().slice(0, 19),
        comment: 'ผู้แจ้งยกเลิกคำร้องเอง',
      },
    ]);
  }
}
