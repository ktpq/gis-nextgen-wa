import { Component, OnInit, inject } from '@angular/core';
import { StationService } from '../../services';

@Component({
  selector: 'app-station',
  templateUrl: './station.component.html',
  styleUrl: './station.component.scss',
})
export class StationComponent implements OnInit {
  private readonly stationService = inject(StationService);

  // ผูกกับ Signal จาก Service โดยตรง
  readonly stations = this.stationService.stations;
  readonly loading = this.stationService.loading;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.stationService.loadStations();
  }
}
