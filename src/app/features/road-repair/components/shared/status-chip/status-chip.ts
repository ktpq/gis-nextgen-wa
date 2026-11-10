import { Component, computed, input } from '@angular/core';
import { DisplayStatus, STATUS_LABEL } from '../../../mock-data';

@Component({
  selector: 'app-status-chip',
  templateUrl: './status-chip.html',
  styleUrl: './status-chip.scss',
})
export class StatusChip {
  status = input.required<DisplayStatus>();
  label = computed(() => STATUS_LABEL[this.status()]);
}
