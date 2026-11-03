import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-daily-forecast-card',
  imports: [],
  templateUrl: './daily-forecast-card.component.html',
  styleUrl: './daily-forecast-card.component.scss',
})
export class DailyForecastCardComponent {
  readonly date = input.required<string>();
  readonly discharge = input.required<number>();
  readonly threshold = input.required<number>();

  readonly isWarning = computed(() => this.discharge() >= this.threshold());
}
