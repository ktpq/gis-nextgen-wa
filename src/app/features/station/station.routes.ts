import { Routes } from '@angular/router';

export const STATION_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/station/station.component').then((m) => m.StationComponent),
  },
];

