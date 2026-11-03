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
  // สำหรับ Workshop รอบถัดไป สามารถเพิ่ม Component Route ต่อด้านล่างได้เลย
];
