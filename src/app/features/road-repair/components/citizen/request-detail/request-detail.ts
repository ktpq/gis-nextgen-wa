import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CURRENT_CITIZEN_ID,
  DisplayStatus,
  MOCK_REQUESTS,
  MOCK_STATUS_HISTORY,
  StatusHistory,
  TimelineStep,
  displayStatus,
  imagesOf,
  requestCode,
  thaiDateTime,
  timelineSteps,
} from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { StatusChip } from '../../shared/status-chip/status-chip';
import { TimelineItem } from '../../shared/timeline-item/timeline-item';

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
    return r ? timelineSteps(r, this.history()) : [];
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
