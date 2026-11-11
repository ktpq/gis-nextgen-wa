import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { API_BASE_URL } from '../config/api-url.token';
import { AuthService } from '../auth/auth.service';
import { LOGIN_URL } from '../auth/auth.models';

/** เส้นที่ตอบ 401 ได้ตามปกติ จึงต้องไม่ไปเด้งหน้าหรือล้าง session */
const SKIP_REDIRECT_ON_401 = ['/auth/login', '/auth/me'];

/**
 * งานกลางของทุก request ที่ยิงไป API ของเรา
 *
 *   1. เติม base URL ให้ (service จึงเขียนแค่ '/auth/login')
 *   2. แนบ cookie ไปด้วย
 *   3. เจอ 401 ให้ล้าง session แล้วพากลับหน้า login
 */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  const auth = inject(AuthService);
  const router = inject(Router);

  // แตะเฉพาะ URL ที่เป็น path สัมพัทธ์
  //
  // แอปนี้ยังมีฟีเจอร์อื่นที่ยิงไปเว็บภายนอก (พยากรณ์น้ำท่วมของ open-meteo, แผนที่ ArcGIS)
  // ถ้าเติม base URL ให้ทุก request พวกนั้นจะพังทันที
  // และที่แย่กว่านั้นคือถ้าแนบ cookie ไปด้วย ก็เท่ากับส่ง session ของผู้ใช้ไปให้เว็บภายนอก
  const isOurApi = !/^https?:\/\//i.test(req.url);

  if (!isOurApi) {
    return next(req);
  }

  const apiRequest = req.clone({
    url: `${baseUrl}${req.url}`,

    // ขาดบรรทัดนี้ cookie จะไม่ถูกส่งไปเลย เพราะ frontend (4200) กับ API (5050) คนละ origin
    // และฝั่ง backend ต้องเปิด AllowCredentials() คู่กันด้วย ซึ่งตั้งไว้แล้ว
    withCredentials: true,
  });

  return next(apiRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      const shouldRedirect =
        error.status === 401 && !SKIP_REDIRECT_ON_401.some((path) => req.url.startsWith(path));

      // ยกเว้นสองเส้นข้างบนเพราะ:
      //   /auth/login ตอบ 401 เมื่อกรอกรหัสผิด ซึ่งต้องให้หน้า login แสดง error เอง
      //              ถ้าเด้งตรงนี้จะกลายเป็นรีเฟรชหน้า login ตัวเองวนไปเรื่อย ๆ
      //   /auth/me   ตอบ 401 ตอนยังไม่ได้ล็อกอิน ซึ่งเป็นเรื่องปกติตอนแอปเพิ่งเปิด
      if (shouldRedirect) {
        auth.clearSession();
        void router.navigateByUrl(LOGIN_URL);
      }

      return throwError(() => error);
    }),
  );
};
