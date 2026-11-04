import { Component, computed, effect, inject, signal } from '@angular/core';
import { DailyForecastCardComponent } from '../daily-forecast-card/daily-forecast-card.component';
import { FloodApiService, FloodPoint } from '../../services/flood-api.service';

export interface DailyItem {
  date: string;
  discharge: number;
}

@Component({
  selector: 'app-flood-api-checker',
  imports: [DailyForecastCardComponent],
  templateUrl: './flood-api-checker.component.html',
  styleUrl: './flood-api-checker.component.scss',
})
export class FloodApiCheckerComponent {
  protected readonly floodApi = inject(FloodApiService);

  // 📌 Signal State ตั้งต้น
  readonly selectedPoint = signal<FloodPoint>(this.floodApi.locations[0]);
  readonly isLoading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);
  readonly forecastList = signal<DailyItem[]>([]);

  /**
   * TODO 3 (Step 4): คำนวณปริมาณน้ำสูงสุดในรอบ 7 วันด้วย computed()
   * - ดึงรายการจาก this.forecastList()
   * - ถ้าอาร์เรย์ว่างให้คืนค่า 0
   * - ถ้ามีข้อมูลให้คืนค่า Math.max(...list.map(i => i.discharge))
   */
  readonly maxDischarge = computed(() => {
    // return 0;
    const list = this.forecastList();

    if (list.length === 0) {
      return 0;
    }

    return Math.max(...list.map(item => item.discharge));
  });

  constructor() {
    /**
     * TODO 4 (Step 4): ใช้ effect() ดักจับการเปลี่ยนแปลงของ this.selectedPoint()
     * เมื่อผู้ใช้เลือกจุดตรวจวัดใหม่ ให้เรียก this.fetchData(point.lat, point.lng) อัตโนมัติ
     */
    // effect(() => {
    //   const point = this.selectedPoint();
    //   this.fetchData(point.lat, point.lng);
    // });
    effect(() => {
      const point = this.selectedPoint();
      this.fetchData(point.lat, point.lng);
    });
  }

  selectLocation(loc: FloodPoint): void {
    this.selectedPoint.set(loc);
  }

  /**
   * TODO 5 (Step 4): ดึงข้อมูลจาก this.floodApi.getFloodForecast(lat, lng)
   * - ก่อนเรียก API: ตั้งค่า isLoading.set(true), hasError.set(false), forecastList.set([])
   * - เมื่อสำเร็จ (next): แปลง res.daily.time และ res.daily.river_discharge เป็น DailyItem[]
   *   แล้วบันทึกลง this.forecastList.set(items) พร้อมปิด isLoading.set(false)
   * - เมื่อเกิดข้อผิดพลาด (error): ตั้งค่า hasError.set(true) และปิด isLoading.set(false)
   */
  private fetchData(lat: number, lng: number): void {
    // เขียนโค้ดเรียก API ที่นี่
    this.isLoading.set(true);
    this.hasError.set(false);
    this.forecastList.set([]);

    this.floodApi.getFloodForecast(lat, lng).subscribe({
      next: (res) => {
        const items: DailyItem[] = res.daily.time.map((date, index) => ({
          date,
          discharge: res.daily.river_discharge[index]
        }));

        this.forecastList.set(items);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.hasError.set(true);
        this.isLoading.set(false);
      }
    });
  }
}

