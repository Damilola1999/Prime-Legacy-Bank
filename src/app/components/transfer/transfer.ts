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

interface Recipient {
  name: string;
  accountNumber: string;
}

@Component({
  selector: 'app-transfer',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './transfer.html',
})
export class Transfer implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/transfer';

  readonly step = signal<Step>('form');
  readonly limits = signal<Limits | null>(null);
  readonly security = signal<SecuritySettings | null>(null);

  readonly accountNumber = signal('');
  readonly recipient = signal<Recipient | null>(null);
  readonly looking = signal(false);
  readonly amount = signal<number | null>(null);
  readonly narration = signal('');
  readonly pin = signal('');

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly budgetWarning = signal<string | null>(null);
  readonly result = signal<Transaction | null>(null);

  readonly needsPin = computed(() => this.security()?.hasPin === true);

  // Outgoing money is limited by what the account has left for today.
  readonly amountError = computed<string | null>(() => {
    const a = this.amount();
    const remaining = this.limits()?.dailyRemaining;
    if (a === null || remaining === undefined) return null;
    return a > remaining ? `You can send up to ${naira(remaining)} more today.` : null;
  });

  readonly canReview = computed(
    () =>
      this.recipient() !== null &&
      this.amount() !== null &&
      this.amountError() === null &&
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

  onAccount(event: Event): void {
    this.accountNumber.set(this.text(event));
    this.recipient.set(null);
  }

  find(): void {
    const number = this.accountNumber().trim();
    if (!number || this.looking()) return;

    this.looking.set(true);
    this.error.set(null);
    this.recipient.set(null);

    this.api
      .lookupAccount(number)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => {
          this.recipient.set(r);
          this.looking.set(false);
        },
        error: (err) => {
          this.looking.set(false);
          this.fail(err, 'No account found with that number.');
        },
      });
  }

  // Step 1: check the transfer budget, then show the confirm step.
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
        // The budget check is only a warning, so still let the user continue if it fails.
        error: () => this.step.set('confirm'),
      });
  }

  back(): void {
    this.step.set('form');
    this.budgetWarning.set(null);
  }

  // Step 2: send the transfer. The idempotency key stops a retry from sending twice.
  submit(): void {
    const r = this.recipient();
    const a = this.amount();
    if (!r || a === null || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);

    this.api
      .transfer({
        toAccount: r.accountNumber,
        amount: a,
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
          this.fail(err, 'The transfer could not be completed.');
        },
      });
  }

  again(): void {
    this.result.set(null);
    this.step.set('form');
    this.accountNumber.set('');
    this.recipient.set(null);
    this.amount.set(null);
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
