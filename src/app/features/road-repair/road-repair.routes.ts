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
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./components/admin/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'requests',
        loadComponent: () =>
          import('./components/admin/request-list/request-list').then((m) => m.RequestList),
      },
      {
        path: 'requests/:id',
        loadComponent: () =>
          import('./components/admin/request-review/request-review').then((m) => m.RequestReview),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./components/admin/user-accounts/user-accounts').then((m) => m.UserAccounts),
      },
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
