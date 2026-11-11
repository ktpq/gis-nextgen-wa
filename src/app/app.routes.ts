import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'water-reports' },
      {
        path: 'water-reports',
        loadComponent: () =>
          import('./features/water-reports/water-reports.component').then(
            (module) => module.WaterReportsComponent,
          ),
      },
    ],
  },
];
