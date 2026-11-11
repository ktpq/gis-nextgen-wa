import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService, LOGIN_URL, RequestService } from '../../../../../core';
import { thaiDateFull } from '../../../mock-data';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  private auth = inject(AuthService);
  private router = inject(Router);
  private requestService = inject(RequestService);

  readonly user = this.auth.currentUser;
  readonly initial = computed(() => this.user()?.name.charAt(0) ?? '?');
  readonly today = thaiDateFull();

  /**
   * จำนวนคำร้องที่รอแอดมินตรวจสอบ — ใช้เป็น badge ข้างเมนู
   *
   * ขอจาก API มาแค่แถวเดียว (pageSize: 1) เพราะสนใจแต่เลข totalCount
   * ไม่ต้องโหลดคำร้องทั้งระบบมานับเองที่เบราว์เซอร์
   *
   * ตัวเลขนี้อัปเดตตอนเข้าหน้าแอดมินเท่านั้น ไม่ได้ตามเรียลไทม์
   * พออนุมัติคำร้องแล้วหน้าจะถูกสร้างใหม่ ตัวเลขจึงลดลงเองโดยไม่ต้องทำอะไรเพิ่ม
   */
  readonly pendingCount = signal(0);

  constructor() {
    this.requestService.list({ status: 'submitted', pageSize: 1 }).subscribe({
      next: (result) => this.pendingCount.set(result.totalCount),

      // นับไม่ได้ก็ไม่ควรทำให้ทั้งหน้าพัง แค่ไม่โชว์ตัวเลข
      error: () => this.pendingCount.set(0),
    });
  }

  /**
   * ออกจากระบบจริง ไม่ใช่แค่เปลี่ยนหน้า
   *
   * ต้องเรียก API เพื่อให้ server ลบ cookie ให้ เพราะ JavaScript ลบ httpOnly cookie เองไม่ได้
   * ถ้าแค่ navigate ไปหน้า login เฉย ๆ cookie จะยังอยู่ กด Back ก็กลับเข้ามาได้เหมือนเดิม
   */
  logout() {
    this.auth.logout().subscribe({
      next: () => this.router.navigateByUrl(LOGIN_URL),

      // ยิงไม่ผ่าน (เน็ตล่ม / token หมดอายุไปแล้ว) ก็ยังต้องพาออกจากหน้าอยู่ดี
      // AuthService เคลียร์ signal ไปแล้วในกรณีที่สำเร็จ ส่วนกรณีนี้เคลียร์ซ้ำให้แน่ใจ
      error: () => {
        this.auth.clearSession();
        this.router.navigateByUrl(LOGIN_URL);
      },
    });
  }
}
