import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';

type WaterLevel = 'NORMAL' | 'MINOR' | 'MODERATE' | 'SEVERE';
type WaterLevelFilter = 'ALL' | WaterLevel;

interface FloodReport {
  id: number;
  province: string;
  latitude: number;
  longitude: number;
  waterLevelCm: number;
  level: WaterLevel;
}

@Component({
  selector: 'app-form-flood-report',
  imports: [ReactiveFormsModule],
  templateUrl: './form-flood-report.component.html',
  styleUrl: './form-flood-report.component.scss',
})
export class FormFloodReportComponent {
  private readonly formBuilder = inject(FormBuilder);
  private nextReportId = 1;

  readonly reportForm: FormGroup = this.formBuilder.group({
    province: new FormControl('กรุงเทพมหานคร', [Validators.required, Validators.maxLength(80)]),
    latitude: new FormControl(13.7563, [
      Validators.required,
      Validators.min(-90),
      Validators.max(90),
    ]),
    longitude: new FormControl(100.5018, [
      Validators.required,
      Validators.min(-180),
      Validators.max(180),
    ]),
    waterLevelCm: new FormControl(4, [Validators.required, Validators.min(0)]),
  });

  readonly filterForm = this.formBuilder.group({
    query: [''],
    level: ['ALL' as WaterLevelFilter],
  });

  readonly levelFilters: { value: WaterLevelFilter; label: string }[] = [
    { value: 'ALL', label: 'ทุกระดับ' },
    { value: 'NORMAL', label: 'ปกติ (Normal)' },
    { value: 'MINOR', label: 'เล็กน้อย (Minor)' },
    { value: 'MODERATE', label: 'ปานกลาง (Moderate)' },
    { value: 'SEVERE', label: 'รุนแรง (Severe)' },
  ];

  readonly filterValues = toSignal(this.filterForm.valueChanges, {
    initialValue: this.filterForm.getRawValue(),
  });

  readonly reports = signal<FloodReport[]>([]);

  readonly filteredReports = computed(() => {
    const currentFilter = this.filterValues();
    const query = (currentFilter.query ?? '').trim().toLocaleLowerCase();
    const level = currentFilter.level ?? 'ALL';

    return this.reports().filter((report) => {
      const matchesProvince = report.province.toLocaleLowerCase().includes(query);
      const matchesLevel = level === 'ALL' || report.level === level;
      return matchesProvince && matchesLevel;
    });
  });

  addReport(): void {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    const formValue = this.reportForm.getRawValue();
    const waterLevelCm = Number(formValue.waterLevelCm);

    const report: FloodReport = {
      id: this.nextReportId,
      province: String(formValue.province).trim(),
      latitude: Number(formValue.latitude),
      longitude: Number(formValue.longitude),
      waterLevelCm,
      level: this.getWaterLevel(waterLevelCm),
    };

    this.nextReportId += 1;
    this.reports.update((reports) => [report, ...reports]);
    this.reportForm.reset({
      province: 'กรุงเทพมหานคร',
      latitude: 13.7563,
      longitude: 100.5018,
      waterLevelCm: 4,
    });
  }

  setLevelFilter(level: WaterLevelFilter): void {
    this.filterForm.controls['level'].setValue(level);
  }

  getLevelLabel(level: WaterLevel): string {
    const labels: Record<WaterLevel, string> = {
      NORMAL: 'ปกติ (Normal)',
      MINOR: 'เล็กน้อย (Minor)',
      MODERATE: 'ปานกลาง (Moderate)',
      SEVERE: 'รุนแรง (Severe)',
    };

    return labels[level];
  }

  getFilterLabel(level: WaterLevelFilter | null | undefined): string {
    if (!level || level === 'ALL') {
      return 'ทุกระดับ';
    }

    return this.getLevelLabel(level);
  }

  private getWaterLevel(waterLevelCm: number): WaterLevel {
    if (waterLevelCm >= 20) {
      return 'SEVERE';
    }

    if (waterLevelCm >= 10) {
      return 'MODERATE';
    }

    if (waterLevelCm >= 5) {
      return 'MINOR';
    }

    return 'NORMAL';
  }
}
