import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  RepairRequest,
  approvedAt,
  displayStatus,
  distanceKm,
  relativeTime,
  requestCode,
  thaiDate,
} from '../../../mock-data';
import { PriorityBadge } from '../priority-badge/priority-badge';
import { StatusChip } from '../status-chip/status-chip';

@Component({
  selector: 'app-request-card',
  imports: [RouterLink, StatusChip, PriorityBadge],
  templateUrl: './request-card.html',
  styleUrl: './request-card.scss',
})
export class RequestCard {
  request = input.required<RepairRequest>();
  /** citizen = การ์ดในหน้าคำร้องของฉัน · technician = การ์ดคิวงานรอรับ */
  variant = input<'citizen' | 'technician'>('citizen');
  /** ปลายทางเมื่อกดการ์ด (เฉพาะ variant citizen) */
  link = input('');

  accept = output<number>();

  code = computed(() => requestCode(this.request()));
  status = computed(() => displayStatus(this.request()));
  reportedOn = computed(() => thaiDate(this.request().createdAt));
  distance = computed(() => distanceKm(this.request().latitude, this.request().longitude));
  approvedAgo = computed(() => {
    const at = approvedAt(this.request().id);
    return at ? relativeTime(at) : '';
  });
}
