import { Component, computed, signal } from '@angular/core';
import {
  CURRENT_TECHNICIAN_ID,
  MOCK_REQUESTS,
  PRIORITY_LABEL,
  PRIORITY_RANK,
  Priority,
  approvedAt,
  displayStatus,
} from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';
import { RequestCard } from '../../shared/request-card/request-card';

const LEGEND: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

@Component({
  selector: 'app-job-queue',
  imports: [RequestCard, MapPlaceholder, EmptyState],
  templateUrl: './job-queue.html',
  styleUrl: './job-queue.scss',
})
export class JobQueue {
  readonly legend = LEGEND.map((key) => ({ key, label: PRIORITY_LABEL[key] }));

  /** สำเนาของคำร้องทั้งหมด เพื่อให้กด "รับงาน" แล้วคิวเปลี่ยนได้ในหน้านี้ */
  private requests = signal(MOCK_REQUESTS);

  selectedId = signal<number | null>(null);

  /** คิว = อนุมัติแล้วแต่ยังไม่มีช่างรับ · เรียงความสำคัญมากไปน้อย แล้วอนุมัติใหม่สุดก่อน */
  queue = computed(() =>
    this.requests()
      .filter((r) => displayStatus(r) === 'approved')
      .sort((a, b) => {
        const rank = rankOf(b.priority) - rankOf(a.priority);
        if (rank !== 0) return rank;
        return (approvedAt(b.id) ?? '').localeCompare(approvedAt(a.id) ?? '');
      }),
  );

  pins = computed(() =>
    this.queue().map((r) => ({
      id: r.id,
      latitude: r.latitude,
      longitude: r.longitude,
      priority: r.priority,
    })),
  );

  selectPin(id: number) {
    this.selectedId.set(id);
    document.getElementById(`job-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  acceptJob(id: number) {
    this.requests.update((list) =>
      list.map((r) => (r.id === id ? { ...r, technicianId: CURRENT_TECHNICIAN_ID } : r)),
    );
    if (this.selectedId() === id) this.selectedId.set(null);
  }
}

function rankOf(priority: Priority | null): number {
  return priority ? PRIORITY_RANK[priority] : 0;
}
