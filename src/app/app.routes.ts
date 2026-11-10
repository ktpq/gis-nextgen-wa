import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'map-viewer',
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
    ],
  },
  {
    path: 'layer-control',
    loadChildren: () =>
      import('./features/layer-control/layer-control.routes').then((m) => m.LAYER_CONTROL_ROUTES),
  },
  {
    path: 'form-control',
    loadChildren: () =>
      import('./features/form-control/form-control.routes').then((m) => m.FORM_CONTROL_ROUTES),
  },
  {
    path: 'road-repair',
    loadChildren: () =>
      import('./features/road-repair/road-repair.routes').then((m) => m.ROAD_REPAIR_ROUTES),
  },
];
