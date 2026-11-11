import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout';
import type { ReportFormComponent } from './features/water-reports/report-form/report-form.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/overview/overview.component').then(
            (module) => module.OverviewComponent,
          ),
      },
      {
        path: 'water-reports/new',
        loadComponent: () =>
          import('./features/water-reports/report-form/report-form.component').then(
            (module) => module.ReportFormComponent,
          ),
        canDeactivate: [(component: ReportFormComponent) => component.canDeactivate()],
      },
      {
        path: 'water-reports/:id/edit',
        loadComponent: () =>
          import('./features/water-reports/report-form/report-form.component').then(
            (module) => module.ReportFormComponent,
          ),
        canDeactivate: [(component: ReportFormComponent) => component.canDeactivate()],
      },
      {
        path: 'water-reports',
        loadComponent: () =>
          import('./features/water-reports/water-reports.component').then(
            (module) => module.WaterReportsComponent,
          ),
      },
      {
        path: 'map',
        loadComponent: () =>
          import('./features/map/map.component').then((module) => module.MapComponent),
      },
    ],
  },
];
