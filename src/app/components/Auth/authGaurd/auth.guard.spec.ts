import { TestBed } from '@angular/core/testing';
import { UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { API } from '../../API/api';

describe('authGuard', () => {
  function runGuard(loggedIn: boolean): boolean | UrlTree {
    TestBed.configureTestingModule({
      providers: [{ provide: API, useValue: { isLoggedIn: () => loggedIn } }],
    });
    return TestBed.runInInjectionContext(() => authGuard({} as never, {} as never)) as
      | boolean
      | UrlTree;
  }

  it('allows access when the user is logged in', () => {
    expect(runGuard(true)).toBe(true);
  });

  it('redirects to /login when the user is logged out', () => {
    const result = runGuard(false) as UrlTree;
    expect(result.toString()).toBe('/login');
  });
});
