import { Component, DestroyRef, computed, inject, signal, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MOCK_REQUESTS, TECHNICIAN_ORIGIN } from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import "@arcgis/map-components/components/arcgis-map";

const MAX_PHOTOS = 5;
const MAX_SIZE_MB = 5;
const MAX_DETAIL = 500;

interface PhotoPreview {
  name: string;
  url: string;
}

@Component({
  selector: 'app-report-issue',
  imports: [ReactiveFormsModule],
  templateUrl: './report-issue.html',
  styleUrl: './report-issue.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ReportIssue {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  readonly maxPhotos = MAX_PHOTOS;
  readonly maxSizeMb = MAX_SIZE_MB;
  readonly maxDetail = MAX_DETAIL;

  photos = signal<PhotoPreview[]>([]);
  photoError = signal('');
  latitude = signal(TECHNICIAN_ORIGIN.latitude);
  longitude = signal(TECHNICIAN_ORIGIN.longitude);
  locating = signal(false);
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

  pins = computed(() => [
    { id: 0, latitude: this.latitude(), longitude: this.longitude(), priority: null },
  ]);

  coords = computed(() => `${this.latitude().toFixed(5)}, ${this.longitude().toFixed(5)}`);

  canAddMore = computed(() => this.photos().length < MAX_PHOTOS);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const photo of this.photos()) URL.revokeObjectURL(photo.url);
    });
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
      ...usable.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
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
    this.submittedCode.set('');
  }

  onSubmit() {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    // mockup: ไม่มี backend จึงสร้างรหัสถัดไปจาก id สูงสุดที่มีอยู่
    const nextId = Math.max(...MOCK_REQUESTS.map((r) => r.id)) + 1;
    const buddhistYear = new Date().getFullYear() + 543;
    this.submittedCode.set(
      `RR-${String(buddhistYear).slice(-2)}-${String(nextId).padStart(4, '0')}`,
    );

    setTimeout(() => this.router.navigateByUrl('/road-repair/citizen/requests'), 1500);
  }
}
