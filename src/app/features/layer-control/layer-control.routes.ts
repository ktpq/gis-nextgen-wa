import { Routes } from '@angular/router';

export const LAYER_CONTROL_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./components/layer-control/layer-control').then((m) => m.LayerControl),
    }
]