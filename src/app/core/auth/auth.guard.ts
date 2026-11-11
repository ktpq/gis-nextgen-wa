import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';
import { HOME_BY_ROLE, LOGIN_URL, UserRole } from './auth.models';

/**
 * ต้องล็อกอินก่อนถึงจะเข้าได้
 *
 * ใช้ได้เพราะ AuthService ถูกเติมค่าตั้งแต่ตอนแอปบูต (ดู provideAppInitializer ใน app.config.ts)
 * ถ้าไม่มีขั้นนั้น guard จะเห็น currentUser เป็น null ทุกครั้งที่กด F5
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isLoggedIn() ? true : router.createUrlTree([LOGIN_URL]);
};

/**
 * ต้องเป็นบทบาทที่กำหนด
 *
 * ถ้าบทบาทไม่ตรง จะ "ส่งกลับหน้าแรกของบทบาทตัวเอง" ไม่ใช่เตะออกไปหน้า login
 * เพราะช่างที่เผลอพิมพ์ URL ของแอดมินยังล็อกอินอยู่ดี ๆ การเตะออกจากระบบ
 * จะทำให้เขาต้องล็อกอินใหม่โดยไม่มีเหตุผล
 *
 * ใส่ที่ route ระดับ layout ของแต่ละบทบาททีเดียว ลูกข้างในได้ผลตามหมด
 */
export const roleGuard = (...allowed: UserRole[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const user = auth.currentUser();

    if (!user) {
      return router.createUrlTree([LOGIN_URL]);
    }

    return allowed.includes(user.role) ? true : router.createUrlTree([HOME_BY_ROLE[user.role]]);
  };
};
