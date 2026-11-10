import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CURRENT_CITIZEN_ID,
  DisplayStatus,
  MOCK_REQUESTS,
  STATUS_LABEL,
  displayStatus,
} from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { RequestCard } from '../../shared/request-card/request-card';

type Filter = DisplayStatus | 'all';

/** ลำดับตัวเลือกในกล่องตัวกรอง (ตามลำดับขั้นของคำร้อง) */
const FILTER_ORDER: DisplayStatus[] = [
  'submitted',
  'approved',
  'accepted',
  'inProgress',
  'completed',
  'cancelled',
];

@Component({
  selector: 'app-my-requests',
  imports: [RouterLink, RequestCard, EmptyState],
  templateUrl: './my-requests.html',
  styleUrl: './my-requests.scss',
})
export class MyRequests {
  /** คำร้องของผู้ใช้ที่ล็อกอินอยู่ เรียงใหม่สุดขึ้นก่อน */
  private readonly mine = signal(
    MOCK_REQUESTS.filter((r) => r.userId === CURRENT_CITIZEN_ID).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ),
  );

  filter = signal<Filter>('all');

  /** ตัวเลือกพร้อมจำนวนนับ เช่น "เสร็จสิ้น (2)" */
  options = computed(() => {
    const list = this.mine();
    const opts = [{ value: 'all' as Filter, label: `ทั้งหมด (${list.length})` }];

    for (const status of FILTER_ORDER) {
      const count = list.filter((r) => displayStatus(r) === status).length;
      opts.push({ value: status as Filter, label: `${STATUS_LABEL[status]} (${count})` });
    }
    return opts;
  });

  visible = computed(() => {
    const active = this.filter();
    if (active === 'all') return this.mine();
    return this.mine().filter((r) => displayStatus(r) === active);
  });

  hasAny = computed(() => this.mine().length > 0);

  onFilterChange(event: Event) {
    this.filter.set((event.target as HTMLSelectElement).value as Filter);
  }

  resetFilter() {
    this.filter.set('all');
  }
}
