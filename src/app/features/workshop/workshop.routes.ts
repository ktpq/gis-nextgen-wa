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
    path: 'gis-map',
    loadComponent: () =>
      import('./components/gis-map/gis-map.component').then((m) => m.GisMapComponent),
  },
  {
    path: 'form-flood-report',
    loadComponent: () =>
      import('./components/form-flood-report/form-flood-report.component').then(
        (m) => m.FormFloodReportComponent,
      ),
  },
  {
    path: 'control-toc',
    loadComponent: () =>
      import('./components/control-toc/control-toc.component').then((m) => m.ControlTocComponent),
  },
  {
    path: 'learning',
    loadComponent: () =>
      import('./components/learning/learning.component').then((m) => m.LearningComponent),
  },
];
