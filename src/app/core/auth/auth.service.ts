import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';

import { CurrentUser, LoginRequest, RegisterRequest } from './auth.models';

/**
 * จำว่าใครล็อกอินอยู่ และคุยกับ /api/auth/*
 *
 * ทำไมไม่เก็บลง localStorage:
 *   token อยู่ใน httpOnly cookie ซึ่งเบราว์เซอร์เก็บและส่งให้เองอยู่แล้ว
 *   ที่นี่เก็บแค่ "ข้อมูลผู้ใช้สำหรับแสดงผล" ไว้ในหน่วยความจำ
 *   ถ้าเขียนลง localStorage ก็เท่ากับเปิดให้สคริปต์อ่านได้
 *   ซึ่งย้อนแย้งกับเหตุผลที่เลือกใช้ httpOnly cookie ตั้งแต่แรก
 *
 * URL ที่เขียนในไฟล์นี้เป็น path สัมพัทธ์ล้วน ๆ
 * ตัว base URL ถูกเติมให้โดย apiInterceptor
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _currentUser = signal<CurrentUser | null>(null);

  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this._currentUser() !== null);

  /**
   * ถาม server ว่า "ฉันคือใคร" จาก cookie ที่ติดมากับ request
   *
   * จำเป็นเพราะ JavaScript อ่าน httpOnly cookie ไม่ได้ พอผู้ใช้กด F5
   * signal จะว่างเปล่าทั้งที่ cookie ยังอยู่ ถ้าไม่ถามใหม่ guard จะเตะคนที่ยังล็อกอินอยู่ออก
   *
   * ยิงไม่ผ่าน (ไม่มี cookie / หมดอายุ / เน็ตล่ม) ให้ถือว่าไม่ได้ล็อกอิน แล้วไปต่อ
   * ห้าม throw เพราะเมธอดนี้ถูกเรียกตอนแอปบูต ถ้า error หลุดออกไปแอปจะไม่ขึ้นเลย
   */
  loadSession(): Observable<CurrentUser | null> {
    return this.http.get<CurrentUser>('/auth/me').pipe(
      tap((user) => this._currentUser.set(user)),
      map((user): CurrentUser | null => user),
      catchError(() => {
        this._currentUser.set(null);
        return of(null);
      }),
    );
  }

  /** response ของ login มีข้อมูลผู้ใช้ครบอยู่แล้ว ไม่ต้องยิง /me ซ้ำ */
  login(body: LoginRequest): Observable<CurrentUser> {
    return this.http
      .post<CurrentUser>('/auth/login', body)
      .pipe(tap((user) => this._currentUser.set(user)));
  }

  /**
   * สมัครสมาชิกแล้วยัง "ไม่" ถือว่าล็อกอิน
   * เพราะ API ไม่ได้ตั้ง cookie ให้ตอนสมัคร ต้องไปล็อกอินอีกครั้ง
   */
  register(body: RegisterRequest): Observable<void> {
    return this.http.post<void>('/auth/register', body);
  }

  logout(): Observable<void> {
    return this.http
      .post<void>('/auth/logout', {})
      .pipe(tap(() => this._currentUser.set(null)));
  }

  /** ให้ interceptor เรียกตอนเจอ 401 เพื่อล้างสถานะค้าง */
  clearSession(): void {
    this._currentUser.set(null);
  }
}
