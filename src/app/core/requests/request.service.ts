import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ApproveRequestInput,
  CompleteJobInput,
  CreateRequestInput,
  CreateRequestResult,
  RequestDetail,
  RequestListQuery,
  RequestListResult,
  StartJobInput,
} from './request.models';

/**
 * คุยกับ /api/request
 *
 * URL ในไฟล์นี้เป็น path สัมพัทธ์ล้วน ๆ
 * apiInterceptor เป็นคนเติม base URL กับ withCredentials ให้ (แบบเดียวกับ AuthService)
 *
 * ไม่มีเมธอดไหนรับ userId หรือ role เลย เพราะ backend อ่านสองค่านั้นจาก token เอง
 * ประชาชนจะเห็นเฉพาะคำร้องของตัวเอง ช่างเห็นเฉพาะงานของตัวเอง แอดมินเห็นทั้งหมด
 * โดยที่ frontend ไม่ต้อง (และไม่ควร) ส่งอะไรไปบอก
 */
@Injectable({ providedIn: 'root' })
export class RequestService {
  private readonly http = inject(HttpClient);

  /** รายการคำร้องแบบแบ่งหน้า */
  list(query: RequestListQuery = {}): Observable<RequestListResult> {
    let params = new HttpParams();

    // ใส่เฉพาะคีย์ที่มีค่าจริง
    //
    // ถ้าใส่ค่า undefined ลงไปตรง ๆ จะได้ ?status=undefined ติดไปกับ URL
    // แล้ว regex ที่ backend ใช้ตรวจจะตีกลับมาเป็น 400 ทั้งที่เราแค่ "ไม่อยากกรอง"
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }

    return this.http.get<RequestListResult>('/request', { params });
  }

  /**
   * คิวงานที่แอดมินอนุมัติแล้วแต่ยังไม่มีช่างคนไหนกดรับ
   *
   * แยก endpoint จาก list() เพราะ "คิว" ถูกนิยามด้วยสถานะอยู่แล้ว
   * จึงไม่มีตัวกรองอะไรนอกจากการแบ่งหน้า
   * SP เรียงตามความสำคัญแล้ว tie-break ด้วยเวลาอนุมัติมาให้เรียบร้อย ไม่ต้องเรียงซ้ำ
   */
  queue(query: { page?: number; pageSize?: number } = {}): Observable<RequestListResult> {
    let params = new HttpParams();

    if (query.page !== undefined) params = params.set('page', String(query.page));
    if (query.pageSize !== undefined) params = params.set('pageSize', String(query.pageSize));

    return this.http.get<RequestListResult>('/request/queue', { params });
  }

  /** คำร้องใบเดียวพร้อมรูปและประวัติ — ไม่ใช่ของเราจะได้ 404 */
  getById(id: number): Observable<RequestDetail> {
    return this.http.get<RequestDetail>(`/request/${id}`);
  }

  /**
   * แอดมินตั้งระดับความสำคัญแล้วปล่อยงานเข้าคิวช่าง
   *
   * ตอบกลับเป็นคำร้องตัวเต็มที่อัปเดตแล้ว หน้าจอจึงไม่ต้องยิง getById ซ้ำ
   * ตอบ 409 ถ้ามีแอดมินอีกคนอนุมัติไปก่อนแล้ว
   */
  approve(id: number, input: ApproveRequestInput): Observable<RequestDetail> {
    return this.http.post<RequestDetail>(`/request/${id}/approve`, input);
  }

  /**
   * ช่างกดรับงานจากคิว
   *
   * ตอบ 409 ถ้าช่างคนอื่นชิงรับไปก่อน — การกันแย่งงานอยู่ใน SP
   * (UPDATE ... WHERE technician_id IS NULL) ไม่ใช่การเช็คก่อนแล้วค่อยเขียน
   */
  accept(id: number): Observable<RequestDetail> {
    // ไม่มี body แต่ต้องส่ง {} เพราะ HttpClient บังคับให้ post มีอาร์กิวเมนต์ body
    return this.http.post<RequestDetail>(`/request/${id}/accept`, {});
  }

  /**
   * ช่างกดเริ่มงาน — สถานะในตาราง requests ไม่เปลี่ยน (เป็น InProgress อยู่แล้ว)
   * แต่จะมีแถวใหม่ใน status_history ซึ่งทำให้ displayStatus ขยับจาก accepted เป็น inProgress
   *
   * ต้องส่ง body เป็น JSON เสมอ (แม้จะว่าง) เพราะฝั่ง backend ใช้ [FromBody]
   * ถ้าไม่ส่งอะไรเลยอาจได้ 415 Unsupported Media Type
   */
  start(id: number, input: StartJobInput = {}): Observable<RequestDetail> {
    return this.http.post<RequestDetail>(`/request/${id}/start`, input);
  }

  /** ช่างปิดงาน พร้อมแนบรูปหลังซ่อม 1-5 ใบ */
  complete(id: number, input: CompleteJobInput): Observable<RequestDetail> {
    const form = new FormData();

    if (input.summary) {
      form.append('summary', input.summary);
    }

    for (const file of input.images) {
      form.append('images', file);
    }

    // ห้ามตั้ง Content-Type เอง ด้วยเหตุผลเดียวกับตอนสร้างคำร้อง
    return this.http.post<RequestDetail>(`/request/${id}/complete`, form);
  }

  /** สร้างคำร้องใหม่พร้อมแนบรูป */
  create(input: CreateRequestInput): Observable<CreateRequestResult> {
    const form = new FormData();

    form.append('title', input.title);
    form.append('description', input.description);
    form.append('latitude', String(input.latitude));
    form.append('longitude', String(input.longitude));

    // หลายไฟล์ = append ชื่อเดิมซ้ำ ๆ ไม่ใช่ images[0], images[1]
    // เพราะฝั่ง .NET bind เข้า List<IFormFile> ด้วยชื่อ field ที่ซ้ำกัน
    for (const file of input.images) {
      form.append('images', file);
    }

    // ตั้งใจไม่ใส่ header Content-Type เอง
    // ต้องปล่อยให้เบราว์เซอร์ใส่ multipart/form-data; boundary=... ให้
    // ถ้าเราตั้งเองจะไม่มี boundary แล้ว backend แกะไฟล์ออกจาก body ไม่ได้
    return this.http.post<CreateRequestResult>('/request', form);
  }
}
