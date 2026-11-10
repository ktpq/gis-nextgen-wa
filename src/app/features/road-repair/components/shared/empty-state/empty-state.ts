import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-empty-state',
  imports: [RouterLink],
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
})
export class EmptyState {
  /** list = ยังไม่มีข้อมูล · search = กรองแล้วไม่พบ · check = ทุกอย่างเคลียร์แล้ว */
  icon = input<'list' | 'search' | 'check'>('list');
  title = input.required<string>();
  message = input('');
  actionLabel = input('');
  /** ใส่ลิงก์ถ้าปุ่มเป็นการนำทาง เว้นว่างถ้าจะรับผ่าน (action) แทน */
  actionLink = input('');
  primary = input(false);

  action = output<void>();
}
