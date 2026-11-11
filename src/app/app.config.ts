import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { environment } from '../environments/environment.development';
import { API_BASE_URL, GIS_SERVICE_URL, PROVINCE_SERVICE_URL } from './core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    { provide: API_BASE_URL, useValue: environment.apiUrl },
    { provide: GIS_SERVICE_URL, useValue: environment.gisServiceUrl },
    { provide: PROVINCE_SERVICE_URL, useValue: environment.provinceServiceUrl },
  ],
};
