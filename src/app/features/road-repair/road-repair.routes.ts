import { Routes } from '@angular/router';

/** หน้าจอของรอบ 2-4 ยังเป็นตัวยืนที่ชั่วคราว — จะเปลี่ยน loadComponent ทีละหน้า */
const comingSoon = () =>
  import('./components/shared/coming-soon/coming-soon').then((m) => m.ComingSoon);

export const ROAD_REPAIR_ROUTES: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // ── บัญชี ──────────────────────────────────────────
  {
    path: 'login',
    loadComponent: () => import('./components/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('./components/auth/register/register').then((m) => m.Register),
  },

  // ── ประชาชน ────────────────────────────────────────
  {
    path: 'citizen',
    loadComponent: () =>
      import('./components/layouts/citizen-layout/citizen-layout').then((m) => m.CitizenLayout),
    children: [
      { path: '', redirectTo: 'requests', pathMatch: 'full' },
      {
        path: 'report',
        loadComponent: () =>
          import('./components/citizen/report-issue/report-issue').then((m) => m.ReportIssue),
      },
      {
        path: 'requests',
        loadComponent: () =>
          import('./components/citizen/my-requests/my-requests').then((m) => m.MyRequests),
      },
      {
        path: 'requests/:id',
        loadComponent: () =>
          import('./components/citizen/request-detail/request-detail').then((m) => m.RequestDetail),
      },
    ],
  },

  // ── เจ้าหน้าที่ (แอดมิน) ─────────────────────────────
  {
    path: 'admin',
    loadComponent: () =>
      import('./components/layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: comingSoon },
      { path: 'requests', loadComponent: comingSoon },
      { path: 'requests/:id', loadComponent: comingSoon },
      { path: 'users', loadComponent: comingSoon },
    ],
  },

  // ── ช่าง ───────────────────────────────────────────
  {
    path: 'technician',
    loadComponent: () =>
      import('./components/layouts/technician-layout/technician-layout').then(
        (m) => m.TechnicianLayout,
      ),
    children: [
      { path: '', redirectTo: 'queue', pathMatch: 'full' },
      { path: 'queue', loadComponent: comingSoon },
      { path: 'jobs', loadComponent: comingSoon },
      { path: 'jobs/:id', loadComponent: comingSoon },
    ],
  },
];
