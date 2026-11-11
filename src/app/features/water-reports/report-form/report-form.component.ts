import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideSave } from '@lucide/angular';
import { WaterReportsService } from '../../../services/water-reports.service';
import { PROVINCES, REPORT_CATEGORIES } from '../../../shared/constants/water-report-reference';
import { ApiValidationProblem } from '../../../types/api-validation-problem';
import { CreateWaterReportRequest } from '../../../types/water-report';

@Component({
  selector: 'app-report-form',
  imports: [ReactiveFormsModule, RouterLink, LucideArrowLeft, LucideSave],
  templateUrl: './report-form.component.html',
})
export class ReportFormComponent {
  private readonly reportsService = inject(WaterReportsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly provinces = PROVINCES;
  readonly categories = REPORT_CATEGORIES;
  readonly isSaving = signal(false);
  readonly isSaved = signal(false);
  readonly submitted = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = new FormGroup({
    provinceId: new FormControl<number | null>(null, [
      Validators.required,
      (control) =>
        PROVINCES.some((province) => province.id === control.value) ? null : { reference: true },
    ]),
    categoryId: new FormControl<number | null>(null, [
      Validators.required,
      (control) =>
        REPORT_CATEGORIES.some((category) => category.id === control.value)
          ? null
          : { reference: true },
    ]),
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
    }),
    description: new FormControl('', { nonNullable: true }),
    latitude: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    waterLevelCentimeters: new FormControl<number | null>(0, [
      Validators.required,
      Validators.min(0),
      Validators.max(99999999.99),
      Validators.pattern(/^\d+(?:\.\d{1,2})?$/),
    ]),
  });

  save(): void {
    if (this.isSaving() || this.isSaved()) return;
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const values = this.form.getRawValue();
    const request: CreateWaterReportRequest = {
      provinceId: Number(values.provinceId),
      categoryId: Number(values.categoryId),
      title: values.title.trim(),
      description: values.description.trim() || null,
      latitude: Number(values.latitude),
      longitude: Number(values.longitude),
      waterLevelCentimeters: Number(values.waterLevelCentimeters),
    };

    this.isSaving.set(true);
    this.error.set(null);
    this.reportsService
      .createWaterReport(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.isSaving.set(false);
          this.isSaved.set(true);
          this.form.markAsPristine();
          void this.router
            .navigate(['/water-reports'], {
              state: { createdReportId: created.reportId },
            })
            .catch(() => {
              this.error.set('บันทึกสำเร็จ แต่ไม่สามารถเปิดหน้ารายการได้ กรุณากดกลับไปรายการ');
            });
        },
        error: (error: HttpErrorResponse) => {
          this.isSaving.set(false);
          this.showSaveError(error);
        },
      });
  }

  fieldError(name: keyof CreateWaterReportRequest): string | null {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) return null;

    if (control.errors['server']) return control.errors['server'];
    if (control.hasError('required')) return 'กรุณาระบุข้อมูลนี้';
    if (control.hasError('reference')) return 'กรุณาเลือกข้อมูลจากรายการ';
    if (control.hasError('maxlength')) return 'ชื่อเรื่องต้องไม่เกิน 100 ตัวอักษร';
    if (control.hasError('min') || control.hasError('max')) {
      if (name === 'latitude') return 'ละติจูดต้องอยู่ระหว่าง -90 ถึง 90';
      if (name === 'longitude') return 'ลองจิจูดต้องอยู่ระหว่าง -180 ถึง 180';
      return 'ระดับน้ำต้องอยู่ระหว่าง 0 ถึง 99,999,999.99 cm';
    }
    if (control.hasError('pattern')) {
      return name === 'title'
        ? 'กรุณากรอกชื่อเรื่องที่ไม่ใช่ช่องว่าง'
        : 'ระดับน้ำใช้ทศนิยมได้ไม่เกิน 2 ตำแหน่ง';
    }
    return 'กรุณาตรวจสอบข้อมูลนี้';
  }

  canDeactivate(): boolean {
    if (this.isSaving()) return false;
    if (this.isSaved() || !this.form.dirty) return true;
    return window.confirm('มีข้อมูลที่ยังไม่บันทึก ต้องการออกจากหน้านี้หรือไม่?');
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.isSaving() || (this.form.dirty && !this.isSaved())) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private showSaveError(error: HttpErrorResponse): void {
    if (error.status === 400 && error.error && typeof error.error === 'object') {
      const problem = error.error as ApiValidationProblem;
      for (const [field, messages] of Object.entries(problem.errors ?? {})) {
        const name = field.split('.').pop() ?? field;
        const controlName = name.charAt(0).toLowerCase() + name.slice(1);
        const control = this.form.get(controlName);
        if (control && Array.isArray(messages)) {
          control.setErrors({ ...control.errors, server: messages.join(' ') });
          control.markAsTouched();
        }
      }
      this.error.set(problem.detail || 'กรุณาตรวจสอบข้อมูลและแก้ไขก่อนบันทึกอีกครั้ง');
      return;
    }

    this.error.set(
      error.status === 0
        ? 'ไม่สามารถยืนยันผลการบันทึกได้ กรุณาตรวจสอบหน้ารายการก่อนลองใหม่'
        : 'ไม่สามารถบันทึกรายงานได้ กรุณาลองอีกครั้ง',
    );
  }
}
