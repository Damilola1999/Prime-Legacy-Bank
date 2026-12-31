import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API, Loan as LoanRecord, LoanOffer, SchedulaRow } from '../API/api';
import { WalletState } from '../API/wallet-state';
import { HttpErrorsTs } from '../shared/http-errors';

type Term = 1 | 3 | 6;

interface Application {
  loanId: string;
  totalDue: number;
  dueDate: string;
  schedule: SchedulaRow[];
}

interface PayoffQuote {
  payoff: number;
  balance: number;
  interestOwed: number;
  dueDate: string;
}

const TERMS: Term[] = [1, 3, 6];

const naira = (value: number | null | undefined): string =>
  typeof value === 'number' ? `₦${value.toLocaleString('en-NG')}` : '—';

@Component({
  selector: 'app-loan',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './loan.html',
  styleUrl: './loan.css',
})
export class Loan implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  readonly terms = TERMS;

  readonly icons = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
    savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    kyc: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z',
    data: 'M5 12h3l2-6 4 12 2-6h3',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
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

  // ----- Data -----
  readonly offer = signal<LoanOffer | null>(null);
  readonly loans = signal<LoanRecord[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // ----- Apply form -----
  readonly amount = signal<number | null>(null);
  readonly term = signal<Term>(3);
  readonly paymentDay = signal<number | null>(1);
  readonly applying = signal(false);
  readonly application = signal<Application | null>(null);

  // ----- Schedules and repayment -----
  readonly openScheduleId = signal<string | null>(null);
  readonly schedules = signal<Record<string, SchedulaRow[]>>({});
  readonly repayId = signal<string | null>(null);
  readonly payoff = signal<PayoffQuote | null>(null);
  readonly repayAmount = signal<number | null>(null);
  readonly repaying = signal(false);

  readonly applyError = computed<string | null>(() => {
    const o = this.offer();
    const a = this.amount();
    const d = this.paymentDay();
    if (!o) return null;
    if (!o.eligible) return o.reason ?? 'You are not eligible for a loan right now.';
    if (a !== null && a > o.limit) return `The most you can borrow is ${naira(o.limit)}.`;
    if (d !== null && (d < 1 || d > 28)) return 'Payment day must be between 1 and 28.';
    return null;
  });

  readonly canApply = computed(
    () =>
      !!this.offer()?.eligible &&
      this.amount() !== null &&
      this.paymentDay() !== null &&
      this.applyError() === null &&
      !this.applying(),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    forkJoin({
      offer: this.api.getLoanOffer(),
      loans: this.api.getLoans(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.offer.set(r.offer);
          this.loans.set(r.loans.loans);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.fail(err, 'Could not load your loans.');
        },
      });
  }

  apply(): void {
    const amount = this.amount();
    const day = this.paymentDay();
    if (!this.canApply() || amount === null || day === null) return;

    this.applying.set(true);
    this.error.set(null);

    this.api
      .applyForLoan({ amount, termMonths: this.term(), paymentDay: day })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.applying.set(false);
          this.amount.set(null);
          this.application.set(res);
          this.notice.set('Loan approved. Your repayment schedule is shown below.');
          this.load();
        },
        error: (err) => {
          this.applying.set(false);
          this.fail(err, 'The loan could not be applied for.');
        },
      });
  }

  // Shows or hides the repayment schedule. The schedule is loaded once and kept.
  toggleSchedule(loanId: string): void {
    if (this.openScheduleId() === loanId) {
      this.openScheduleId.set(null);
      return;
    }
    this.openScheduleId.set(loanId);
    if (this.schedules()[loanId]) return;

    this.api
      .getLoanSchedule(loanId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.schedules.update((all) => ({ ...all, [loanId]: res.schedule })),
        error: (err) => this.fail(err, 'Could not load the schedule.'),
      });
  }

  openRepay(loan: LoanRecord): void {
    if (this.repayId() === loan.id) {
      this.repayId.set(null);
      return;
    }
    this.repayId.set(loan.id);
    this.payoff.set(null);
    this.repayAmount.set(null);
    this.error.set(null);

    this.api
      .getPayoffQuote(loan.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (quote) => this.payoff.set(quote),
        error: (err) => this.fail(err, 'Could not get the payoff amount.'),
      });
  }

  payInFull(): void {
    const quote = this.payoff();
    if (quote) this.pay(quote.payoff);
  }

  payPart(): void {
    const amount = this.repayAmount();
    if (amount !== null) this.pay(amount);
  }

  private pay(amount: number): void {
    const id = this.repayId();
    if (!id || this.repaying()) return;

    this.repaying.set(true);
    this.error.set(null);

    this.api
      .repayLoan(id, amount)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.repaying.set(false);
          this.repayId.set(null);
          this.wallet.setBalance(res.transaction.balanceAfter);
          this.notice.set(
            res.status === 'repaid'
              ? 'Loan fully repaid.'
              : `Payment made. ${naira(res.outstanding)} still owed.`,
          );
          this.load();
        },
        error: (err) => {
          this.repaying.set(false);
          this.fail(err, 'The payment could not be made.');
        },
      });
  }

  setTerm(value: Term): void {
    this.term.set(value);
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
