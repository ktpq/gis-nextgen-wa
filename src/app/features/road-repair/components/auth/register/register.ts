import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService, LOGIN_URL } from '../../../../../core';

/** ตรวจว่ารหัสผ่านทั้งสองช่องตรงกัน — ใช้เป็น validator ระดับ group */
function passwordMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;

  if (!password || !confirmPassword) return null;
  return password === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);

  submitted = signal(false);
  isLoading = signal(false);
  errorMessage = signal('');

  registerForm = this.fb.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(5)]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{3}-\d{3}-\d{4}$/)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatch },
  );

  get rf() {
    return this.registerForm.controls;
  }

  onSubmit() {
    if (this.registerForm.invalid || this.isLoading()) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const { name, phone, email, password } = this.registerForm.getRawValue();

    // ไม่ส่ง confirmPassword ไป API เพราะเป็นเรื่องของฟอร์มอย่างเดียว
    // และไม่ส่ง role เพราะ API บังคับให้ผู้สมัครเองเป็น 'User' เสมอ
    this.auth.register({ name, phone, email, password }).subscribe({
      next: () => {
        this.isLoading.set(false);

        // สมัครเสร็จยังไม่ถือว่าล็อกอิน เพราะ API ไม่ได้ตั้ง cookie ให้ตอนสมัคร
        this.submitted.set(true);
        setTimeout(() => this.router.navigateByUrl(LOGIN_URL), 1200);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message ?? 'สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
      },
    });
  }
}
