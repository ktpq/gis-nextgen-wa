import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints';
import {
  CreateParcelRequest,
  ParcelDeliveryResponse,
  ParcelHub,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class ParcelService {
  private readonly http = inject(HttpClient);

  // ดึงรายชื่อศูนย์กระจายพัสดุจากฐานข้อมูลผ่าน API
  getAllHubs(): Observable<ParcelHub[]> {
    return this.http.get<ParcelHub[]>(API_ENDPOINTS.parcels.hubs);
  }

  // สร้างใบส่งของและคำนวณศูนย์ที่ใกล้ที่สุด
  createParcelDelivery(payload: CreateParcelRequest): Observable<ParcelDeliveryResponse> {
    return this.http.post<ParcelDeliveryResponse>(API_ENDPOINTS.parcels.create, payload);
  }
}

