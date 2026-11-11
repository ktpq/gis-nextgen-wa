import { environment } from '../../../environments/environment.development';

export const API_ENDPOINTS = {
  station: {
    base: `${environment.apiUrl}/stations`,
    byId: (id: string | number) => `${environment.apiUrl}/stations/${id}`,
  },
  map: {
    sampleWorldCities: `${environment.gisServiceUrl}/SampleWorldCities/MapServer`,
  },
} as const;

