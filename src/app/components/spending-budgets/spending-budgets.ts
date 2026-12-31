import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, Budget, SpendCategory } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

const CATEGORIES: { value: SpendCategory; label: string }[] = [
  { value: 'food', label: 'Food' },
  { value: 'transport', label: 'Transport' },
  { value: 'bills', label: 'Bills' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'health', label: 'Health' },
  { value: 'transfer', label: 'Transfers' },
  { value: 'other', label: 'Other' },
];

@Component({
  selector: 'app-spending-budgets',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './spending-budgets.html',
  styleUrl: './spending-budgets.css',
})
export class SpendingBudgets implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/insights';
  readonly categories = CATEGORIES;

  readonly since = signal<string | null>(null);
  readonly totals = signal<Record<SpendCategory, number> | null>(null);
  readonly trend = signal<Record<string, Record<string, number>>>({});
  readonly budgets = signal<Budget[]>([]);

  readonly budgetCategory = signal<SpendCategory>('food');
  readonly budgetLimit = signal<number | null>(null);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // Categories sorted by amount spent, each with a bar width.
  readonly spendRows = computed(() => {
    const t = this.totals();
    if (!t) return [];
    const rows = CATEGORIES.map((c) => ({ ...c, amount: t[c.value] ?? 0 })).sort(
      (a, b) => b.amount - a.amount,
    );
    const max = Math.max(1, ...rows.map((r) => r.amount));
    return rows.map((r) => ({ ...r, percent: Math.round((r.amount / max) * 100) }));
  });

  readonly totalSpent = computed(() => this.spendRows().reduce((sum, r) => sum + r.amount, 0));

  // One row per month, oldest first. The keys are month strings from the server.
  readonly trendRows = computed(() =>
    Object.keys(this.trend())
      .sort()
      .map((month) => ({
        month,
        total: Object.values(this.trend()[month]).reduce((sum, v) => sum + v, 0),
      })),
  );

  readonly canSaveBudget = computed(() => this.budgetLimit() !== null && !this.busy());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .getSpending()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.since.set(res.since);
          this.totals.set(res.totals);
        },
        error: (err) => this.fail(err, 'Could not load your spending.'),
      });

    this.api
      .getTrend(6)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.trend.set(res.months),
        error: (err) => this.fail(err, 'Could not load your spending trend.'),
      });

    this.api
      .getBudgets()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.budgets.set(res.budgets),
        error: (err) => this.fail(err, 'Could not load your budgets.'),
      });
  }

  saveBudget(): void {
    const limit = this.budgetLimit();
    if (limit === null || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api
      .setBudget(this.budgetCategory(), limit)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.budgetLimit.set(null);
          this.notice.set('Budget saved.');
          this.load();
        },
        error: (err) => {
          this.busy.set(false);
          this.fail(err, 'The budget could not be saved.');
        },
      });
  }

  removeBudget(category: SpendCategory): void {
    if (this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api
      .removeBudget(category)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.notice.set('Budget removed.');
          this.load();
        },
        error: (err) => {
          this.busy.set(false);
          this.fail(err, 'The budget could not be removed.');
        },
      });
  }

  percent(b: Budget): number {
    return b.limit > 0 ? Math.min(100, Math.round((b.spent / b.limit) * 100)) : 0;
  }

  categoryLabel(value: SpendCategory): string {
    return CATEGORIES.find((c) => c.value === value)?.label ?? value;
  }

  categoryFrom(event: Event): void {
    this.budgetCategory.set((event.target as HTMLSelectElement).value as SpendCategory);
  }

  num(event: Event): number | null {
    const value = Number((event.target as HTMLInputElement).value);
    return value > 0 ? value : null;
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
