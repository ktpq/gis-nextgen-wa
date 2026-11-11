import { Routes } from '@angular/router';

export const PARCEL_DELIVERY_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/parcel-delivery/parcel-delivery.component').then(
        (m) => m.ParcelDeliveryComponent
      ),
  },
];

