import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { RequestDetail, RequestService } from '../../../../../core';
import { thaiDate, thaiDateTime } from '../../../mock-data';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { RequestMap } from '../../shared/request-map/request-map';
import { StatusChip } from '../../shared/status-chip/status-chip';

const STEPS = ['รับงานแล้ว', 'เริ่มงาน', 'เสร็จสิ้นงาน'];

const MAX_PHOTOS = 5;
const MAX_SIZE_MB = 5;
const MAX_SUMMARY = 500;

/** ชนิดไฟล์ที่ backend ยอมรับ (ตรวจจาก magic bytes ไม่ได้เชื่อนามสกุล) */
const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp';

interface PhotoPreview {
  name: string;
  /** blob URL สำหรับแสดงตัวอย่างบนหน้าจอเท่านั้น */
  url: string;
  /** ไฟล์จริงที่จะถูกอัปโหลด — ขาดตัวนี้ไปรูปจะไม่ถูกส่งไปไหนเลย */
  file: File;
}

@Component({
  selector: 'app-job-detail',
  imports: [ReactiveFormsModule, RouterLink, StatusChip, PriorityBadge, RequestMap],
  templateUrl: './job-detail.html',
  styleUrl: './job-detail.scss',
})
export class JobDetail {
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private requestService = inject(RequestService);

  private readonly requestId = Number(this.route.snapshot.paramMap.get('id'));

  readonly maxPhotos = MAX_PHOTOS;
  readonly maxSizeMb = MAX_SIZE_MB;
  readonly acceptedTypes = ACCEPTED_TYPES;

  request = signal<RequestDetail | null>(null);
  isLoading = signal(true);

  afterPhotos = signal<PhotoPreview[]>([]);
  photoError = signal('');

  saving = signal(false);
  errorMessage = signal('');

  closeForm = this.fb.nonNullable.group({
    summary: ['', [Validators.maxLength(MAX_SUMMARY)]],
  });

  constructor() {
    this.load();

    inject(DestroyRef).onDestroy(() => {
      for (const photo of this.afterPhotos()) URL.revokeObjectURL(photo.url);
    });
  }

  status = computed(() => this.request()?.displayStatus ?? null);

  reportedOn = computed(() => {
    const r = this.request();
    return r ? thaiDate(r.createdAt) : '';
  });

  /**
   * เวลาที่ "ช่างกดรับงาน"
   *
   * ใช้ acceptedAt ตรง ๆ ไม่ใช่การไปค้นแถว InProgress ใบแรกใน history
   * เพราะแถวนั้นคือตอนที่แอดมินอนุมัติ ซึ่งเกิดก่อนที่ช่างจะกดรับ
   * (REQUESTS_ACCEPT_U ตั้งใจไม่เขียน status_history เลย)
   */
  acceptedOn = computed(() => {
    const at = this.request()?.acceptedAt;
    return at ? thaiDateTime(at) : '';
  });

  beforePhotos = computed(() => this.request()?.images.filter((i) => i.stage === 'before') ?? []);
  savedAfterPhotos = computed(() => this.request()?.images.filter((i) => i.stage === 'after') ?? []);

  /** ข้อความสรุปที่บันทึกไว้ตอนปิดงาน */
  summaryNote = computed(
    () => this.request()?.history.find((h) => h.status === 'Completed')?.comment ?? '',
  );

  coords = computed(() => {
    const r = this.request();
    return r ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : '';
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
  canAddMore = computed(() => this.afterPhotos().length < MAX_PHOTOS);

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

    const room = MAX_PHOTOS - this.afterPhotos().length;
    const tooBig = picked.filter((file) => file.size > MAX_SIZE_MB * 1024 * 1024);
    const usable = picked.filter((file) => file.size <= MAX_SIZE_MB * 1024 * 1024).slice(0, room);

    if (tooBig.length) {
      this.photoError.set(`ไฟล์ขนาดเกิน ${MAX_SIZE_MB} MB จะไม่ถูกแนบ`);
    } else if (picked.length > room) {
      this.photoError.set(`แนบได้สูงสุด ${MAX_PHOTOS} รูป`);
    } else {
      this.photoError.set('');
    }

    this.afterPhotos.update((list) => [
      ...list,
      ...usable.map((file) => ({ name: file.name, url: URL.createObjectURL(file), file })),
    ]);
  }

  removePhoto(index: number) {
    const target = this.afterPhotos()[index];
    if (target) URL.revokeObjectURL(target.url);
    this.afterPhotos.update((list) => list.filter((_, i) => i !== index));
    this.photoError.set('');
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

  onPrimary() {
    if (this.status() === 'accepted') this.startJob();
    else this.closeJob();
  }

  private startJob() {
    if (this.saving()) return;

    this.saving.set(true);
    this.errorMessage.set('');

    this.requestService.start(this.requestId).subscribe({
      next: (detail) => this.applyResult(detail),
      error: (err) => this.handleActionError(err, 'เริ่มงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'),
    });
  }

  private closeJob() {
    if (!this.canClose() || this.saving()) return;

    this.saving.set(true);
    this.errorMessage.set('');

    this.requestService
      .complete(this.requestId, {
        summary: this.closeForm.getRawValue().summary.trim() || undefined,
        images: this.afterPhotos().map((photo) => photo.file),
      })
      .subscribe({
        next: (detail) => {
          // รูปถูกบันทึกลง DB แล้ว ตัวอย่างในหน่วยความจำไม่จำเป็นอีกต่อไป
          for (const photo of this.afterPhotos()) URL.revokeObjectURL(photo.url);
          this.afterPhotos.set([]);

          this.applyResult(detail);
        },
        error: (err) => this.handleActionError(err, 'ปิดงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'),
      });
  }

  /** ทุก action ที่สำเร็จ backend คืนงานตัวเต็มที่อัปเดตแล้วมาให้ ไม่ต้องยิง getById ซ้ำ */
  private applyResult(detail: RequestDetail) {
    this.saving.set(false);
    this.request.set(detail);
    this.syncSummaryControl();
  }

  private handleActionError(
    err: { status?: number; error?: { message?: string } },
    fallback: string,
  ) {
    this.saving.set(false);
    this.errorMessage.set(err?.error?.message ?? fallback);

    // 409 = สถานะของงานเปลี่ยนไปแล้วตั้งแต่เราเปิดหน้านี้ค้างไว้
    // (เช่นกดเริ่มงานไปแล้วจากอีกเครื่อง) โหลดใหม่ให้หน้าจอตรงกับความจริง
    if (err?.status === 409) this.load();
  }

  private load() {
    this.isLoading.set(true);

    this.requestService.getById(this.requestId).subscribe({
      next: (detail) => {
        this.request.set(detail);
        this.isLoading.set(false);
        this.syncSummaryControl();
      },

      // API ตอบ 404 ทั้งกรณีไม่มีงานใบนี้ และกรณีไม่ใช่งานของช่างคนนี้
      error: () => {
        this.request.set(null);
        this.isLoading.set(false);
      },
    });
  }

  /** ช่องสรุปการซ่อมยังพิมพ์ไม่ได้จนกว่าจะกดเริ่มงาน */
  private syncSummaryControl() {
    const control = this.closeForm.controls.summary;

    if (this.status() === 'inProgress') control.enable();
    else control.disable();
  }
}
