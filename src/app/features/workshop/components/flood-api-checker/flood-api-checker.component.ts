import { Component, computed, effect, inject, signal } from '@angular/core';
import { DailyForecastCardComponent } from '../daily-forecast-card/daily-forecast-card.component';
import { FloodApiService, FloodPoint } from '../../services/flood-api.service';

export interface DailyItem {
  date: string;
  discharge: number;
}

@Component({
  selector: 'app-flood-api-checker',
  imports: [DailyForecastCardComponent],
  templateUrl: './flood-api-checker.component.html',
  styleUrl: './flood-api-checker.component.scss',
})
export class FloodApiCheckerComponent {
  protected readonly floodApi = inject(FloodApiService);

  readonly selectedPoint = signal<FloodPoint>(this.floodApi.locations[0]);
  readonly isLoading = signal<boolean>(false);
  readonly hasError = signal<boolean>(false);
  readonly forecastList = signal<DailyItem[]>([]);

  readonly maxDischarge = computed(() => {
    const list = this.forecastList();
    if (!list.length) return 0;
    return Math.max(...list.map((i) => i.discharge));
  });

  constructor() {
    effect(() => {
      const point = this.selectedPoint();
      this.fetchData(point.lat, point.lng);
    });
  }

  selectLocation(loc: FloodPoint): void {
    this.selectedPoint.set(loc);
  }

  private fetchData(lat: number, lng: number): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this.forecastList.set([]);

    this.floodApi.getFloodForecast(lat, lng).subscribe({
      next: (res) => {
        if (!res?.daily?.time || !res?.daily?.river_discharge) {
          this.hasError.set(true);
          this.isLoading.set(false);
          return;
        }
        const items: DailyItem[] = res.daily.time.map((date, idx) => ({
          date,
          discharge: res.daily.river_discharge[idx] ?? 0,
        }));
        this.forecastList.set(items);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('API Error:', err);
        this.hasError.set(true);
        this.isLoading.set(false);
      },
    });
  }
}
