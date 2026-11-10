import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  MOCK_REQUESTS,
  MOCK_WEEKLY_CHART,
  PRIORITY_LABEL,
  Priority,
  isOverdue,
} from '../../../mock-data';
import { MapPlaceholder } from '../../shared/map-placeholder/map-placeholder';

/** ขนาดของกราฟในหน่วย viewBox */
const CHART = { width: 820, height: 260, padLeft: 38, padBottom: 34, padTop: 24 };

const LEGEND: Priority[] = ['Low', 'Medium', 'High', 'Critical'];

@Component({
  selector: 'app-dashboard',
  imports: [MapPlaceholder],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard {
  private router = inject(Router);

  private readonly requests = signal(MOCK_REQUESTS);

  readonly chart = CHART;
  readonly legend = LEGEND.map((p) => ({ key: p, label: PRIORITY_LABEL[p] }));

  kpi = computed(() => {
    const list = this.requests();
    const now = new Date();

    return {
      fresh: list.filter((r) => r.status === 'Submitted').length,
      working: list.filter((r) => r.status === 'InProgress').length,
      doneThisMonth: list.filter((r) => {
        if (!r.completedAt) return false;
        const done = new Date(r.completedAt);
        return done.getFullYear() === now.getFullYear() && done.getMonth() === now.getMonth();
      }).length,
      overdue: list.filter((r) => isOverdue(r, now)).length,
    };
  });

  /** คำร้องที่ยังไม่จบ = หมุดบนแผนที่ */
  openPins = computed(() =>
    this.requests()
      .filter((r) => r.status !== 'Completed' && r.status !== 'Cancelled')
      .map((r) => ({
        id: r.id,
        latitude: r.latitude,
        longitude: r.longitude,
        priority: r.priority,
      })),
  );

  /** แท่งกราฟ 8 สัปดาห์ คำนวณพิกัดเองเพื่อไม่ต้องเพิ่ม chart library */
  bars = computed(() => {
    const points = MOCK_WEEKLY_CHART;
    const top = Math.ceil(Math.max(...points.map((p) => p.value)) / 10) * 10;
    const plotH = CHART.height - CHART.padBottom - CHART.padTop;
    const slot = (CHART.width - CHART.padLeft) / points.length;
    const barW = Math.min(46, slot * 0.46);

    return points.map((point, i) => {
      const height = (point.value / top) * plotH;
      return {
        ...point,
        x: CHART.padLeft + slot * i + (slot - barW) / 2,
        y: CHART.padTop + (plotH - height),
        width: barW,
        height,
        labelX: CHART.padLeft + slot * i + slot / 2,
      };
    });
  });

  /** เส้นแกน Y พร้อมตัวเลขกำกับ */
  gridLines = computed(() => {
    const top = Math.ceil(Math.max(...MOCK_WEEKLY_CHART.map((p) => p.value)) / 10) * 10;
    const plotH = CHART.height - CHART.padBottom - CHART.padTop;
    const steps = top / 10;

    return Array.from({ length: steps + 1 }, (_, i) => ({
      value: i * 10,
      y: CHART.padTop + plotH - (i * 10 * plotH) / top,
    }));
  });

  openPin(id: number) {
    this.router.navigate(['/road-repair/admin/requests', id]);
  }
}
