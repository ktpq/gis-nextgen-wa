import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

/**
 * 💡 ตัวอย่าง Custom Validator แบบเข้าใจง่าย:
 * ตรวจสอบว่าชื่อสถานีต้องขึ้นต้นด้วยคำว่า "สถานี" เสมอ
 * - ถ้าผ่านเกณฑ์: ให้ return null
 * - ถ้าไม่ผ่านเกณฑ์: ให้ return Object บอกชื่อ Error เช่น { mustStartWithStation: true }
 */
export function mustStartWithStationValidator(control: AbstractControl): ValidationErrors | null {
  const value = (control.value as string) ?? '';

  if (value.trim().length > 0 && !value.trim().startsWith('สถานี')) {
    return { mustStartWithStation: true };
  }

  return null;
}

export interface GisStation {
  id: number;
  stationName: string;
  river: string;
  lat: number;
  lng: number;
  criticalLevel: number;
}

@Component({
  selector: 'app-gis-station-form-demo',
  imports: [ReactiveFormsModule],
  templateUrl: './gis-station-form-demo.component.html',
  styleUrl: './gis-station-form-demo.component.scss',
})
export class GisStationFormDemoComponent {
  private readonly fb = inject(NonNullableFormBuilder);

  // =========================================================================
  // 📌 State หลัก: Signal เก็บรายการสถานีตรวจวัดน้ำเริ่มต้น
  // =========================================================================
  readonly stations = signal<GisStation[]>([
    {
      id: 1,
      stationName: 'สถานีบางไทร (C.29A)',
      river: 'แม่น้ำเจ้าพระยา',
      lat: 14.2051,
      lng: 100.5067,
      criticalLevel: 4.1,
    },
    {
      id: 2,
      stationName: 'สถานีสะพานนวรัฐ (P.1)',
      river: 'แม่น้ำปิง',
      lat: 18.7883,
      lng: 99.0044,
      criticalLevel: 3.7,
    },
    {
      id: 3,
      stationName: 'สถานีปากคลองตลาด',
      river: 'แม่น้ำเจ้าพระยา',
      lat: 13.742,
      lng: 100.491,
      criticalLevel: 2.5,
    },
    {
      id: 4,
      stationName: 'สถานีเสรีประชาธิปไตย (M.7)',
      river: 'แม่น้ำมูล',
      lat: 15.2244,
      lng: 104.8588,
      criticalLevel: 7.0,
    },
  ]);

  // =========================================================================
  // 📌 ส่วนที่ 1: ฟอร์มเพิ่มสถานีตรวจวัดน้ำ (FormGroup + Built-in & Custom Validators)
  // =========================================================================
  readonly stationForm = this.fb.group({
    stationName: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        // mustStartWithStationValidator
      ],
    ],
    river: ['แม่น้ำเจ้าพระยา', [Validators.required]],
    lat: [13.7563, [Validators.required, Validators.min(-90), Validators.max(90)]],
    lng: [100.5018, [Validators.required, Validators.min(-180), Validators.max(180)]],
    criticalLevel: [3.0, [Validators.required, Validators.min(0.5)]],
  });

  // =========================================================================
  // 📌 ส่วนที่ 2: ฟอร์มค้นหาและกรองแบบ Real-time (toSignal + computed)
  // =========================================================================
  readonly filterForm = this.fb.group({
    keyword: [''],
    maxCriticalLevel: [5.0],
  });

  // แปลง Observable (valueChanges) ให้กลายเป็น Signal ด้วย toSignal()
  readonly filterValues = toSignal(this.filterForm.valueChanges, {
    initialValue: this.filterForm.getRawValue(),
  });

  // คำนวณรายการสถานีที่ผ่านตัวกรองแบบ Real-time ทันทีที่พิมพ์หรือเลื่อน Slider
  readonly filteredStations = computed(() => {
    const { keyword = '', maxCriticalLevel = 5.0 } = this.filterValues();
    const search = keyword.trim().toLowerCase();
    const maxLevel = Number(maxCriticalLevel);

    return this.stations().filter((st) => {
      const matchKeyword =
        !search ||
        st.stationName.toLowerCase().includes(search) ||
        st.river.toLowerCase().includes(search);
      const matchLevel = st.criticalLevel <= maxLevel;

      return matchKeyword && matchLevel;
    });
  });

  // แปลงค่า filterValues() เป็น JSON String สำหรับแสดงในกล่อง Debug (โดยไม่ต้องพึ่ง JsonPipe/CommonModule)
  readonly filterDebugJson = computed(() => JSON.stringify(this.filterValues()));

  // บันทึกสถานีใหม่เข้าสู่ Signal แล้วรีเซ็ตฟอร์มกลับเป็นค่าเริ่มต้น
  onAddStation(): void {
    if (this.stationForm.invalid) {
      this.stationForm.markAllAsTouched();
      return;
    }

    const raw = this.stationForm.getRawValue();
    const newStation: GisStation = {
      id: Date.now(),
      stationName: raw.stationName.trim(),
      river: raw.river.trim(),
      lat: Number(raw.lat),
      lng: Number(raw.lng),
      criticalLevel: Number(raw.criticalLevel),
    };

    this.stations.update((prev) => [newStation, ...prev]);
    this.stationForm.reset();
  }

  resetStationForm(): void {
    this.stationForm.reset();
  }
}
