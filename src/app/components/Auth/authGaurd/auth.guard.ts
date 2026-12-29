import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { API } from '../../API/api';

// Sends visitors without a saved token to the login page
export const authGuard: CanActivateFn = () => {
  const api = inject(API);
  const router = inject(Router);
  return api.isLoggedIn() ? true : router.createUrlTree(['/login']);
};
