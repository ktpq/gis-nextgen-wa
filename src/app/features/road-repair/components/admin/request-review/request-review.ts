import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import {
  Priority,
  RequestDetail,
  RequestService,
} from '../../../../../core';
import { PRIORITY_LABEL, TimelineStep, thaiDateTime } from '../../../mock-data';
import { buildTimelineSteps } from '../../../request-timeline';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { RequestMap } from '../../shared/request-map/request-map';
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
  imports: [RouterLink, StatusChip, PriorityBadge, RequestMap, TimelineItem],
  templateUrl: './request-review.html',
  styleUrl: './request-review.scss',
})
export class RequestReview {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private requestService = inject(RequestService);

  private readonly requestId = Number(this.route.snapshot.paramMap.get('id'));

  readonly options = (['Low', 'Medium', 'High', 'Critical'] as Priority[]).map((key) => ({
    key,
    label: PRIORITY_LABEL[key],
    hint: PRIORITY_HINT[key],
  }));

  request = signal<RequestDetail | null>(null);
  isLoading = signal(true);

  picked = signal<Priority | null>(null);
  saving = signal(false);
  errorMessage = signal('');

  reportedAt = computed(() => {
    const r = this.request();
    return r ? thaiDateTime(r.createdAt) : '';
  });

  coords = computed(() => {
    const r = this.request();
    return r ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : '';
  });

  /** รูปก่อนซ่อมที่ผู้แจ้งแนบมา */
  photos = computed(() => this.request()?.images.filter((i) => i.stage === 'before') ?? []);

  /** กล่องตั้งความสำคัญจะโชว์เฉพาะคำร้องที่ยังรอตรวจสอบ */
  needsReview = computed(() => this.request()?.displayStatus === 'submitted');

  reviewedNote = computed(() => {
    const r = this.request();
    if (!r) return '';
    if (r.displayStatus === 'cancelled') return 'คำร้องนี้ถูกยกเลิกไปแล้ว';

    // แถว InProgress แถวแรกที่แอดมินเป็นคนเปลี่ยน = ตอนที่อนุมัติ
    const row = r.history.find((h) => h.status === 'InProgress' && h.changedByRole === 'Admin');
    if (!row) return 'คำร้องนี้ผ่านขั้นตอนตรวจสอบไปแล้ว';

    return `ตรวจสอบแล้วโดย ${row.changedByName ?? 'เจ้าหน้าที่'} เมื่อ ${thaiDateTime(row.changedAt)}`;
  });

  steps = computed<TimelineStep[]>(() => {
    const r = this.request();
    return r ? buildTimelineSteps(r) : [];
  });

  constructor() {
    this.load();
  }

  pick(priority: Priority) {
    this.picked.set(priority);
  }

  approve() {
    const priority = this.picked();
    if (!priority || this.saving()) return;

    this.saving.set(true);
    this.errorMessage.set('');

    this.requestService.approve(this.requestId, { priority }).subscribe({
      next: () => {
        this.router.navigateByUrl('/road-repair/admin/requests');
      },
      error: (err) => {
        this.saving.set(false);

        // 409 = มีแอดมินอีกคนอนุมัติไปแล้วระหว่างที่เราเปิดหน้านี้ค้างไว้
        // โหลดข้อมูลใหม่เพื่อให้หน้าจอตรงกับความจริง แทนที่จะปล่อยให้กดซ้ำไปเรื่อย ๆ
        if (err?.status === 409) {
          this.errorMessage.set(err?.error?.message ?? 'คำร้องนี้ผ่านการตรวจสอบไปแล้ว');
          this.load();
          return;
        }

        this.errorMessage.set(err?.error?.message ?? 'อนุมัติคำร้องไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      },
    });
  }

  private load() {
    this.isLoading.set(true);

    this.requestService.getById(this.requestId).subscribe({
      next: (detail) => {
        this.request.set(detail);
        this.isLoading.set(false);
      },

      // API ตอบ 404 ทั้งกรณีไม่มีคำร้องใบนี้จริง และกรณีเข้าถึงไม่ได้
      error: () => {
        this.request.set(null);
        this.isLoading.set(false);
      },
    });
  }
}
