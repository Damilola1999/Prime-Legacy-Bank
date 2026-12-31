import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, Limits, SecuritySettings, Transaction } from '../API/api';
import { WalletState } from '../API/wallet-state';
import { HttpErrorsTs } from '../shared/http-errors';
import { naira } from '../shared/money';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

type Step = 'form' | 'confirm';

@Component({
  selector: 'app-withdraw',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './withdraw.html',
})
export class Withdraw implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/withdraw';

  readonly step = signal<Step>('form');
  readonly limits = signal<Limits | null>(null);
  readonly security = signal<SecuritySettings | null>(null);

  readonly amount = signal<number | null>(null);
  readonly bank = signal('');
  readonly accountNumber = signal('');
  readonly accountName = signal('');
  readonly narration = signal('');
  readonly pin = signal('');

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly budgetWarning = signal<string | null>(null);
  readonly result = signal<Transaction | null>(null);

  readonly needsPin = computed(() => this.security()?.hasPin === true);

  readonly amountError = computed<string | null>(() => {
    const a = this.amount();
    const remaining = this.limits()?.dailyRemaining;
    if (a === null || remaining === undefined) return null;
    return a > remaining ? `You can withdraw up to ${naira(remaining)} more today.` : null;
  });

  readonly bankDetailsFilled = computed(
    () =>
      this.bank().trim().length > 0 &&
      this.accountNumber().trim().length > 0 &&
      this.accountName().trim().length > 0,
  );

  readonly canReview = computed(
    () =>
      this.amount() !== null &&
      this.amountError() === null &&
      this.bankDetailsFilled() &&
      (!this.needsPin() || this.pin().length > 0),
  );

  ngOnInit(): void {
    this.api
      .getLimits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (l) => this.limits.set(l),
        error: (err) => this.fail(err, 'Could not load your limits.'),
      });

    this.api
      .getSecurity()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => this.security.set(s),
        error: (err) => this.fail(err, 'Could not load your security settings.'),
      });
  }

  review(): void {
    const a = this.amount();
    if (!this.canReview() || a === null) return;

    this.error.set(null);
    this.budgetWarning.set(null);

    this.api
      .checkBudget('transfer', a)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (check) => {
          this.budgetWarning.set(
            check.overBudget ? (check.message ?? 'This goes over your transfer budget.') : null,
          );
          this.step.set('confirm');
        },
        error: () => this.step.set('confirm'),
      });
  }

  back(): void {
    this.step.set('form');
    this.budgetWarning.set(null);
  }

  submit(): void {
    const a = this.amount();
    if (a === null || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);

    this.api
      .withdraw({
        amount: a,
        bank: this.bank().trim(),
        accountNumber: this.accountNumber().trim(),
        accountName: this.accountName().trim(),
        narration: this.narration().trim() || undefined,
        idempotencyKey: crypto.randomUUID(),
        pin: this.needsPin() ? this.pin() : undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.result.set(res.transaction);
          this.wallet.setBalance(res.transaction.balanceAfter);
          this.api
            .getLimits()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((l) => this.limits.set(l));
        },
        error: (err) => {
          this.busy.set(false);
          this.fail(err, 'The withdrawal could not be completed.');
        },
      });
  }

  again(): void {
    this.result.set(null);
    this.step.set('form');
    this.amount.set(null);
    this.bank.set('');
    this.accountNumber.set('');
    this.accountName.set('');
    this.narration.set('');
    this.pin.set('');
    this.budgetWarning.set(null);
    this.error.set(null);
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
