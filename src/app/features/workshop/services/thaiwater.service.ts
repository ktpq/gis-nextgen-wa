import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, finalize, map, of } from 'rxjs';
import {
  FALLBACK_MOCK_STATIONS,
  ThaiWaterRawResponse,
  WaterStationItem,
  mapThaiWaterResponse,
} from '../models/water-station.model';

@Injectable({
  providedIn: 'root',
})
export class ThaiWaterService {
  private readonly http = inject(HttpClient);

  // Endpoint จริงของคลังข้อมูลน้ำแห่งชาติ (ThaiWater Public API)
  private readonly apiUrl =
    'https://api-v3.thaiwater.net/api/v1/thaiwater30/public/waterlevel_load';

  // 📌 Signal State สำหรับเก็บข้อมูลสถานีและสถานะการโหลด
  readonly stations = signal<WaterStationItem[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isUsingFallback = signal<boolean>(false);
  readonly lastUpdated = signal<string>('-');

  /**
   * TODO 1 (ใน ThaiWaterService):
   * ดึงข้อมูลระดับน้ำจาก ThaiWater API ด้วย this.http.get<ThaiWaterRawResponse>(this.apiUrl)
   * - ตั้งค่า isLoading.set(true) ก่อนโหลด และปิดเป็น false ใน finalize()
   * - ใช้ map((res) => mapThaiWaterResponse(res)) เพื่อแปลง JSON ดิบให้เป็น WaterStationItem[]
   * - ใช้ catchError(...) กรณีเรียก API ไม่สำเร็จ ให้ตั้งค่า isUsingFallback.set(true)
   *   และคืนค่า of(FALLBACK_MOCK_STATIONS) แทน
   * - อัปเดตข้อมูลลง this.stations.set(data) และอัปเดตเวลา this.lastUpdated.set(...)
   */
  loadWaterStations(): void {
    // ใส่โค้ดดึงข้อมูล API ที่นี่ (ตัวอย่างเริ่มต้นใส่ข้อมูลจำลองไว้ให้ก่อน)
    this.stations.set(FALLBACK_MOCK_STATIONS);
    this.isUsingFallback.set(true);
    this.lastUpdated.set(new Date().toLocaleTimeString('th-TH'));
  }
}
