import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService, HOME_BY_ROLE } from '../../../../../core';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);

  showPassword = signal(false);
  isLoading = signal(false);
  errorMessage = signal('');

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  get lf() {
    return this.loginForm.controls;
  }

  togglePassword() {
    this.showPassword.update((shown) => !shown);
  }

  onSubmit() {
    if (this.loginForm.invalid || this.isLoading()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (user) => {
        this.isLoading.set(false);

        // พาไปหน้าแรกของบทบาทที่ server บอกมา ไม่ใช่ให้ผู้ใช้เลือกเอง
        this.router.navigateByUrl(HOME_BY_ROLE[user.role]);
      },
      error: (err) => {
        this.isLoading.set(false);

        // API ตอบ 401 พร้อมข้อความกลาง ๆ ว่า "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
        // โดยตั้งใจไม่แยกว่าอีเมลผิดหรือรหัสผิด จะได้ไม่บอกคนที่ไล่เดาว่าอีเมลไหนมีอยู่จริง
        this.errorMessage.set(err?.error?.message ?? 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      },
    });
  }
}
