import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CreateUserInput,
  UpdateUserInput,
  UserListItem,
  UserListQuery,
  UserListResult,
} from './user.models';

/**
 * คุยกับ /api/user — เฉพาะแอดมินเท่านั้นที่เรียกได้ (backend ล็อกไว้ที่ระดับ controller)
 *
 * URL เป็น path สัมพัทธ์ ปล่อยให้ apiInterceptor เติม base URL กับ cookie ให้
 * เหมือน AuthService และ RequestService
 *
 * สามเมธอดที่เปลี่ยนข้อมูลคืน "แถวสด" กลับมาให้ด้วย
 * หน้าจอจึงอัปเดตแถวเดียวได้เลย ไม่ต้องโหลดตารางใหม่ทั้งหมด
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  list(query: UserListQuery = {}): Observable<UserListResult> {
    let params = new HttpParams();

    if (query.role) {
      params = params.set('role', query.role);
    }

    // ส่งเฉพาะตอนเป็น true — ค่า default ฝั่ง backend เป็น false อยู่แล้ว
    if (query.includeInactive) {
      params = params.set('includeInactive', 'true');
    }

    return this.http.get<UserListResult>('/user', { params });
  }

  create(input: CreateUserInput): Observable<UserListItem> {
    return this.http.post<UserListItem>('/user', input);
  }

  update(id: number, input: UpdateUserInput): Observable<UserListItem> {
    return this.http.put<UserListItem>(`/user/${id}`, input);
  }

  /**
   * ปิด/เปิดการใช้งานบัญชี — ระบบไม่มีการลบบัญชีจริง
   *
   * ลบไม่ได้เพราะ id ของผู้ใช้ถูกอ้างอิงอยู่ใน requests และ status_history
   * ถ้าลบจริง ประวัติของงานเก่าจะขาดคนทำไปเฉย ๆ
   *
   * ฝั่ง backend กันไว้ให้แล้วหลายด่าน (ปิดบัญชีตัวเองไม่ได้ · ต้องเหลือแอดมิน
   * ที่ใช้งานได้อย่างน้อย 1 คน · ช่างที่มีงานค้างปิดไม่ได้) ทุกด่านตอบ 409
   * พร้อมข้อความไทยที่เอาไปแสดงบนหน้าจอได้เลย
   */
  setActive(id: number, isActive: boolean): Observable<UserListItem> {
    return this.http.patch<UserListItem>(`/user/${id}/active`, { isActive });
  }
}
