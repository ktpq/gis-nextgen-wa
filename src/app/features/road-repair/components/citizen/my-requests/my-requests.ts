import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DisplayStatus, RequestListResult, RequestService } from '../../../../../core';
import { STATUS_LABEL } from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { RequestCard } from '../../shared/request-card/request-card';
import { SkeletonList } from '../../shared/skeleton-list/skeleton-list';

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

const PAGE_SIZE = 10;

@Component({
  selector: 'app-my-requests',
  imports: [RouterLink, RequestCard, EmptyState, SkeletonList],
  templateUrl: './my-requests.html',
  styleUrl: './my-requests.scss',
})
export class MyRequests {
  private readonly requestService = inject(RequestService);

  /**
   * ตัวเลือกในกล่องกรอง
   *
   * เมื่อก่อนมีจำนวนนับต่อท้าย เช่น "เสร็จสิ้น (2)" แต่พอแบ่งหน้าแล้วเรามีข้อมูลแค่หน้าเดียว
   * จะนับทั้งหมดได้ต้องยิง API เพิ่มอีก 6 ครั้ง ซึ่งไม่คุ้มกับตัวเลขในวงเล็บ
   */
  readonly options: { value: Filter; label: string }[] = [
    { value: 'all', label: 'ทั้งหมด' },
    ...FILTER_ORDER.map((status) => ({ value: status as Filter, label: STATUS_LABEL[status] })),
  ];

  filter = signal<Filter>('all');
  page = signal(1);

  result = signal<RequestListResult | null>(null);
  isLoading = signal(false);
  errorMessage = signal('');

  items = computed(() => this.result()?.items ?? []);
  totalCount = computed(() => this.result()?.totalCount ?? 0);
  totalPages = computed(() => this.result()?.totalPages ?? 0);

  /** ข้อความ "แสดง 1-10 จาก 23 รายการ" */
  rangeLabel = computed(() => {
    const total = this.totalCount();
    if (total === 0) return '';

    const first = (this.page() - 1) * PAGE_SIZE + 1;
    const last = Math.min(first + this.items().length - 1, total);
    return `แสดง ${first}-${last} จาก ${total} รายการ`;
  });

  canPrev = computed(() => this.page() > 1);
  canNext = computed(() => this.page() < this.totalPages());

  /** ไม่เคยแจ้งอะไรเลย (ต่างจาก "กรองแล้วไม่เจอ") */
  isEmptyOverall = computed(
    () => this.filter() === 'all' && this.totalCount() === 0 && !this.isLoading(),
  );

  constructor() {
    this.load();
  }

  onFilterChange(event: Event) {
    this.filter.set((event.target as HTMLSelectElement).value as Filter);

    // ต้องกลับไปหน้า 1 ทุกครั้งที่เปลี่ยนตัวกรอง
    // ไม่งั้นกรองตอนอยู่หน้า 3 แล้วผลลัพธ์ใหม่มีหน้าเดียว ผู้ใช้จะเจอหน้าว่างโดยไม่รู้สาเหตุ
    this.page.set(1);
    this.load();
  }

  resetFilter() {
    this.filter.set('all');
    this.page.set(1);
    this.load();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  load() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    const status = this.filter();

    this.requestService
      .list({
        // ไม่ส่งคีย์ status ไปเลยเมื่อเลือก "ทั้งหมด" — service จะข้ามค่า undefined ให้
        status: status === 'all' ? undefined : status,
        page: this.page(),
        pageSize: PAGE_SIZE,
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.isLoading.set(false);
        },
        error: (err) => {
          this.isLoading.set(false);
          this.errorMessage.set(err?.error?.message ?? 'โหลดรายการคำร้องไม่สำเร็จ');
        },
      });
  }
}
