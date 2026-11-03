# 🌊 Angular 21 Workshop Specification: ระบบตรวจสอบปริมาณน้ำท่าและฝนรายจังหวัด (Real-Time Flood API Checker)

เอกสารนี้ใช้เป็นคู่มือใบงานสำหรับนักศึกษาฝึกงาน (ใช้เวลาทำ 45-60 นาที) โดยใช้ **Open-Meteo Flood API** ซึ่งเป็น Public API ที่เปิดให้เรียกใช้งานได้ฟรี 100% ไม่ต้องใช้ API Key และตอบสนองรวดเร็ว เหมาะสำหรับการทำ Workshop ในคลาส

---

## 📌 ส่วนที่ 1: ข้อมูล API และเป้าหมายของ Workshop

* **เป้าหมาย:** สร้างเว็บแอปพลิเคชันดึงข้อมูลปริมาณน้ำไหลผ่านแม่น้ำ (`river_discharge`) ล่วงหน้า 7 วัน ตามพิกัดจุดเสี่ยงน้ำท่วมในประเทศไทย พร้อมแสดงสถานะความเสี่ยงและจัดการสถานะการโหลดและ Error ด้วย Signals
* **Open API Endpoint (GET):**
  `https://flood-api.open-meteo.com/v1/flood?latitude=14.35&longitude=100.56&daily=river_discharge&forecast_days=7`
* **การยืนยันตัวตน (Auth):** ไม่ต้องใช้ API Key (Public Anonymous JSON)

---

## 🎯 ส่วนที่ 2: Step-by-Step Guide ให้น้องๆ ทำตามทีละขั้นตอน

### Step 1: ตั้งค่า `provideHttpClient()` ใน `app.config.ts`
เปิดใช้งาน `HttpClient` ในระดับ Global ของแอปพลิเคชัน:
```typescript
import { ApplicationConfig } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient()
  ]
};
```

### Step 2: สร้าง `FloodApiService` สำหรับดึงข้อมูลจาก Open-Meteo API
สร้าง Service สำหรับเก็บรายการจุดตรวจวัดพิกัดในไทย และฟังก์ชันยิง GET Request:
```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface FloodPoint {
  id: string;
  name: string;
  river: string;
  lat: number;
  lng: number;
  warningThreshold: number; // เกณฑ์เฝ้าระวัง (m³/s)
}

export interface OpenMeteoFloodResponse {
  latitude: number;
  longitude: number;
  daily: {
    time: string[];
    river_discharge: number[];
  };
}

@Injectable({ providedIn: 'root' })
export class FloodApiService {
  private http = inject(HttpClient);
  private readonly API_URL = 'https://flood-api.open-meteo.com/v1/flood';

  readonly locations: FloodPoint[] = [
    { id: 'AYU', name: 'จ.พระนครศรีอยุธยา (บางบาล)', river: 'แม่น้ำเจ้าพระยา', lat: 14.353, lng: 100.568, warningThreshold: 1200 },
    { id: 'CNX', name: 'จ.เชียงใหม่ (สะพานนวรัฐ)', river: 'แม่น้ำปิง', lat: 18.788, lng: 99.004, warningThreshold: 400 },
    { id: 'UBN', name: 'จ.อุบลราชธานี (สถานี M.7)', river: 'แม่น้ำมูล', lat: 15.228, lng: 104.856, warningThreshold: 2000 },
    { id: 'BKK', name: 'กรุงเทพฯ (ปากคลองตลาด)', river: 'แม่น้ำเจ้าพระยา', lat: 13.742, lng: 100.491, warningThreshold: 1500 }
  ];

  getFloodForecast(lat: number, lng: number): Observable<OpenMeteoFloodResponse> {
    const url = `${this.API_URL}?latitude=${lat}&longitude=${lng}&daily=river_discharge&forecast_days=7`;
    return this.http.get<OpenMeteoFloodResponse>(url);
  }
}
```

### Step 3: สร้าง Component ลูก `DailyForecastCardComponent`
รับข้อมูลรายวันผ่าน `input()` และคำนวณสถานะความเสี่ยงด้วย `computed()`:
```typescript
import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-daily-forecast-card',
  template: `
    <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center;"
         [style.background]="isWarning() ? '#fef2f2' : '#ffffff'">
      <div>
        <strong>วันที่: {{ date() }}</strong>
        <p style="margin: 4px 0 0; color: #475569;">
          ปริมาณน้ำไหลผ่าน: <strong>{{ discharge() }}</strong> ลบ.ม./วินาที
        </p>
      </div>

      @if (isWarning()) {
        <span style="background: #dc2626; color: white; padding: 4px 10px; border-radius: 99px; font-size: 14px;">
          เฝ้าระวังน้ำสูง!
        </span>
      } @else {
        <span style="background: #16a34a; color: white; padding: 4px 10px; border-radius: 99px; font-size: 14px;">
          ปกติ
        </span>
      }
    </div>
  `
})
export class DailyForecastCardComponent {
  date = input.required<string>();
  discharge = input.required<number>();
  threshold = input.required<number>();

  isWarning = computed(() => this.discharge() >= this.threshold());
}
```

### Step 4: สร้าง `AppComponent` หลัก (จัดการ State, Effect และ Error Handling)
ผูกพิกัดที่เลือกเข้ากับ `effect()` เพื่อยิง API อัตโนมัติ และจัดการแสดงข้อความแจ้งเตือนเมื่อเกิด Error หรือไม่พบข้อมูล:
```typescript
import { Component, inject, signal, computed, effect } from '@angular/core';
import { FloodApiService, FloodPoint } from './flood-api.service';
import { DailyForecastCardComponent } from './daily-forecast-card.component';

interface DailyItem {
  date: string;
  discharge: number;
}

@Component({
  selector: 'app-root',
  imports: [DailyForecastCardComponent],
  template: `
    <div style="max-width: 680px; margin: 24px auto; font-family: sans-serif;">
      <h2>ระบบพยากรณ์ปริมาณน้ำท่าล่วงหน้า 7 วัน (Open-Meteo API)</h2>

      <!-- ปุ่มเลือกสถานีตรวจวัด -->
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;">
        @for (loc of floodApi.locations; track loc.id) {
          <button
            (click)="selectLocation(loc)"
            [style.background]="selectedPoint().id === loc.id ? '#40875f' : '#e2e8f0'"
            [style.color]="selectedPoint().id === loc.id ? 'white' : '#1e293b'"
            style="border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer;">
            {{ loc.name }}
          </button>
        }
      </div>

      <!-- ข้อมูลสรุปของจุดที่เลือก -->
      <div style="background: #f0f9f4; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
        <p style="margin: 0;">
          <strong>พื้นที่:</strong> {{ selectedPoint().name }} ({{ selectedPoint().river }}) |
          <strong>พิกัด:</strong> {{ selectedPoint().lat }}, {{ selectedPoint().lng }}
        </p>
        <p style="margin: 6px 0 0;">
          <strong>ปริมาณน้ำสูงสุดในรอบ 7 วัน:</strong> {{ maxDischarge() }} ลบ.ม./วินาที
          (เกณฑ์เฝ้าระวัง: {{ selectedPoint().warningThreshold }} ลบ.ม./วินาที)
        </p>
      </div>

      <!-- แสดงสถานะการโหลด, ข้อผิดพลาด หรือรายการข้อมูล -->
      @if (isLoading()) {
        <p style="text-align: center; padding: 20px;">กำลังดึงข้อมูลจาก Open-Meteo Flood API...</p>
      } @placeholder {
        <!-- Fallback เมื่อเกิด Error หรือไม่มีข้อมูล -->
      }

      @if (hasError()) {
        <div style="background: #fef2f2; color: #dc2626; padding: 16px; border-radius: 8px; text-align: center;">
          ไม่พบข้อมูลพยากรณ์จาก API หรือเกิดข้อผิดพลาดในการดึงข้อมูล
        </div>
      } @else if (!isLoading()) {
        @for (item of forecastList(); track item.date) {
          <app-daily-forecast-card
            [date]="item.date"
            [discharge]="item.discharge"
            [threshold]="selectedPoint().warningThreshold" />
        } @empty {
          <p style="text-align: center; color: #64748b;">ไม่พบข้อมูลพยากรณ์จาก API</p>
        }
      }
    </div>
  `
})
export class AppComponent {
  protected floodApi = inject(FloodApiService);

  selectedPoint = signal<FloodPoint>(this.floodApi.locations[0]);
  isLoading = signal<boolean>(false);
  hasError = signal<boolean>(false);
  forecastList = signal<DailyItem[]>([]);

  maxDischarge = computed(() => {
    const list = this.forecastList();
    if (!list.length) return 0;
    return Math.max(...list.map(i => i.discharge));
  });

  constructor() {
    effect(() => {
      const point = this.selectedPoint();
      this.fetchData(point.lat, point.lng);
    });
  }

  selectLocation(loc: FloodPoint) {
    this.selectedPoint.set(loc);
  }

  private fetchData(lat: number, lng: number) {
    this.isLoading.set(true);
    this.hasError.set(false);
    this.forecastList.set([]);

    this.floodApi.getFloodForecast(lat, lng).subscribe({
      next: (res) => {
        if (!res?.daily?.time || !res?.daily?.river_discharge) {
          this.hasError.set(true);
          this.isLoading.set(false);
          return;
        }
        const items: DailyItem[] = res.daily.time.map((date, idx) => ({
          date,
          discharge: res.daily.river_discharge[idx] ?? 0
        }));
        this.forecastList.set(items);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('API Error:', err);
        this.hasError.set(true);
        this.isLoading.set(false);
      }
    });
  }
}
```