import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, Budget, Transaction } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

@Component({
  selector: 'app-bills',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './bills.html',
})
export class Bills implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/bills';

  readonly budget = signal<Budget | null>(null);
  readonly recent = signal<Transaction[]>([]);
  readonly error = signal<string | null>(null);

  readonly budgetPercent = computed(() => {
    const b = this.budget();
    if (!b || b.limit <= 0) return 0;
    return Math.min(100, Math.round((b.spent / b.limit) * 100));
  });

  ngOnInit(): void {
    this.api
      .getBudgets()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.budget.set(res.budgets.find((b) => b.category === 'bills') ?? null),
        error: (err) => this.fail(err, 'Could not load your bills budget.'),
      });

    this.api
      .getTransaction({ limit: 50 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) =>
          this.recent.set(
            page.transactions
              .filter((t) => t.category === 'airtime' || t.category === 'data')
              .slice(0, 8),
          ),
        error: (err) => this.fail(err, 'Could not load your bill payments.'),
      });
  }

  private fail(err: { status?: number }, fallback: string): void {
    if (err?.status === 401) {
      this.logout();
      return;
    }
    this.error.set(HttpErrorsTs(err, fallback));
  }

  logout(): void {
    this.api.logout();
    this.router.navigateByUrl('/login');
  }
}
