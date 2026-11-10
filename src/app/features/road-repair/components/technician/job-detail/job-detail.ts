import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CURRENT_TECHNICIAN_ID,
  MOCK_REQUESTS,
  MOCK_STATUS_HISTORY,
  StatusHistory,
  displayStatus,
  distanceKm,
  historyOf,
  imagesOf,
  requestCode,
  thaiDate,
  thaiDateTime,
  userName,
} from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { StatusChip } from '../../shared/status-chip/status-chip';

const STEPS = ['รับงานแล้ว', 'เริ่มงาน', 'เสร็จสิ้นงาน'];

interface PhotoPreview {
  name: string;
  url: string;
}

@Component({
  selector: 'app-job-detail',
  imports: [ReactiveFormsModule, RouterLink, StatusChip, PriorityBadge, MapPlaceholder],
  templateUrl: './job-detail.html',
  styleUrl: './job-detail.scss',
})
export class JobDetail {
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  private extraHistory = signal<StatusHistory[]>([]);

  request = signal(
    MOCK_REQUESTS.find((r) => r.id === Number(this.route.snapshot.paramMap.get('id'))) ?? null,
  );

  afterPhotos = signal<PhotoPreview[]>([]);

  closeForm = this.fb.nonNullable.group({ summary: [''] });

  constructor() {
    // ช่องสรุปการซ่อมยังพิมพ์ไม่ได้จนกว่าจะกดเริ่มงาน
    if (this.status() === 'accepted') this.closeForm.controls.summary.disable();

    inject(DestroyRef).onDestroy(() => {
      for (const photo of this.afterPhotos()) URL.revokeObjectURL(photo.url);
    });
  }

  history = computed(() => [...MOCK_STATUS_HISTORY, ...this.extraHistory()]);

  code = computed(() => {
    const r = this.request();
    return r ? requestCode(r) : '';
  });

  status = computed(() => {
    const r = this.request();
    return r ? displayStatus(r, this.history()) : null;
  });

  reporter = computed(() => userName(this.request()?.userId ?? null, '-'));

  reportedOn = computed(() => {
    const r = this.request();
    return r ? thaiDate(r.createdAt) : '';
  });

  acceptedAt = computed(() => {
    const r = this.request();
    if (!r) return '';
    const row = historyOf(r.id, this.history()).find((h) => h.status === 'InProgress');
    return row ? thaiDateTime(row.changedAt) : '';
  });

  beforePhotos = computed(() => {
    const r = this.request();
    return r ? imagesOf(r.id, 'before') : [];
  });

  savedAfterPhotos = computed(() => {
    const r = this.request();
    return r ? imagesOf(r.id, 'after') : [];
  });

  summaryNote = computed(() => {
    const r = this.request();
    if (!r) return '';
    return historyOf(r.id, this.history()).find((h) => h.status === 'Completed')?.comment ?? '';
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

  distance = computed(() => {
    const r = this.request();
    return r ? distanceKm(r.latitude, r.longitude) : 0;
  });

  /** ดัชนีขั้นปัจจุบัน: รับงานแล้ว 0 · เริ่มงาน 1 · เสร็จสิ้น 2 */
  private stepIndex = computed(() => {
    const s = this.status();
    if (s === 'completed') return 2;
    if (s === 'inProgress') return 1;
    return 0;
  });

  steps = computed(() =>
    STEPS.map((label, index) => ({
      label,
      index,
      state:
        index < this.stepIndex() ? 'done' : index === this.stepIndex() ? 'current' : 'upcoming',
    })),
  );

  /** กล่องปิดงานล็อกจนกว่าจะกดเริ่มงาน */
  locked = computed(() => this.status() === 'accepted');
  isDone = computed(() => this.status() === 'completed');
  canClose = computed(() => this.status() === 'inProgress' && this.afterPhotos().length > 0);

  nextLabel = computed(() => (this.status() === 'accepted' ? 'เริ่มงาน' : 'ปิดงาน'));

  hint = computed(() => {
    if (this.status() === 'accepted') return 'ขั้นถัดไป: กด “เริ่มงาน” เมื่อถึงหน้างาน';
    if (this.status() === 'inProgress') return 'ขั้นถัดไป: แนบรูปหลังซ่อมแล้วกด “ปิดงาน”';
    return 'ปิดงานเรียบร้อยแล้ว';
  });

  onPickPhotos(event: Event) {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';
    if (!picked.length) return;

    this.afterPhotos.update((list) => [
      ...list,
      ...picked.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    ]);
  }

  removePhoto(index: number) {
    const target = this.afterPhotos()[index];
    if (target) URL.revokeObjectURL(target.url);
    this.afterPhotos.update((list) => list.filter((_, i) => i !== index));
  }

  openNavigation() {
    const r = this.request();
    if (!r) return;
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${r.latitude},${r.longitude}`,
      '_blank',
      'noopener',
    );
  }

  startJob() {
    const r = this.request();
    if (!r || this.status() !== 'accepted') return;

    this.extraHistory.update((rows) => [
      ...rows,
      {
        historyId: Date.now(),
        requestId: r.id,
        status: 'InProgress',
        changedBy: CURRENT_TECHNICIAN_ID,
        changedAt: new Date().toISOString().slice(0, 19),
        comment: 'ช่างเริ่มงานซ่อมหน้างานแล้ว',
      },
    ]);

    this.closeForm.controls.summary.enable();
  }

  closeJob() {
    const r = this.request();
    if (!r || !this.canClose()) return;

    const now = new Date().toISOString().slice(0, 19);
    const summary = this.closeForm.getRawValue().summary.trim();

    this.request.set({ ...r, status: 'Completed', completedAt: now });
    this.extraHistory.update((rows) => [
      ...rows,
      {
        historyId: Date.now(),
        requestId: r.id,
        status: 'Completed',
        changedBy: CURRENT_TECHNICIAN_ID,
        changedAt: now,
        comment: summary || 'ปิดงานพร้อมแนบรูปหลังซ่อม',
      },
    ]);
  }

  onPrimary() {
    if (this.status() === 'accepted') this.startJob();
    else this.closeJob();
  }
}
