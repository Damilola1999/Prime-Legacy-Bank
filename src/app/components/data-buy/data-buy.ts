import { Component, DestroyRef, computed, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, DataPlan, Network, Transaction as Tx } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { WalletState } from '../API/wallet-state';

type Service = 'airtime' | 'data';

const NETWORKS: Network[] = ['MTN', 'AIRTEL', 'GLO', '9MOBILE'];
const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000];
const PHONE_PATTERN = /^0\d{10}$/; // 11 digits, starting with 0

@Component({
  selector: 'app-data-buy',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './data-buy.html',
  styleUrl: './data-buy.css',
})
export class DataBuy {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  private wallet = inject(WalletState);

  readonly networks = NETWORKS;
  readonly quickAmounts = QUICK_AMOUNTS;

  // ------ Form ----
  readonly service = signal<Service>('airtime');
  readonly phone = signal('');
  readonly network = signal<Network>('MTN');
  readonly amount = signal<number | null>(null);
  readonly planCode = signal<string | null>(null);

  // ------ Data------
  readonly plans = signal<DataPlan[]>([]);
  readonly plansLoading = signal(false);
  readonly recent = signal<Tx[]>([]);

  // ----- Flow ----
  readonly confirming = signal(false);
  readonly busy = signal(false);
  readonly budgetWarning = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly success = signal<Tx | null>(null);

  readonly icons = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
    savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    kyc: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z',
    data: 'M5 12h3l2-6 4 12 2-6h3',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    check: 'M20 6 9 17l-5-5',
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

  // ----- Validation ------
  readonly phoneError = computed<string | null>(() => {
    const p = this.phone();
    if (p.length < 11) return null; // still typing
    return PHONE_PATTERN.test(p) ? null : 'Enter an 11-digit number starting with 0.';
  });

  readonly amountError = computed<string | null>(() => {
    const a = this.amount();
    if (this.service() !== 'airtime' || a === null) return null;
    if (a < 50) return 'The minimum is ₦50.';
    if (a > 50000) return 'The maximum is ₦50,000.';
    return null;
  });

  // ------ Derived values ----
  readonly visiblePlans = computed(() => this.plans().filter((p) => p.network === this.network()));

  readonly selectedPlan = computed(
    () => this.plans().find((p) => p.code === this.planCode()) ?? null,
  );

  readonly payAmount = computed<number | null>(() =>
    this.service() === 'airtime' ? this.amount() : (this.selectedPlan()?.price ?? null),
  );

  readonly canReview = computed(() => {
    if (this.busy() || !PHONE_PATTERN.test(this.phone())) return false;
    if (this.service() === 'airtime') return this.amount() !== null && this.amountError() === null;
    return this.planCode() !== null;
  });

  ngOnInit(): void {
    //Called after the constructor, initializing input properties, and the first call to ngOnChanges.
    //Add 'implements OnInit' to the class.
    this.loadPlans();
    this.loadRecent();
  }

  loadPlans(): void {
    this.plansLoading.set(true);
    this.api
      .getDataPlans()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (res) => {
        this.plans.set(res.plans);
        this.plansLoading.set(false);
      },
      error: (err) => {
        this.plansLoading.set(false);
        this.fail(err, 'Could not load data plans');
      },
    });
  }

  // Shows the last airtime and data payments from the transaction history.
  loadRecent(): void {
    this.api
      .getTransaction({ limit: 20 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) =>
          this.recent.set(
            page.transactions
              .filter((t) => t.category === 'airtime' || t.category === 'data')
              .slice(0, 5),
          ),
        error: () => this.recent.set([]),
      });
  }

  setService(value: Service): void {
    this.service.set(value);
    this.error.set(null);
    this.budgetWarning.set(null);
    this.confirming.set(false);
  }

  setNetwork(value: Network): void {
    this.network.set(value);
    this.planCode.set(null); // a plan from another network is no longer valid
  }

  onPhone(event: Event): void{
    const digit = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 11);
    this.phone.set(digit);
  }

  onAmount(event: Event): void{
    const value = Number((event.target as HTMLInputElement).value);
    this.amount.set(value > 0 ? value : null);
  }

  pickQuick(value: number): void {
    this.amount.set(value);
  }

  pickPlan(code: string): void {
    this.planCode.set(code);
  }



  // Step 1: check the bills budget, then show the confirm box
  review(): void{
    const amount = this.payAmount();
    if (!this.canReview() || amount === null) return;

    this.error.set(null);
    this.budgetWarning.set(null);

    this.api.checkBudget('bills', amount)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (check) => {
        this.budgetWarning.set(
          check.overBudget ? (check.message ?? 'This payment goes over your bills budget.') : null,
        );
        this.confirming.set(true);
      },
      // The budget check is only a warning, so still let the user continue if it fails.
      error: () => this.confirming.set(true),
    });
  }



  cancel(): void {
    this.confirming.set(false);
    this.budgetWarning.set(null);
  }

  // Step 2: send the payment. The key stops a retry from paying twice.
  submit(): void {
    if (this.busy() || !this.canReview()) return;

    const idempotencyKey = crypto.randomUUID();
    const phone = this.phone();
    this.busy.set(true);
    this.error.set(null);

    // canReview() guarantees these values are set.
    const request =
      this.service() === 'airtime'
        ? this.api.buyAirtime({
            phone,
            network: this.network(),
            amount: this.amount() ?? 0,
            idempotencyKey,
          })
        : this.api.buyData({ phone, planCode: this.planCode() ?? '', idempotencyKey });

    request
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.confirming.set(false);
          this.success.set(res.transaction);
          // Update the shown balance from the purchase response.
          this.wallet.setBalance(res.transaction.balanceAfter);
          this.loadRecent();
        },
        error: (err) => {
          this.busy.set(false);
          this.fail(err, 'Payment failed. Please try again.');
        },
      });
  }

  newPayment(): void {
    this.success.set(null);
    this.phone.set('');
    this.amount.set(null);
    this.planCode.set(null);
    this.confirming.set(false);
    this.budgetWarning.set(null);
    this.error.set(null);
  }

  // A 401 means the session has ended, so log out. Otherwise show the server's message.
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
