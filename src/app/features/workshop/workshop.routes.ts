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
        (m) => m.FloodStatusFilterComponent,
      ),
  },
  {
    path: 'water-level-alert',
    loadComponent: () =>
      import('./components/water-level-alert/water-level-alert.component').then(
        (m) => m.WaterLevelAlertComponent,
      ),
  },
  {
    path: 'flood-api-checker',
    loadComponent: () =>
      import('./components/flood-api-checker/flood-api-checker.component').then(
        (m) => m.FloodApiCheckerComponent,
      ),
  },
  {
    path: 'reactive-form-demo',
    loadComponent: () =>
      import('./components/gis-station-form-demo/gis-station-form-demo.component').then(
        (m) => m.GisStationFormDemoComponent,
      ),
  },
];
