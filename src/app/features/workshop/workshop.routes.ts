import { Routes } from '@angular/router';

export const WORKSHOP_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'flood-status-filter',
    pathMatch: 'full',
  },
  {
    path: 'flood-status-filter',
    loadComponent: () =>
      import('./components/flood-status-filter/flood-status-filter.component').then(
        (m) => m.FloodStatusFilterComponent
      ),
  },
  {
    path: 'water-level-alert',
    loadComponent: () =>
      import('./components/water-level-alert/water-level-alert.component').then(
        (m) => m.WaterLevelAlertComponent
      ),
  },
  {
    path: 'thaiwater-monitor',
    loadComponent: () =>
      import('./components/thaiwater-monitor/thaiwater-monitor.component').then(
        (m) => m.ThaiWaterMonitorComponent
      ),
  },
];
