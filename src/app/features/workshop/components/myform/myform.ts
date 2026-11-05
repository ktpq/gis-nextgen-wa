import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

// ย้าย type และ interface มาไว้ด้านบนก่อน @Component
export type Gender = 'ชาย' | 'หญิง';

export interface Student {
  id: string; 
  name: string;
  gender: Gender;
  email: string;
}

@Component({
  selector: 'app-myform',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './myform.html',
  styleUrl: './myform.scss',
})
export class Myform {
  // ใช้ inject(FormBuilder) ตัว i เล็ก
  private fb = inject(FormBuilder);

  students = signal<Student[]>([]);

  studentForm: FormGroup = this.fb.group({
    id: ['', [Validators.required, Validators.maxLength(5), Validators.pattern('^[0-9]+$')]],
    name: ['', [Validators.required, Validators.maxLength(50)]],
    gender: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
  });
}