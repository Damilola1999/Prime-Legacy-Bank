import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    // The dashboard reads the saved login token from localStorage, which only exist in the browser.
    path: 'dashboard',
    renderMode: RenderMode.Client,
  },
  {
    path: 'transactions',
    renderMode: RenderMode.Client,
  },

  {
    path: 'data',
    renderMode: RenderMode.Client,
  },

  {
    path: 'savings',
    renderMode: RenderMode.Client,
  },
  {
    path: 'loans',
    renderMode: RenderMode.Client,
  },

  { path: 'transfer', renderMode: RenderMode.Client },
  { path: 'withdraw', renderMode: RenderMode.Client },
  { path: 'bills', renderMode: RenderMode.Client },
  { path: 'kyc', renderMode: RenderMode.Client },
  { path: 'security', renderMode: RenderMode.Client },
  { path: 'insights', renderMode: RenderMode.Client },
  { path: 'admin/kyc', renderMode: RenderMode.Client },

  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
