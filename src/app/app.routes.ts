import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'parcel-delivery',
        pathMatch: 'full',
      },
      {
        path: 'map-viewer',
        loadChildren: () =>
          import('./features/map-viewer/map-viewer.routes').then((m) => m.MAP_VIEWER_ROUTES),
      },

      {
        path: 'workshop',
        loadChildren: () =>
          import('./features/workshop/workshop.routes').then((m) => m.WORKSHOP_ROUTES),
      },

      {
        path: 'parcel-delivery',
        loadChildren: () =>
          import('./features/parcel-delivery/parcel-delivery.routes').then((m) => m.PARCEL_DELIVERY_ROUTES
          ),
      },
    ],
  },
];
