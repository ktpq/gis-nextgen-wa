import { Component, computed, inject, signal } from '@angular/core';

import { Priority, RequestListResult, RequestService } from '../../../../../core';
import { PRIORITY_LABEL } from '../../../mock-data';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { MapPin, RequestMap } from '../../shared/request-map/request-map';
import { RequestCard } from '../../shared/request-card/request-card';
import { SkeletonList } from '../../shared/skeleton-list/skeleton-list';

const LEGEND: Priority[] = ['Critical', 'High', 'Medium', 'Low'];

/**
 * คิวไม่มี UI แบ่งหน้าในดีไซน์ จึงขอมาทีเดียวให้มากพอ
 * ถ้าวันหนึ่งงานค้างเกินนี้ จะมีบรรทัดบอกจำนวนที่เหลือแทนที่จะหายเงียบ ๆ
 */
const PAGE_SIZE = 50;

@Component({
  selector: 'app-job-queue',
  imports: [RequestCard, RequestMap, EmptyState, SkeletonList],
  templateUrl: './job-queue.html',
  styleUrl: './job-queue.scss',
})
export class JobQueue {
  private requestService = inject(RequestService);

  readonly legend = LEGEND.map((key) => ({ key, label: PRIORITY_LABEL[key] }));

  selectedId = signal<number | null>(null);

  result = signal<RequestListResult | null>(null);
  isLoading = signal(false);
  errorMessage = signal('');

  /** งานที่กำลังกดรับอยู่ ใช้ปิดปุ่มกันกดซ้ำระหว่างรอ API ตอบ */
  acceptingId = signal<number | null>(null);

  /** SP เรียงตามความสำคัญแล้ว tie-break ด้วยเวลาอนุมัติมาให้แล้ว ไม่ต้องเรียงซ้ำ */
  queue = computed(() => this.result()?.items ?? []);

  totalCount = computed(() => this.result()?.totalCount ?? 0);

  /** จำนวนงานที่มีจริงแต่ยังไม่ได้แสดงในหน้านี้ */
  hiddenCount = computed(() => Math.max(0, this.totalCount() - this.queue().length));

  pins = computed<MapPin[]>(() =>
    this.queue().map((job) => ({
      id: job.id,
      latitude: job.latitude,
      longitude: job.longitude,
      priority: job.priority,
    })),
  );

  constructor() {
    this.load();
  }

  load() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.requestService.queue({ page: 1, pageSize: PAGE_SIZE }).subscribe({
      next: (result) => {
        this.result.set(result);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message ?? 'โหลดคิวงานไม่สำเร็จ');
      },
    });
  }

  selectPin(id: number) {
    this.selectedId.set(id);
    document.getElementById(`job-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  acceptJob(id: number) {
    if (this.acceptingId() !== null) return;

    this.acceptingId.set(id);
    this.errorMessage.set('');

    this.requestService.accept(id).subscribe({
      next: () => {
        this.acceptingId.set(null);
        if (this.selectedId() === id) this.selectedId.set(null);

        // โหลดคิวใหม่แทนที่จะตัดแถวออกเอง เผื่อมีงานใหม่เข้ามาระหว่างนี้ด้วย
        this.load();
      },
      error: (err) => {
        this.acceptingId.set(null);

        // 409 = ช่างอีกคนชิงรับไปก่อนระหว่างที่เราเปิดหน้าค้างไว้
        // โหลดคิวใหม่เพื่อให้หน้าจอตรงกับความจริง ไม่งั้นจะกดซ้ำใบที่หายไปแล้วไปเรื่อย ๆ
        this.errorMessage.set(err?.error?.message ?? 'รับงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');

        if (err?.status === 409) this.load();
      },
    });
  }
}
