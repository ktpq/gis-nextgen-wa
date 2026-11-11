import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { MapLocation } from '../types/map-location';
import { ProvinceQueryResponse, ProvinceReference } from '../types/province';
import { API_BASE_URL, PROVINCE_SERVICE_URL } from '../core/config/api-url.token';

@Injectable({ providedIn: 'root' })
export class ProvincesService {
  private readonly http = inject(HttpClient);
  private readonly API_BASE = inject(API_BASE_URL);
  private readonly API_URL = `${inject(PROVINCE_SERVICE_URL)}/query`;
  private readonly provinces$ = this.http
    .get<ProvinceReference[]>(`${this.API_BASE}/provinces`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  getProvinces(): Observable<ProvinceReference[]> {
    return this.provinces$;
  }

  getProvinceAt(location: MapLocation): Observable<ProvinceQueryResponse> {
    return this.http.get<ProvinceQueryResponse>(this.API_URL, {
      params: {
        f: 'json',
        geometry: `${location.longitude},${location.latitude}`,
        geometryType: 'esriGeometryPoint',
        inSR: '4326',
        spatialRel: 'esriSpatialRelIntersects',
        outFields: 'P_code,P_Name_T',
        returnGeometry: 'false',
      },
    });
  }
}
