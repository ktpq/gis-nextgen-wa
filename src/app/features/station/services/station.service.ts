import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, finalize, of } from 'rxjs';
import { API_BASE_URL, API_ENDPOINTS } from '../../../core';

export interface StationDto {
  id: number;
  name: string;
  lat: number;
  lng: number;
}

@Injectable({
  providedIn: 'root',
})
export class StationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  // Signal State ใน Feature Service
  readonly stations = signal<StationDto[]>([]);
  readonly loading = signal<boolean>(false);

  /** โหลดข้อมูลสถานีและอัปเดตลง Signal State */
  loadStations(): void {
    this.loading.set(true);

    this.getStations()
      .pipe(
        // กรณีที่ยังไม่มี Backend API จริงรันอยู่ ให้จำลองข้อมูลกลับมาแทนเพื่อให้ทดสอบหน้าเว็บได้
        catchError(() =>
          of<StationDto[]>([
            { id: 1, name: 'สถานีกลางกรุงเทพอภิวัฒน์', lat: 13.8041, lng: 100.5411 },
            { id: 2, name: 'สถานีหัวลำโพง', lat: 13.7392, lng: 100.5168 },
            { id: 3, name: 'สถานีเชียงใหม่', lat: 18.7834, lng: 99.0169 },
          ])
        ),
        finalize(() => this.loading.set(false))
      )
      .subscribe((data) => {
        this.stations.set(data);
      });
  }

  /** ตัวอย่างที่ 1: เรียกผ่าน API_ENDPOINTS */
  getStations() {
    return this.http.get<StationDto[]>(API_ENDPOINTS.station.base);
  }

  /** ตัวอย่างที่ 2: เรียกผ่าน InjectionToken (API_BASE_URL) */
  getStationById(id: number) {
    return this.http.get<StationDto>(`${this.baseUrl}/stations/${id}`);
  }
}
