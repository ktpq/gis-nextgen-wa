import { Component, computed, input } from '@angular/core';
import { PRIORITY_LABEL, Priority } from '../../../mock-data';

/** จำนวนแท่งของไอคอนตามระดับความสำคัญ — ใช้แทนการสื่อด้วยสีอย่างเดียว */
const BAR_COUNT: Record<Priority | 'unset', number> = {
  unset: 0,
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
};

@Component({
  selector: 'app-priority-badge',
  templateUrl: './priority-badge.html',
  styleUrl: './priority-badge.scss',
})
export class PriorityBadge {
  priority = input.required<Priority | null>();

  key = computed<Priority | 'unset'>(() => this.priority() ?? 'unset');
  label = computed(() => PRIORITY_LABEL[this.key()]);
  /** ความสูงของแท่งทั้ง 4 — แท่งที่เกินระดับจะจางลง */
  bars = computed(() => {
    const active = BAR_COUNT[this.key()];
    return [1, 2, 3, 4].map((n) => ({ n, height: 3 + n * 2.5, on: n <= active }));
  });
}
