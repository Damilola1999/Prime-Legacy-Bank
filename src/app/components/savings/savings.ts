import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, SavingGoal } from '../API/api';
import { WalletState } from '../API/wallet-state';
import { HttpErrorsTs } from '../shared/http-errors';

type ActionState = { goalId: string; kind: 'deposit' | 'withdraw' };

@Component({
  selector: 'app-savings',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './savings.html',
  styleUrl: './savings.css',
})
export class Savings {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  readonly goals = signal<SavingGoal[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // New goal form
  readonly showNew = signal(false);
  readonly newName = signal('');
  readonly newTarget = signal<number | null>(null);
  readonly newLock = signal('');
  readonly creating = signal(false);

  // Deposit or withdraw for one goal at a time
  readonly action = signal<ActionState | null>(null);
  readonly actionAmount = signal<number | null>(null);
  readonly actionBusy = signal(false);

  readonly totalSaved = computed(() => this.goals().reduce((sum, g) => sum + g.saved, 0));
  readonly totalInterest = computed(() =>
    this.goals().reduce((sum, g) => sum + g.interestEarned, 0),
  );
  readonly canCreate = computed(() => this.newName().trim().length > 0 && !this.creating());

  readonly icons = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
    savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    kyc: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z',
    data: 'M5 12h3l2-6 4 12 2-6h3',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    plus: 'M12 5v14M5 12h14',
    close: 'M18 6 6 18M6 6l12 12',
  };

  readonly navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: this.icons.dashboard },
    { label: 'Transactions', path: '/transactions', icon: this.icons.transactions },
    { label: 'Savings', path: '/savings', icon: this.icons.savings },
    { label: 'Loans', path: '/loans', icon: this.icons.loans },
    { label: 'Bills', path: '/bills', icon: this.icons.bills },
    { label: 'KYC', path: '/kyc', icon: this.icons.kyc },
    { label: 'Data', path: '/data', icon: this.icons.data },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .getGoals()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.goals.set(res.goals);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.fail(err, 'Could not load your goals.');
        },
      });
  }

  toggleNew(): void {
    this.showNew.update((open) => !open);
    this.error.set(null);
  }

  createGoal(): void {
    if (!this.canCreate()) return;
    const target = this.newTarget();
    const lock = this.newLock();

    this.creating.set(true);
    this.error.set(null);

    this.api
      .createGoal({
        name: this.newName().trim(),
        targetAmount: target ?? undefined,
        lockUntil: lock ? new Date(lock).toISOString() : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.showNew.set(false);
          this.newName.set('');
          this.newTarget.set(null);
          this.newLock.set('');
          this.notice.set('Goal created.');
          this.load();
        },
        error: (err) => {
          this.creating.set(false);
          this.fail(err, 'Could not create the goal.');
        },
      });
  }

  // Opens the deposit or withdraw box for a goal. Clicking the same button again closes it.
  open(goalId: string, kind: 'deposit' | 'withdraw'): void {
    const current = this.action();
    if (current?.goalId === goalId && current.kind === kind) {
      this.action.set(null);
      return;
    }
    this.action.set({ goalId, kind });
    this.actionAmount.set(null);
    this.error.set(null);
  }

  submitAction(): void {
    const act = this.action();
    const amount = this.actionAmount();
    if (!act || amount === null || this.actionBusy()) return;

    const request =
      act.kind === 'deposit'
        ? this.api.depositToGoal(act.goalId, amount)
        : this.api.withdrawFromGoal(act.goalId, amount);

    this.actionBusy.set(true);
    this.error.set(null);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.actionBusy.set(false);
        this.action.set(null);
        this.wallet.setBalance(res.transaction.balanceAfter);
        this.notice.set(act.kind === 'deposit' ? 'Money saved.' : 'Money moved to your wallet.');
        this.load();
      },
      error: (err) => {
        this.actionBusy.set(false);
        this.fail(err, 'The transfer could not be completed.');
      },
    });
  }

  isOpen(goalId: string, kind: 'deposit' | 'withdraw'): boolean {
    const act = this.action();
    return act?.goalId === goalId && act.kind === kind;
  }

  // Locked while the lock date is in the future.
  isLocked(goal: SavingGoal): boolean {
    return !!goal.lockUntil && new Date(goal.lockUntil).getTime() > Date.now();
  }

  percent(goal: SavingGoal): number {
    if (!goal.target) return 0;
    return Math.min(100, Math.round((goal.saved / goal.target) * 100));
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement).value;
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
