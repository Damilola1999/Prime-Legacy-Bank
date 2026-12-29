import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
// The dashboard reads the saved login token from localStorage, which only exist in the browser.
path: 'dashboard',
renderMode: RenderMode.Client,

  },
  
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
