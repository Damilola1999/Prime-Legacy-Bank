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

  {
    path: 'transactions',
    title: 'Transactions | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/transaction/transaction').then((m) => m.Transaction),
  },
  {
    path: 'data',
    title: 'Buy data | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/data-buy/data-buy').then((m) => m.DataBuy),
  },

  {
    path: 'savings',
    title: 'Savings | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/savings/savings').then((m) => m.Savings),
  },
  {
    path: 'loans',
    title: 'Loans | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/loan/loan').then((m) => m.Loan),
  },
  {
    path: 'transfer',
    title: 'Send money | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/transfer/transfer').then((m) => m.Transfer),
  },
  {
    path: 'withdraw',
    title: 'Withdraw | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/withdraw/withdraw').then((m) => m.Withdraw),
  },
  {
    path: 'bills',
    title: 'Bills | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/bills/bills').then((m) => m.Bills),
  },
  {
    path: 'kyc',
    title: 'KYC | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/kyc/kyc').then((m) => m.Kyc),
  },
  {
    path: 'security',
    title: 'Security | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/security/security').then((m) => m.Security),
  },
  {
    path: 'insights',
    title: 'Insights | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/spending-budgets/spending-budgets').then((m) => m.SpendingBudgets),
  },
  {
    path: 'admin/kyc',
    title: 'KYC review | PrimeLegacyBank',
    canActivate: [authGuard],
    loadComponent: () => import('./components/admin/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
