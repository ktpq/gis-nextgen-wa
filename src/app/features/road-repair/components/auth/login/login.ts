import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

/** หน้าแรกของแต่ละบทบาท ใช้ทั้งตอน submit และปุ่ม DEMO */
const HOME_BY_ROLE = {
  citizen: '/road-repair/citizen/requests',
  admin: '/road-repair/admin/dashboard',
  technician: '/road-repair/technician/queue',
};

type DemoRole = keyof typeof HOME_BY_ROLE;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  showPassword = signal(false);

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
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    // mockup ยังไม่มี auth จริง — เข้าสู่หน้าประชาชนเป็นค่าเริ่มต้น
    this.goTo('citizen');
  }

  goTo(role: DemoRole) {
    this.router.navigateByUrl(HOME_BY_ROLE[role]);
  }
}
