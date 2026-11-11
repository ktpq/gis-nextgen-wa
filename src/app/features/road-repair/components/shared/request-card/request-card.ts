import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RequestListItem } from '../../../../../core';
import { distanceKm, relativeTime, thaiDate } from '../../../mock-data';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { StatusChip } from '../status-chip/status-chip';

/**
 * การ์ดคำร้องหนึ่งใบ
 *
 * รับข้อมูลรูปร่างเดียวกับที่ GET /api/request คืนมา
 * เมื่อก่อนการ์ดนี้คำนวณรหัสคำร้อง สถานะที่แสดงผล และเวลาอนุมัติเองจาก MOCK_STATUS_HISTORY
 * ซึ่งใช้กับข้อมูลจริงไม่ได้ ตอนนี้ SP คำนวณมาให้หมดแล้วจึงอ่านจาก object ตรง ๆ
 */
@Component({
  selector: 'app-request-card',
  imports: [RouterLink, StatusChip, PriorityBadge],
  templateUrl: './request-card.html',
  styleUrl: './request-card.scss',
})
export class RequestCard {
  request = input.required<RequestListItem>();
  /** citizen = การ์ดในหน้าคำร้องของฉัน · technician = การ์ดคิวงานรอรับ */
  variant = input<'citizen' | 'technician'>('citizen');
  /** ปลายทางเมื่อกดการ์ด (เฉพาะ variant citizen) */
  link = input('');

  accept = output<number>();

  reportedOn = computed(() => thaiDate(this.request().createdAt));

  // ระยะทางยังคำนวณฝั่ง client เพราะเป็นระยะจาก "ที่ตั้งของช่าง" ซึ่ง backend ไม่รู้
  distance = computed(() => distanceKm(this.request().latitude, this.request().longitude));

  approvedAgo = computed(() => {
    const at = this.request().approvedAt;
    return at ? relativeTime(at) : '';
  });
}
