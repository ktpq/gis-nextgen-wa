import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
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
  // ===== Properties: dependency และข้อมูลสถานะ =====
  private readonly formBuilder = inject(FormBuilder);
  readonly reports = signal<FloodReport[]>([]);
  private nextReportId = 1;

  // ===== Properties: ฟอร์มเพิ่มรายงาน =====
  readonly reportForm = this.formBuilder.nonNullable.group({
    province: ['กรุงเทพมหานคร', [Validators.required, Validators.maxLength(80)]],
    latitude: [13.7563, [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: [100.5018, [Validators.required, Validators.min(-180), Validators.max(180)]],
    waterLevelCm: [4, [Validators.required, Validators.min(0)]],
  });
  // ===== Properties: ค้นหาและกรองรายงาน =====
  readonly provSearch = new FormControl('', { nonNullable: true });
  readonly selectedLevel = signal<WaterLevelFilter>('ALL');
  readonly levelFilters: { value: WaterLevelFilter; label: string }[] = [
    { value: 'ALL', label: 'ทุกระดับ' },
    { value: 'NORMAL', label: 'ปกติ (Normal)' },
    { value: 'MINOR', label: 'เล็กน้อย (Minor)' },
    { value: 'MODERATE', label: 'ปานกลาง (Moderate)' },
    { value: 'SEVERE', label: 'รุนแรง (Severe)' },
  ];

  // valueChanges แจ้งการเปลี่ยนคำค้นเป็น Observable; toSignal แปลงให้ computed อ่านค่าและกรองรายการใหม่ได้
  readonly provSearchValue = toSignal(this.provSearch.valueChanges, {
    initialValue: this.provSearch.value,
  });
  readonly filteredReports = computed(() => {
    // ตัดช่องว่างหัวท้ายและทำให้ค้นหาอังกฤษโดยไม่สนตัวพิมพ์เล็ก/ใหญ่
    const query = this.provSearchValue().trim().toLocaleLowerCase();
    const level = this.selectedLevel();

    return this.reports().filter((report) => {
      const matchesProvince = report.province.toLocaleLowerCase().includes(query);
      const matchesLevel = level === 'ALL' || report.level === level;
      return matchesProvince && matchesLevel;
    });
  });

  // ===== Methods: จัดการรายงานและตัวกรอง =====
  // ตรวจฟอร์ม สร้างรายงาน เพิ่มลงรายการ และคืนฟอร์มเป็นค่าเริ่มต้น
  addReport(): void {
    // ถ้าข้อมูลไม่ผ่าน validation ให้แสดงข้อผิดพลาดทุกช่องแล้วหยุด
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    // อ่านค่าฟอร์มและสร้าง object รายงานที่พร้อมแสดงผล
    const formValue = this.reportForm.getRawValue();
    const waterLevelCm = formValue.waterLevelCm;

    const report: FloodReport = {
      id: this.nextReportId,
      province: formValue.province.trim(),
      latitude: formValue.latitude,
      longitude: formValue.longitude,
      waterLevelCm,
      level: this.classifyWaterLevel(waterLevelCm),
    };

    // เพิ่มรายการใหม่ไว้ด้านบนของรายการเดิม
    this.nextReportId += 1;
    this.reports.update((reports) => [report, ...reports]);
    // ล้างค่ากลับเป็นค่าเริ่มต้นเพื่อให้กรอกรายงานถัดไปได้
    this.reportForm.reset({
      province: 'กรุงเทพมหานคร',
      latitude: 13.7563,
      longitude: 100.5018,
      waterLevelCm: 4,
    });
  }

  // เปลี่ยนระดับน้ำที่เลือกกรอง
  setLevelFilter(level: WaterLevelFilter): void {
    this.selectedLevel.set(level);
  }

  // ===== Methods: ข้อความและการแปลงระดับน้ำ =====
  // คืนชื่อที่อ่านง่ายสำหรับระดับน้ำ
  getLevelLabel(level: WaterLevel): string {
    const labels: Record<WaterLevel, string> = {
      NORMAL: 'ปกติ (Normal)',
      MINOR: 'เล็กน้อย (Minor)',
      MODERATE: 'ปานกลาง (Moderate)',
      SEVERE: 'รุนแรง (Severe)',
    };

    return labels[level];
  }

  // คืนข้อความสำหรับตัวกรอง รวมกรณีเลือกทุกระดับ
  getFilterLabel(level: WaterLevelFilter | null | undefined): string {
    if (!level || level === 'ALL') {
      return 'ทุกระดับ';
    }

    return this.getLevelLabel(level);
  }

  // แปลงค่าระดับน้ำเป็นเซนติเมตรให้เป็นระดับความรุนแรง
  private classifyWaterLevel(waterLevelCm: number): WaterLevel {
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
