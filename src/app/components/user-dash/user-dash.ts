import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  API,
  Limits,
  LoanOffer,
  SavingGoal,
  SecuritySettings,
  Transaction,
  User,
} from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { WalletState } from '../API/wallet-state';

const naira = (value: number | undefined | null): string =>
  typeof value === 'number' ? `₦${value.toLocaleString('en-NG')}` : '—';

@Component({
  selector: 'app-user-dash',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './user-dash.html',
  styleUrl: './user-dash.css',
})
export class UserDash implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  // ----- Data from the API ------
  readonly user = signal<User | null>(null);
  // Shared balance, updated after payments and on each dashboard load.
  readonly balance = this.wallet.balance;
  readonly limits = signal<Limits | null>(null);
  readonly transactions = signal<Transaction[]>([]);
  readonly goals = signal<SavingGoal[]>([]);
  readonly loanOffer = signal<LoanOffer | null>(null);
  readonly security = signal<SecuritySettings | null>(null);

  // ---- UI state -------
  readonly showBalance = signal(true);
  readonly adVisible = signal(true);
  readonly showTopUp = signal(false);
  readonly topUpAmount = signal<number | null>(null);
  readonly topUpBusy = signal(false);
  readonly message = signal<string | null>(null);

  // Checks the amount against the receive limits for the user's tier.
  readonly topUpError = computed<string | null>(() => {
    const amount = this.topUpAmount();
    const limits = this.limits();
    if (amount === null) return null;
    if (!limits) return 'Your limits are still loading.';
    // If the server did not send the range, skip this check. The server still checks the amount.
    if (!this.hasRange(limits)) return null;
    if (amount < limits.recieveMin) return `The minimum is ${naira(limits.recieveMin)}.`;
    if (amount > limits.recieveMax) return `The maximum is ${naira(limits.recieveMax)}.`;
    return null;
  });

  readonly limitHint = computed(() => {
    const limits = this.limits();
    if (!limits) return 'Loading your limits…';
    if (!this.hasRange(limits)) return 'Enter the amount to add.';
    return `Allowed: ${naira(limits.recieveMin)} to ${naira(limits.recieveMax)}`;
  });

  private hasRange(limits: Limits): boolean {
    return typeof limits.recieveMin === 'number' && typeof limits.recieveMax === 'number';
  }

  readonly canTopUp = computed(
    () => this.topUpAmount() !== null && this.topUpError() === null && !this.topUpBusy(),
  );

  readonly greeting = this.timeOfDay();

  readonly firstName = computed(() => this.user()?.name.split(' ')[0] ?? '');

  readonly initials = computed(() =>
    (this.user()?.name ?? '')
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toLowerCase(),
  );

  // Shows only the last 4 digits, e.g. •••• •••• 2432
  readonly maskedAccount = computed(() => {
    const number = this.user()?.accountNumber ?? '';
    return number ? `•••• •••• ${number.slice(-4)}` : '—';
  });

  readonly primaryGoal = computed(() => this.goals().find((g) => g.target) ?? null);

  readonly goalPercent = computed(() => {
    const goal = this.primaryGoal();
    if (!goal?.target) return 0;
    return Math.min(100, Math.round((goal.saved / goal.target) * 100));
  });

  readonly ringStyle = computed(
    () => `conic-gradient(#1f6bff ${this.goalPercent() * 3.6}deg, #e6edf9 0)`,
  );

  readonly totalInterest = computed(() =>
    this.goals().reduce((sum, goal) => sum + goal.interestEarned, 0),
  );

  // SVG path data for the icons used in the template
  readonly icons = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
    savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    kyc: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z',
    data: 'M5 12h3l2-6 4 12 2-6h3',
    send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z',
    add: 'M12 5v14M5 12h14',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    eye: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    eyeOff:
      'M2 2l20 20M10.6 6.1A10 10 0 0 1 12 6c7 0 11 6 11 6a18 18 0 0 1-2.2 2.9M6.6 6.6A18 18 0 0 0 1 12s4 7 11 7a10 10 0 0 0 5.4-1.6',
    copy: 'M9 9h11v11H9zM5 15V4h11',
    down: 'M12 5v14M6 13l6 6 6-6',
    up: 'M12 19V5M6 11l6-6 6 6',
    upgrade: 'M12 19V5M5 12l7-7 7 7',
    freeze: 'M12 2v20M2 12h20M5 5l14 14M19 5 5 19',
    pin: 'M12 11v4M8 11a4 4 0 0 1 8 0M6 15a6 6 0 0 1 12 0',
    chevron: 'M9 6l6 6-6 6',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  };

  // Quick links. The sidebar and the six tiles both use this list.
  readonly tiles = [
    {
      label: 'Transactions',
      hint: 'Full history and transfers',
      path: '/transactions',
      icon: this.icons.transactions,
    },
    { label: 'Savings', hint: 'Goals with interest', path: '/savings', icon: this.icons.savings },
    { label: 'Loans', hint: 'Offer, balance, schedule', path: '/loans', icon: this.icons.loans },
    { label: 'Bills', hint: 'Pay utilities and services', path: '/bills', icon: this.icons.bills },
    { label: 'KYC', hint: 'Verify to raise your limit', path: '/kyc', icon: this.icons.kyc },
    { label: 'Data', hint: 'Buy airtime and data', path: '/data', icon: this.icons.data },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    forkJoin({
      user: this.safe(this.api.getMe(), null),
      limits: this.safe(this.api.getLimits(), null),
      page: this.safe(this.api.getTransaction({ limit: 5 }), { transactions: [] as Transaction[] }),
      goals: this.safe(this.api.getGoals(), { goals: [] as SavingGoal[] }),
      loan: this.safe(this.api.getLoanOffer(), null),
      security: this.safe(this.api.getSecurity(), null),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((r) => {
        this.user.set(r.user);
        if (r.user) this.wallet.setBalance(r.user.balance);
        this.limits.set(r.limits);
        this.transactions.set(r.page.transactions);
        this.goals.set(r.goals.goals);
        this.loanOffer.set(r.loan);
        this.security.set(r.security);
      });
  }

  // One failed request should not blank the whole dashboard.
  // A 401 means the token is no longer valid, so log out.
  private safe<T, F>(source: Observable<T>, fallback: F): Observable<T | F> {
    return source.pipe(
      catchError((err: { status?: number }) => {
        if (err?.status === 401) this.logout();
        return of(fallback);
      }),
    );
  }

  toggleTopUp(): void {
    this.showTopUp.update((open) => !open);
    this.message.set(null);
  }

  onAmount(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.topUpAmount.set(value > 0 ? value : null);
  }

  // Test funding only. The server refuses this in production.
  // The amount is checked against the tier limits before the request is sent.
  addMoney(): void {
    const amount = this.topUpAmount();
    const error = this.topUpError();
    if (!amount || error) {
      this.message.set(error ?? 'Enter an amount greater than zero.');
      return;
    }
    this.topUpBusy.set(true);
    this.api
      .fundWallet(amount)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.topUpBusy.set(false);
          this.topUpAmount.set(null);
          this.showTopUp.set(false);
          this.message.set('Money added.');
          this.load();
        },
        error: (err) => {
          this.topUpBusy.set(false);
          this.message.set(HttpErrorsTs(err, 'Could not add money.'));
        },
      });
  }

  async copyAccount(): Promise<void> {
    const number = this.user()?.accountNumber;
    if (!number) return;
    try {
      await navigator.clipboard.writeText(number);
      this.message.set('Account number copied.');
    } catch {
      this.message.set('Could not copy the account number.');
    }
  }

  logout(): void {
    this.api.logout();
    this.router.navigateByUrl('/login');
  }

  private timeOfDay(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }
}
