import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  DisplayStatus,
  MOCK_REQUESTS,
  PRIORITY_LABEL,
  PRIORITY_RANK,
  Priority,
  RepairRequest,
  STATUS_LABEL,
  displayStatus,
  requestCode,
  thaiDateShort,
  userName,
} from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { PriorityBadge } from '../../shared/priority-badge/priority-badge';
import { StatusChip } from '../../shared/status-chip/status-chip';

type SortKey = 'code' | 'title' | 'reporter' | 'status' | 'priority' | 'createdAt';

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

/** แถวที่คำนวณค่าที่ต้องใช้ในตารางไว้ล่วงหน้า เพื่อไม่ต้องเรียกฟังก์ชันซ้ำใน template */
interface Row {
  request: RepairRequest;
  code: string;
  status: DisplayStatus;
  reporter: string;
  technician: string;
  reportedOn: string;
}

@Component({
  selector: 'app-request-list',
  imports: [ReactiveFormsModule, RouterLink, StatusChip, PriorityBadge, EmptyState],
  templateUrl: './request-list.html',
  styleUrl: './request-list.scss',
})
export class RequestList {
  private fb = inject(FormBuilder);

  readonly pageSize = PAGE_SIZE;
  readonly statusOptions = STATUS_ORDER.map((key) => ({ key, label: STATUS_LABEL[key] }));
  readonly priorityOptions = PRIORITY_OPTIONS.map((key) => ({ key, label: PRIORITY_LABEL[key] }));

  filterForm = this.fb.nonNullable.group({
    status: 'all',
    priority: 'all',
    from: '',
    to: '',
  });

  /** valueChanges -> signal เพราะ control.value ไม่ทำให้ computed คำนวณใหม่ */
  private filters = toSignal(this.filterForm.valueChanges, {
    initialValue: this.filterForm.getRawValue(),
  });

  sortKey = signal<SortKey>('createdAt');
  sortDir = signal<'asc' | 'desc'>('desc');
  page = signal(1);

  private all = signal<Row[]>(
    MOCK_REQUESTS.map((request) => ({
      request,
      code: requestCode(request),
      status: displayStatus(request),
      reporter: userName(request.userId, '-'),
      technician: userName(request.technicianId),
      reportedOn: thaiDateShort(request.createdAt),
    })),
  );

  filtered = computed(() => {
    const f = this.filters();

    return this.all().filter((row) => {
      if (f.status !== 'all' && row.status !== f.status) return false;
      if (f.priority !== 'all' && row.request.priority !== f.priority) return false;

      const day = row.request.createdAt.slice(0, 10);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;

      return true;
    });
  });

  sorted = computed(() => {
    const key = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return [...this.filtered()].sort((a, b) => dir * compareRows(a, b, key));
  });

  pageCount = computed(() => Math.max(1, Math.ceil(this.sorted().length / PAGE_SIZE)));
  safePage = computed(() => Math.min(this.page(), this.pageCount()));
  pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i + 1));

  rows = computed(() => {
    const start = (this.safePage() - 1) * PAGE_SIZE;
    return this.sorted().slice(start, start + PAGE_SIZE);
  });

  rangeStart = computed(() => (this.sorted().length ? (this.safePage() - 1) * PAGE_SIZE + 1 : 0));
  rangeEnd = computed(() => Math.min(this.safePage() * PAGE_SIZE, this.sorted().length));
  pendingCount = computed(() => this.all().filter((r) => r.status === 'submitted').length);

  toggleSort(key: SortKey) {
    if (this.sortKey() === key) {
      this.sortDir.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
    this.page.set(1);
  }

  goToPage(page: number) {
    this.page.set(page);
  }

  /** ตัวกรองเปลี่ยนเมื่อไหร่ก็กลับไปหน้าแรกเสมอ */
  onFilterChanged() {
    this.page.set(1);
  }

  clearFilters() {
    this.filterForm.reset({ status: 'all', priority: 'all', from: '', to: '' });
    this.page.set(1);
  }
}

function compareRows(a: Row, b: Row, key: SortKey): number {
  switch (key) {
    case 'code':
      return a.request.id - b.request.id;
    case 'title':
      return a.request.title.localeCompare(b.request.title, 'th');
    case 'reporter':
      return a.reporter.localeCompare(b.reporter, 'th');
    case 'status':
      return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
    case 'priority':
      return rankOf(a.request.priority) - rankOf(b.request.priority);
    default:
      return a.request.createdAt.localeCompare(b.request.createdAt);
  }
}

function rankOf(priority: Priority | null): number {
  return priority ? PRIORITY_RANK[priority] : 0;
}
