import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { API_BASE_URL, GIS_SERVICE_URL, AuthService, apiInterceptor } from './core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([apiInterceptor])),
    { provide: API_BASE_URL, useValue: environment.apiUrl },
    { provide: GIS_SERVICE_URL, useValue: environment.gisServiceUrl },

    // ถามว่า "ใครล็อกอินอยู่" ก่อนแอปจะเริ่มทำงาน
    //
    // จำเป็นเพราะ token อยู่ใน httpOnly cookie ซึ่ง JavaScript อ่านไม่ได้
    // พอผู้ใช้กด F5 ข้อมูลผู้ใช้ในหน่วยความจำหายหมด แต่ cookie ยังอยู่
    // ถ้าไม่ถามใหม่ตรงนี้ guard จะเห็นว่าไม่มีใครล็อกอิน แล้วเตะคนที่ยังล็อกอินอยู่ออกทุกครั้งที่รีเฟรช
    //
    // loadSession() กลืน error ไว้เองแล้ว (ไม่มี cookie = ไม่ได้ล็อกอิน ซึ่งเป็นเรื่องปกติ)
    // จึงไม่มีทางที่ขั้นนี้จะทำให้แอปบูตไม่ขึ้น
    provideAppInitializer(() => firstValueFrom(inject(AuthService).loadSession())),
  ],
};
