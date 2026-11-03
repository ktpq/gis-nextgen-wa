import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import {
  MapLocationPayload,
  StationWaterCardComponent,
} from '../station-water-card/station-water-card.component';
import { ThaiWaterService } from '../../services/thaiwater.service';

export type SituationFilter = 'ALL' | 1 | 2 | 3 | 4 | 5;

@Component({
  selector: 'app-thaiwater-monitor',
  imports: [StationWaterCardComponent],
  templateUrl: './thaiwater-monitor.component.html',
  styleUrl: './thaiwater-monitor.component.scss',
})
export class ThaiWaterMonitorComponent implements OnInit {
  private readonly thaiWaterService = inject(ThaiWaterService);
  private readonly destroyRef = inject(DestroyRef);

  // 📌 ผูก Signal จาก ThaiWaterService
  readonly stations = this.thaiWaterService.stations;
  readonly isLoading = this.thaiWaterService.isLoading;
  readonly isUsingFallback = this.thaiWaterService.isUsingFallback;
  readonly lastUpdated = this.thaiWaterService.lastUpdated;

  // 📌 Signal State สำหรับค้นหาและกรองระดับสถานการณ์น้ำ
  readonly searchText = signal<string>('');
  readonly selectedSituation = signal<SituationFilter>('ALL');
  readonly selectedMapLocation = signal<MapLocationPayload | null>(null);

  /**
   * TODO 2: สร้าง computed() ชื่อ filteredStations
   * - กรองรายการจาก this.stations() ตามคำค้นหา this.searchText() (ค้นหาจากชื่อสถานี name หรือจังหวัด province)
   * - กรองตามระดับสถานการณ์น้ำ this.selectedSituation() ('ALL' หรือ 1..5)
   * - ตัดมาแสดงสูงสุด 50 รายการแรกด้วย .slice(0, 50) เพื่อความลื่นไหลของ UI
   */
  readonly filteredStations = computed(() => {
    return this.stations().slice(0, 50);
  });

  /**
   * TODO 3: สร้าง computed() ชื่อ criticalStationsCount
   * - นับจำนวนสถานีทั่วประเทศที่มี situationLevel === 5 (น้ำล้นตลิ่ง) และ situationLevel === 4 (เฝ้าระวัง)
   */
  readonly criticalStationsCount = computed(() => {
    return {
      overflow: 0, // TODO: นับจำนวนสถานีที่ situationLevel === 5
      warning: 0, // TODO: นับจำนวนสถานีที่ situationLevel === 4
    };
  });

  constructor() {
    /**
     * TODO 4: สร้าง effect() เพื่อพ่น console.log ทุกครั้งที่ผู้ใช้เปลี่ยนตัวกรอง
     * หรือเมื่อโหลดข้อมูลสถานีเสร็จ
     */
    // effect(() => { ... });
  }

  ngOnInit(): void {
    this.reload();

    /**
     * TODO 5: ตั้งเวลา Auto-refresh ดึงข้อมูลซ้ำทุกๆ 60 วินาที (60000 ms) ด้วย setInterval
     * และใช้ this.destroyRef.onDestroy(() => clearInterval(timer)) เคลียร์เมื่อเปลี่ยนหน้า
     */
  }

  reload(): void {
    this.thaiWaterService.loadWaterStations();
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchText.set(value);
  }

  setSituationFilter(level: SituationFilter): void {
    this.selectedSituation.set(level);
  }

  /**
   * TODO 6: รับค่าพิกัดจาก (openMap) ของ StationWaterCardComponent
   * - บันทึกลง this.selectedMapLocation.set(location)
   * - เปิดลิงก์ Google Maps: https://www.google.com/maps?q=lat,lng
   */
  onOpenMap(location: MapLocationPayload): void {
    this.selectedMapLocation.set(location);
    // window.open(`https://www.google.com/maps?q=${location.lat},${location.lng}`, '_blank');
  }
}
