import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MapLocation } from '../types/map-location';
import { ProvinceQueryResponse } from '../types/province';
import { PROVINCE_SERVICE_URL } from '../core/config/api-url.token';

@Injectable({ providedIn: 'root' })
export class ProvincesService {
  private readonly http = inject(HttpClient);
  private readonly API_URL = `${inject(PROVINCE_SERVICE_URL)}/query`;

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
