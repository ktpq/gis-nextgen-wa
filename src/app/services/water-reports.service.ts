import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../core/config/api-url.token';
import {
  CreateWaterReportRequest,
  CreateWaterReportResponse,
  WaterReport,
  UpdateWaterReportRequest,
  WaterReportSearchParams,
} from '../types/water-report';

@Injectable({ providedIn: 'root' })
export class WaterReportsService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = `${inject(API_BASE_URL)}/water-reports`;

  getWaterReports(): Observable<WaterReport[]> {
    return this.http.get<WaterReport[]>(this.API_URL);
  }

  searchWaterReports(filters: WaterReportSearchParams): Observable<WaterReport[]> {
    const params: Record<string, string | number> = {};
    if (filters.keyword?.trim()) params['keyword'] = filters.keyword.trim();
    if (filters.provinceId) params['provinceId'] = filters.provinceId;
    if (filters.categoryId) params['categoryId'] = filters.categoryId;
    if (filters.status) params['status'] = filters.status;
    return this.http.get<WaterReport[]>(`${this.API_URL}/search`, { params });
  }

  createWaterReport(data: CreateWaterReportRequest): Observable<CreateWaterReportResponse> {
    return this.http.post<CreateWaterReportResponse>(this.API_URL, data);
  }

  updateWaterReport(id: number, data: UpdateWaterReportRequest): Observable<void> {
    return this.http.put<void>(`${this.API_URL}/${id}`, data);
  }

  deleteWaterReport(id: number): Observable<void> {
    return this.http.delete<void>(`${this.API_URL}/${id}`);
  }
}
