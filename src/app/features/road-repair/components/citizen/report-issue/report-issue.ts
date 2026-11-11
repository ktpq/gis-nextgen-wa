import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { RequestService, formatRequestCode } from '../../../../../core';
import { TECHNICIAN_ORIGIN } from '../../../mock-data';
import { PickedLocation, RequestMap } from '../../shared/request-map/request-map';

const MAX_PHOTOS = 5;
const MAX_SIZE_MB = 5;
const MAX_DETAIL = 500;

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
  selector: 'app-report-issue',
  imports: [ReactiveFormsModule, RequestMap],
  templateUrl: './report-issue.html',
  styleUrl: './report-issue.scss',
})
export class ReportIssue {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private requestService = inject(RequestService);

  readonly maxPhotos = MAX_PHOTOS;
  readonly maxSizeMb = MAX_SIZE_MB;
  readonly maxDetail = MAX_DETAIL;
  readonly acceptedTypes = ACCEPTED_TYPES;

  photos = signal<PhotoPreview[]>([]);
  photoError = signal('');
  latitude = signal(TECHNICIAN_ORIGIN.latitude);
  longitude = signal(TECHNICIAN_ORIGIN.longitude);
  locating = signal(false);

  isSubmitting = signal(false);
  submitError = signal('');
  submittedCode = signal('');

  reportForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5)]],
    description: ['', [Validators.maxLength(MAX_DETAIL)]],
  });

  /** ค่าในช่องรายละเอียดแบบ signal — control.value เฉย ๆ ไม่ทำให้ computed คำนวณใหม่ */
  private descriptionValue = toSignal(this.reportForm.controls.description.valueChanges, {
    initialValue: '',
  });

  get rf() {
    return this.reportForm.controls;
  }

  detailLeft = computed(() => MAX_DETAIL - this.descriptionValue().length);

  coords = computed(() => `${this.latitude().toFixed(5)}, ${this.longitude().toFixed(5)}`);

  canAddMore = computed(() => this.photos().length < MAX_PHOTOS);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const photo of this.photos()) URL.revokeObjectURL(photo.url);
    });
  }

  /** ผู้ใช้คลิกบนแผนที่เพื่อย้ายหมุด */
  onPickLocation(location: PickedLocation) {
    this.latitude.set(location.latitude);
    this.longitude.set(location.longitude);
  }

  onPickPhotos(event: Event) {
    const input = event.target as HTMLInputElement;
    const picked = Array.from(input.files ?? []);
    input.value = '';
    if (!picked.length) return;

    const room = MAX_PHOTOS - this.photos().length;
    const tooBig = picked.filter((file) => file.size > MAX_SIZE_MB * 1024 * 1024);
    const usable = picked.filter((file) => file.size <= MAX_SIZE_MB * 1024 * 1024).slice(0, room);

    if (tooBig.length) {
      this.photoError.set(`ไฟล์ขนาดเกิน ${MAX_SIZE_MB} MB จะไม่ถูกแนบ`);
    } else if (picked.length > room) {
      this.photoError.set(`แนบได้สูงสุด ${MAX_PHOTOS} รูป`);
    } else {
      this.photoError.set('');
    }

    this.photos.update((list) => [
      ...list,
      ...usable.map((file) => ({ name: file.name, url: URL.createObjectURL(file), file })),
    ]);
  }

  removePhoto(index: number) {
    const target = this.photos()[index];
    if (target) URL.revokeObjectURL(target.url);
    this.photos.update((list) => list.filter((_, i) => i !== index));
    this.photoError.set('');
  }

  useCurrentLocation() {
    if (!navigator.geolocation) return;

    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.latitude.set(position.coords.latitude);
        this.longitude.set(position.coords.longitude);
        this.locating.set(false);
      },
      // ไม่ได้สิทธิ์ก็ใช้พิกัดตั้งต้นต่อไป ไม่ต้องขัดจังหวะผู้ใช้
      () => this.locating.set(false),
      { timeout: 8000 },
    );
  }

  resetForm() {
    this.reportForm.reset();
    for (const photo of this.photos()) URL.revokeObjectURL(photo.url);
    this.photos.set([]);
    this.photoError.set('');
    this.latitude.set(TECHNICIAN_ORIGIN.latitude);
    this.longitude.set(TECHNICIAN_ORIGIN.longitude);
    this.submitError.set('');
    this.submittedCode.set('');
  }

  onSubmit() {
    if (this.reportForm.invalid || this.isSubmitting()) {
      this.reportForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.submitError.set('');

    const { title, description } = this.reportForm.getRawValue();

    this.requestService
      .create({
        title,
        description,
        latitude: this.latitude(),
        longitude: this.longitude(),
        images: this.photos().map((photo) => photo.file),
      })
      .subscribe({
        next: (created) => {
          this.isSubmitting.set(false);

          // API ตอนสร้างไม่ได้คืน code มาให้ จึงประกอบเองด้วยสูตรเดียวกับ SP
          this.submittedCode.set(formatRequestCode(created.id, created.createdAt));

          setTimeout(() => this.router.navigateByUrl('/road-repair/citizen/requests'), 1500);
        },
        error: (err) => {
          this.isSubmitting.set(false);

          // ข้อความจาก backend เป็นภาษาไทยที่เขียนมาให้ผู้ใช้อ่านอยู่แล้ว
          // เช่น "ไฟล์รูปที่ 2 ไม่ใช่รูปภาพที่รองรับ" หรือ "หัวข้อต้องมีอย่างน้อย 5 ตัวอักษร"
          this.submitError.set(err?.error?.message ?? 'ส่งคำร้องไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
        },
      });
  }
}
