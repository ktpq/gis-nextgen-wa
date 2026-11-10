import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CURRENT_TECHNICIAN_ID,
  DisplayStatus,
  MOCK_REQUESTS,
  RepairRequest,
  approvedAt,
  displayStatus,
  distanceKm,
  requestCode,
  startedAt,
  thaiDate,
  thaiDateTime,
} from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { StatusChip } from '../../shared/status-chip/status-chip';

type Tab = 'active' | 'done';

interface JobRow {
  request: RepairRequest;
  code: string;
  status: DisplayStatus;
  timeText: string;
  distance: number;
}

@Component({
  selector: 'app-my-jobs',
  imports: [RouterLink, StatusChip, EmptyState],
  templateUrl: './my-jobs.html',
  styleUrl: './my-jobs.scss',
})
export class MyJobs {
  tab = signal<Tab>('active');

  private rows = signal<JobRow[]>(
    MOCK_REQUESTS.filter((r) => r.technicianId === CURRENT_TECHNICIAN_ID).map(toRow),
  );

  active = computed(() =>
    this.rows().filter((row) => row.status === 'accepted' || row.status === 'inProgress'),
  );
  done = computed(() => this.rows().filter((row) => row.status === 'completed'));

  visible = computed(() => (this.tab() === 'active' ? this.active() : this.done()));

  tabs = computed(() => [
    { key: 'active' as Tab, label: 'กำลังดำเนินการ', count: this.active().length },
    { key: 'done' as Tab, label: 'เสร็จสิ้น', count: this.done().length },
  ]);

  switchTab(tab: Tab) {
    this.tab.set(tab);
  }
}

function toRow(request: RepairRequest): JobRow {
  const status = displayStatus(request);

  return {
    request,
    status,
    code: requestCode(request),
    timeText: timeTextOf(request, status),
    distance: distanceKm(request.latitude, request.longitude),
  };
}

function timeTextOf(request: RepairRequest, status: DisplayStatus): string {
  if (status === 'completed' && request.completedAt) {
    return `ปิดงานเมื่อ ${thaiDateTime(request.completedAt)}`;
  }

  if (status === 'inProgress') {
    const started = startedAt(request);
    return started ? `เริ่มงานเมื่อ ${thaiDateTime(started)}` : 'เริ่มงานแล้ว';
  }

  const accepted = approvedAt(request.id);
  return accepted ? `รับงานเมื่อ ${thaiDate(accepted)} · ยังไม่ได้เริ่มงาน` : 'ยังไม่ได้เริ่มงาน';
}
