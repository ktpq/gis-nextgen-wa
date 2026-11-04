import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';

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

@Injectable({
  providedIn: 'root',
})
export class FloodApiService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = 'https://flood-api.open-meteo.com/v1/flood';

  readonly locations: FloodPoint[] = [
    {
      id: 'AYU',
      name: 'จ.พระนครศรีอยุธยา (บางบาล)',
      river: 'แม่น้ำเจ้าพระยา',
      lat: 14.353,
      lng: 100.568,
      warningThreshold: 1200,
    },
    {
      id: 'CNX',
      name: 'จ.เชียงใหม่ (สะพานนวรัฐ)',
      river: 'แม่น้ำปิง',
      lat: 18.788,
      lng: 99.004,
      warningThreshold: 400,
    },
    {
      id: 'UBN',
      name: 'จ.อุบลราชธานี (สถานี M.7)',
      river: 'แม่น้ำมูล',
      lat: 15.228,
      lng: 104.856,
      warningThreshold: 2000,
    },
    {
      id: 'BKK',
      name: 'กรุงเทพฯ (ปากคลองตลาด)',
      river: 'แม่น้ำเจ้าพระยา',
      lat: 13.742,
      lng: 100.491,
      warningThreshold: 1500,
    },
  ];

  /**
   * TODO 1 (Step 2): เขียนฟังก์ชันยิง GET Request ไปยัง Open-Meteo Flood API
   * URL รูปแบบ:
   * `${this.API_URL}?latitude=${lat}&longitude=${lng}&daily=river_discharge&forecast_days=7`
   * แล้ว return this.http.get<OpenMeteoFloodResponse>(url);
   */
  getFloodForecast(lat: number, lng: number): Observable<OpenMeteoFloodResponse> {
    // แก้ไขโค้ดด้านล่างให้เรียก this.http.get<OpenMeteoFloodResponse>(url)
    // return of({
    //   latitude: lat,
    //   longitude: lng,
    //   daily: { time: [], river_discharge: [] },
    // });
    const url = `${this.API_URL}?latitude=${lat}&longitude=${lng}&daily=river_discharge&forecast_days=7`;
    return this.http.get<OpenMeteoFloodResponse>(url);
  }
}

