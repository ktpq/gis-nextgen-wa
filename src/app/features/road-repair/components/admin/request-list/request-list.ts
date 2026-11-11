import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { DisplayStatus, Priority, RequestListResult, RequestService } from '../../../../../core';
import { PRIORITY_LABEL, STATUS_LABEL, thaiDateShort } from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { SkeletonList } from '../../shared/skeleton-list/skeleton-list';
import { StatusChip } from '../../shared/status-chip/status-chip';

const STATUS_ORDER: DisplayStatus[] = [
  'submitted',
  'approved',
  'accepted',
  'inProgress',
  'completed',
  'cancelled',
];

const PRIORITY_OPTIONS: Priority[] = ['Low', 'Medium', 'High', 'Critical'];
const PAGE_SIZE = 10;

@Component({
  selector: 'app-request-list',
  imports: [ReactiveFormsModule, RouterLink, StatusChip, PriorityBadge, EmptyState, SkeletonList],
  templateUrl: './request-list.html',
  styleUrl: './request-list.scss',
})
export class RequestList {
  private fb = inject(FormBuilder);
  private requestService = inject(RequestService);

  readonly statusOptions = STATUS_ORDER.map((key) => ({ key, label: STATUS_LABEL[key] }));
  readonly priorityOptions = PRIORITY_OPTIONS.map((key) => ({ key, label: PRIORITY_LABEL[key] }));

  filterForm = this.fb.nonNullable.group({
    status: 'all',
    priority: 'all',
    from: '',
    to: '',
  });

  page = signal(1);

  result = signal<RequestListResult | null>(null);
  isLoading = signal(false);
  errorMessage = signal('');

  /** จำนวนคำร้องที่ยังรอตรวจสอบทั้งระบบ — ไม่ขึ้นกับตัวกรองที่เลือกอยู่ */
  pendingCount = signal(0);

  items = computed(() => this.result()?.items ?? []);
  totalCount = computed(() => this.result()?.totalCount ?? 0);
  totalPages = computed(() => this.result()?.totalPages ?? 0);

  /** เลขหน้าทั้งหมดสำหรับปุ่มแบ่งหน้า */
  pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i + 1));

  rangeStart = computed(() => (this.totalCount() ? (this.page() - 1) * PAGE_SIZE + 1 : 0));
  rangeEnd = computed(() => Math.min(this.rangeStart() + this.items().length - 1, this.totalCount()));

  /** ยังไม่เคยมีคำร้องเลย (ต่างจาก "กรองแล้วไม่เจอ") */
  hasFilter = computed(() => {
    const f = this.filterForm.getRawValue();
    return f.status !== 'all' || f.priority !== 'all' || !!f.from || !!f.to;
  });

  constructor() {
    this.load();
    this.loadPendingCount();
  }

  reportedOn(iso: string): string {
    return thaiDateShort(iso);
  }

  /** ตัวกรองเปลี่ยนเมื่อไหร่ก็กลับไปหน้าแรกเสมอ */
  onFilterChanged() {
    this.page.set(1);
    this.load();
  }

  clearFilters() {
    this.filterForm.reset({ status: 'all', priority: 'all', from: '', to: '' });
    this.page.set(1);
    this.load();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;

    this.page.set(page);
    this.load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  load() {
    const f = this.filterForm.getRawValue();

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.requestService
      .list({
        // ค่า 'all' กับช่องวันที่ว่าง แปลว่า "ไม่กรอง" จึงต้องเป็น undefined
        // ถ้าส่ง 'all' ไปตรง ๆ regex ฝั่ง backend จะตีกลับเป็น 400
        status: f.status === 'all' ? undefined : f.status,
        priority: f.priority === 'all' ? undefined : (f.priority as Priority),
        from: f.from || undefined,
        to: f.to || undefined,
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

  /**
   * นับคำร้องที่รอตรวจสอบด้วยการยิงแยกอีกครั้ง
   *
   * ขอมาแค่แถวเดียว (pageSize: 1) เพราะสนใจแต่เลข totalCount
   * ถูกกว่าการดึงทุกแถวมานับเองฝั่งเบราว์เซอร์มาก
   */
  private loadPendingCount() {
    this.requestService.list({ status: 'submitted', pageSize: 1 }).subscribe({
      next: (result) => this.pendingCount.set(result.totalCount),
      error: () => this.pendingCount.set(0),
    });
  }
}
