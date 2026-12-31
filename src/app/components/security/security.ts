import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, AlertKind, SecurityAlert, SecuritySettings } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

const ALERT_LABELS: Record<AlertKind, string> = {
  new_device: 'New device signed in',
  transfer_unfamiliar: 'Transfer to an unfamiliar account',
  big_transfer: 'Large transfer',
  account_frozen: 'Account frozen',
  pin_changed: 'PIN changed',
  pin_failed: 'Wrong PIN entered',
  transfer_failed: 'Transfer failed',
};

@Component({
  selector: 'app-security',
  imports: [RouterLink, DatePipe],
  templateUrl: './security.html',
})
export class Security implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/security';

  readonly settings = signal<SecuritySettings | null>(null);
  readonly alerts = signal<SecurityAlert[]>([]);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  // PIN
  readonly newPin = signal('');
  readonly currentPin = signal('');
  // Freeze
  readonly unfreezePin = signal('');
  // Trusted recipients
  readonly recipientNumber = signal('');
  readonly recipientPin = signal('');

  readonly canSavePin = computed(
    () =>
      !this.busy() &&
      this.newPin().trim().length > 0 &&
      (this.settings()?.hasPin !== true || this.currentPin().trim().length > 0),
  );

  readonly canAddRecipient = computed(
    () => !this.busy() && this.recipientNumber().trim().length > 0,
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .getSecurity()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => this.settings.set(s),
        error: (err) => this.fail(err, 'Could not load your security settings.'),
      });

    this.api
      .getAlerts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.alerts.set(res.alerts),
        error: (err) => this.fail(err, 'Could not load your alerts.'),
      });
  }

  savePin(): void {
    if (!this.canSavePin()) return;
    const hasPin = this.settings()?.hasPin === true;

    this.start();
    this.api
      .setPin(this.newPin().trim(), hasPin ? this.currentPin().trim() : undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.newPin.set('');
          this.currentPin.set('');
          this.done(res.message);
        },
        error: (err) => this.failed(err, 'The PIN could not be saved.'),
      });
  }

  toggleFreeze(): void {
    const s = this.settings();
    if (!s || this.busy()) return;

    this.error.set(null);
    this.notice.set(null);

    if (s.frozen) {
      this.start();
      this.api
        .unfreezeAccount(s.hasPin ? this.unfreezePin().trim() : undefined)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.unfreezePin.set('');
            this.done('Your account is active again.');
          },
          error: (err) => this.failed(err, 'The account could not be unfrozen.'),
        });
      return;
    }

    if (
      !window.confirm(
        'Freeze your account? You will not be able to send money until you unfreeze it.',
      )
    ) {
      return;
    }

    this.start();
    this.api
      .freezeAccount()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.done('Your account is frozen.'),
        error: (err) => this.failed(err, 'The account could not be frozen.'),
      });
  }

  addRecipient(): void {
    if (!this.canAddRecipient()) return;
    const hasPin = this.settings()?.hasPin === true;

    this.start();
    this.api
      .addTrustedRecipient(
        this.recipientNumber().trim(),
        hasPin ? this.recipientPin().trim() : undefined,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.recipientNumber.set('');
          this.recipientPin.set('');
          this.done(`Added ${res.added} as a trusted recipient.`);
        },
        error: (err) => this.failed(err, 'The recipient could not be added.'),
      });
  }

  removeRecipient(accountNumber: string): void {
    if (this.busy()) return;

    this.start();
    this.api
      .removeTrustedRecipient(accountNumber)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.done(`Removed ${res.removed}.`),
        error: (err) => this.failed(err, 'The recipient could not be removed.'),
      });
  }

  alertLabel(kind: AlertKind): string {
    return ALERT_LABELS[kind];
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  private start(): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
  }

  private done(message: string): void {
    this.busy.set(false);
    this.notice.set(message);
    this.load();
  }

  private failed(err: { status?: number }, fallback: string): void {
    this.busy.set(false);
    this.fail(err, fallback);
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
