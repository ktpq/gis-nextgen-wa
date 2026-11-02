import { Routes } from '@angular/router';

export const MAP_VIEWER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/map-viewer/map-viewer.component').then((m) => m.MapViewerComponent),
  },
];
