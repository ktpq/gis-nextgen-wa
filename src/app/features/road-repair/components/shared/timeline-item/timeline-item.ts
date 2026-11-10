import { Component, input } from '@angular/core';

@Component({
  selector: 'app-timeline-item',
  templateUrl: './timeline-item.html',
  styleUrl: './timeline-item.scss',
  host: {
    '[attr.data-state]': 'state()',
    '[class.is-last]': 'last()',
  },
})
export class TimelineItem {
  title = input.required<string>();
  /** 'สมศรี รักถิ่น · ผู้แจ้ง' */
  actor = input('');
  /** '8 พ.ย. 2569 · 09:12 น.' */
  time = input('');
  note = input('');
  state = input<'done' | 'current' | 'upcoming'>('upcoming');
  last = input(false);
}
