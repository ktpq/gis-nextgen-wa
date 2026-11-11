import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService, LOGIN_URL } from '../../../../../core';

@Component({
  selector: 'app-technician-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './technician-layout.html',
  styleUrl: './technician-layout.scss',
})
export class TechnicianLayout {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly user = this.auth.currentUser;
  readonly initial = computed(() => this.user()?.name.charAt(0) ?? '?');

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
