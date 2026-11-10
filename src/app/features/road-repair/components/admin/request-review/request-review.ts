import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  CURRENT_ADMIN_ID,
  MOCK_REQUESTS,
  MOCK_STATUS_HISTORY,
  PRIORITY_LABEL,
  Priority,
  StatusHistory,
  displayStatus,
  findUser,
  imagesOf,
  requestCode,
  thaiDateTime,
  timelineSteps,
} from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { StatusChip } from '../../shared/status-chip/status-chip';
import { TimelineItem } from '../../shared/timeline-item/timeline-item';

/** คำอธิบายใต้ตัวเลือกแต่ละระดับ ตาม design หน้า 9 */
const PRIORITY_HINT: Record<Priority, string> = {
  Low: 'ไม่กระทบการสัญจร ซ่อมตามคิวได้',
  Medium: 'กระทบการสัญจรบางส่วน',
  High: 'เสี่ยงต่ออุบัติเหตุ ควรซ่อมโดยเร็ว',
  Critical: 'อันตรายสูง ต้องซ่อมทันที',
};

@Component({
  selector: 'app-request-review',
  imports: [RouterLink, StatusChip, PriorityBadge, MapPlaceholder, TimelineItem],
  templateUrl: './request-review.html',
  styleUrl: './request-review.scss',
})
export class RequestReview {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly options = (['Low', 'Medium', 'High', 'Critical'] as Priority[]).map((key) => ({
    key,
    label: PRIORITY_LABEL[key],
    hint: PRIORITY_HINT[key],
  }));

  private extraHistory = signal<StatusHistory[]>([]);

  request = signal(
    MOCK_REQUESTS.find((r) => r.id === Number(this.route.snapshot.paramMap.get('id'))) ?? null,
  );

  picked = signal<Priority | null>(null);
  saving = signal(false);

  history = computed(() => [...MOCK_STATUS_HISTORY, ...this.extraHistory()]);

  code = computed(() => {
    const r = this.request();
    return r ? requestCode(r) : '';
  });

  status = computed(() => {
    const r = this.request();
    return r ? displayStatus(r, this.history()) : null;
  });

  reporter = computed(() => findUser(this.request()?.userId ?? null));

  reportedAt = computed(() => {
    const r = this.request();
    return r ? thaiDateTime(r.createdAt) : '';
  });

  coords = computed(() => {
    const r = this.request();
    return r ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : '';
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

  /** กล่องตั้งความสำคัญจะโชว์เฉพาะคำร้องที่ยังรอตรวจสอบ */
  needsReview = computed(() => this.request()?.status === 'Submitted');

  reviewedNote = computed(() => {
    const r = this.request();
    if (!r) return '';
    if (r.status === 'Cancelled') return 'คำร้องนี้ถูกผู้แจ้งยกเลิกไปแล้ว';

    const row = this.history().find((h) => h.requestId === r.id && h.status === 'InProgress');
    if (!row) return 'คำร้องนี้ผ่านขั้นตอนตรวจสอบไปแล้ว';

    const admin = findUser(row.changedBy);
    return `ตรวจสอบแล้วโดย ${admin?.name ?? 'เจ้าหน้าที่'} เมื่อ ${thaiDateTime(row.changedAt)}`;
  });

  steps = computed(() => {
    const r = this.request();
    return r ? timelineSteps(r, this.history()) : [];
  });

  pick(priority: Priority) {
    this.picked.set(priority);
  }

  approve() {
    const r = this.request();
    const priority = this.picked();
    if (!r || !priority || r.status !== 'Submitted') return;

    this.saving.set(true);

    // อนุมัติ = ตั้ง priority แล้วปล่อยเข้าคิว (technicianId ยังเป็น null)
    this.request.set({ ...r, status: 'InProgress', priority });
    this.extraHistory.update((rows) => [
      ...rows,
      {
        historyId: Date.now(),
        requestId: r.id,
        status: 'InProgress',
        changedBy: CURRENT_ADMIN_ID,
        changedAt: new Date().toISOString().slice(0, 19),
        comment: `ตรวจสอบแล้ว กำหนดความสำคัญ “${PRIORITY_LABEL[priority]}” และปล่อยงานเข้าคิวช่าง`,
      },
    ]);

    setTimeout(() => this.router.navigateByUrl('/road-repair/admin/requests'), 1200);
  }
}
