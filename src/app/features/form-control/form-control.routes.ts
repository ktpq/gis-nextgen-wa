import { Routes } from '@angular/router';

export const FORM_CONTROL_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./components/form-control/form-control').then((m) => m.FormControl),
    }
]