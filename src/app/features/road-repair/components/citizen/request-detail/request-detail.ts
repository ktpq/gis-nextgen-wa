import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { RequestDetail as RequestDetailModel, RequestService } from '../../../../../core';
import { TimelineStep, thaiDateTime } from '../../../mock-data';
import { buildTimelineSteps } from '../../../request-timeline';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { RequestMap } from '../../shared/request-map/request-map';
import { StatusChip } from '../../shared/status-chip/status-chip';
import { TimelineItem } from '../../shared/timeline-item/timeline-item';

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, StatusChip, PriorityBadge, RequestMap, TimelineItem],
  templateUrl: './request-detail.html',
  styleUrl: './request-detail.scss',
})
export class RequestDetail {
  private route = inject(ActivatedRoute);
  private requestService = inject(RequestService);

  request = signal<RequestDetailModel | null>(null);
  isLoading = signal(true);

  reportedAt = computed(() => {
    const r = this.request();
    return r ? thaiDateTime(r.createdAt) : '';
  });

  /** รูปก่อนซ่อมที่ผู้แจ้งแนบมา */
  photosBefore = computed(() => this.request()?.images.filter((i) => i.stage === 'before') ?? []);

  /** รูปหลังซ่อมที่ช่างแนบตอนปิดงาน */
  photosAfter = computed(() => this.request()?.images.filter((i) => i.stage === 'after') ?? []);

  coords = computed(() => {
    const r = this.request();
    return r ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : '';
  });

  steps = computed<TimelineStep[]>(() => {
    const r = this.request();
    return r ? buildTimelineSteps(r) : [];
  });

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.requestService.getById(id).subscribe({
      next: (detail) => {
        this.request.set(detail);
        this.isLoading.set(false);
      },

      // API ตอบ 404 เหมือนกันทั้งกรณีไม่มีคำร้องใบนี้จริง และกรณีมีแต่ไม่ใช่ของเรา
      // (ตั้งใจออกแบบไว้แบบนั้น เพื่อไม่ให้ไล่เดา id แล้วรู้ว่าใบไหนมีอยู่จริง)
      // ฝั่งนี้จึงแสดงกล่อง "ไม่พบคำร้องนี้" เหมือนกันทั้งสองกรณี
      error: () => {
        this.request.set(null);
        this.isLoading.set(false);
      },
    });
  }
}
