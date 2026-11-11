import { environment } from '../../../environments/environment';

export const API_ENDPOINTS = {
  station: {
    base: `${environment.apiUrl}/stations`,
    byId: (id: string | number) => `${environment.apiUrl}/stations/${id}`,
  },
  map: {
    sampleWorldCities: `${environment.gisServiceUrl}/SampleWorldCities/MapServer`,
  },
  parcels: {
    hubs: `${environment.apiUrl}/parcels/hubs`,
    create: `${environment.apiUrl}/parcels`,
  },
} as const;
