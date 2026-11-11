import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DisplayStatus, RequestListItem, RequestService } from '../../../../../core';
import { thaiDate, thaiDateTime } from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { SkeletonList } from '../../shared/skeleton-list/skeleton-list';
import { StatusChip } from '../../shared/status-chip/status-chip';

type Tab = 'active' | 'done';

/**
 * สถานะที่นับเป็นแต่ละแท็บ — ส่งเป็น CSV ให้ API กรองให้
 * SP รองรับหลายสถานะในพารามิเตอร์เดียวตั้งแต่แรกเพื่อหน้านี้โดยเฉพาะ
 */
const TAB_STATUS: Record<Tab, string> = {
  active: 'accepted,inProgress',
  done: 'completed',
};

/** หน้านี้ไม่มี UI แบ่งหน้า ขอมาทีเดียวให้มากพอ */
const PAGE_SIZE = 100;

interface JobRow {
  request: RequestListItem;
  timeText: string;
}

interface TabData {
  rows: JobRow[];
  totalCount: number;
}

@Component({
  selector: 'app-my-jobs',
  imports: [RouterLink, StatusChip, EmptyState, SkeletonList],
  templateUrl: './my-jobs.html',
  styleUrl: './my-jobs.scss',
})
export class MyJobs {
  private requestService = inject(RequestService);

  tab = signal<Tab>('active');
  isLoading = signal(true);
  errorMessage = signal('');

  private data = signal<Record<Tab, TabData>>({
    active: { rows: [], totalCount: 0 },
    done: { rows: [], totalCount: 0 },
  });

  visible = computed(() => this.data()[this.tab()].rows);

  tabs = computed(() => [
    { key: 'active' as Tab, label: 'กำลังดำเนินการ', count: this.data().active.totalCount },
    { key: 'done' as Tab, label: 'เสร็จสิ้น', count: this.data().done.totalCount },
  ]);

  constructor() {
    this.load();
  }

  switchTab(tab: Tab) {
    this.tab.set(tab);
  }

  /**
   * โหลดทั้งสองแท็บพร้อมกันตอนเข้าหน้า
   *
   * ยิงสองครั้งแทนที่จะดึงทุกงานมากรองเอง เพราะได้ตัวเลขในวงเล็บของแต่ละแท็บ
   * จาก totalCount ที่ API คำนวณให้ตรงเสมอ แม้รายการจะยาวเกินที่ขอมา
   * และพอสลับแท็บก็ไม่ต้องรออะไรอีก
   */
  load() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    let pending = 2;
    const done = () => {
      pending -= 1;
      if (pending === 0) this.isLoading.set(false);
    };

    for (const tab of ['active', 'done'] as Tab[]) {
      this.requestService.list({ status: TAB_STATUS[tab], page: 1, pageSize: PAGE_SIZE }).subscribe({
        next: (result) => {
          this.data.update((current) => ({
            ...current,
            [tab]: {
              rows: result.items.map(toRow),
              totalCount: result.totalCount,
            },
          }));
          done();
        },
        error: (err) => {
          this.errorMessage.set(err?.error?.message ?? 'โหลดรายการงานไม่สำเร็จ');
          done();
        },
      });
    }
  }
}

function toRow(request: RequestListItem): JobRow {
  return { request, timeText: timeTextOf(request) };
}

function timeTextOf(request: RequestListItem): string {
  if (request.displayStatus === 'completed' && request.completedAt) {
    return `ปิดงานเมื่อ ${thaiDateTime(request.completedAt)}`;
  }

  if (request.displayStatus === 'inProgress') {
    return request.startedAt ? `เริ่มงานเมื่อ ${thaiDateTime(request.startedAt)}` : 'เริ่มงานแล้ว';
  }

  // ใช้ acceptedAt ไม่ใช่ approvedAt
  // approvedAt คือเวลาที่ "แอดมินอนุมัติ" ซึ่งเกิดก่อนที่ช่างจะกดรับงาน
  // ของเดิมใช้ผิดตัวเพราะ mock ไม่มีคอลัมน์ acceptedAt ให้ใช้
  return request.acceptedAt
    ? `รับงานเมื่อ ${thaiDate(request.acceptedAt)} · ยังไม่ได้เริ่มงาน`
    : 'ยังไม่ได้เริ่มงาน';
}
