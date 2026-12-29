import { Routes } from '@angular/router';
import { authGuard } from './components/Auth/authGaurd/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'PrimeLegacyBank | Bank Smarter. Live Better.',
    loadComponent: () => import('./components/home/home').then((m) => m.Home),
  },
  {
    path: 'signup',
    title: 'Create your account | PrimeLegacyBank',
    loadComponent: () => import('./components/Auth/signIn/auth').then((m) => m.Auth),
  },
  {
    path: 'login',
    title: 'Log in | PrimeLegacyBank',
    loadComponent: () => import('./components/Auth/login/login').then((m) => m.Login),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password | PrimeLegacyBank',
    loadComponent: () =>
      import('./components/Auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'dashboard',
    title: 'Dashboard | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/user-dash/user-dash').then((m) => m.UserDash),
  },
  { path: '**', redirectTo: '' },
];
