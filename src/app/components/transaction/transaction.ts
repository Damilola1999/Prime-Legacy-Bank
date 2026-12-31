import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, Transaction as Tx, TxType } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';

type filter = 'all' | TxType;

const PAGE_SIZE = 20;

@Component({
  selector: 'app-transaction',
  imports: [RouterLink, CurrencyPipe, DatePipe, TitleCasePipe],
  templateUrl: './transaction.html',
  styleUrl: './transaction.css',
})
export class Transaction implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  // ------Data -----
  readonly items = signal<Tx[]>([]);
  readonly page = signal(1);
  readonly hasMore = signal(false);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  // ------ UI -----
  readonly filter = signal<filter>('all');
  readonly search = signal('');
  readonly selected = signal<Tx | null>(null);

  readonly filters: { value: filter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'credit', label: 'Money in' },
    { value: 'debit', label: 'Money out' },
  ];

  // Search runs on the transactions already loaded.
  readonly visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.items();
    return this.items().filter((t) =>
      [t.naration, t.counterparty, t.reference, t.category].some((v) =>
        v?.toLowerCase().includes(q),
      ),
    );
  });

  // Group the visible list by day, keeping the order the API returned.
  readonly groups = computed(() => {
    const map = new Map<string, { day: string; first: string; items: Tx[] }>();
    for (const t of this.visible()) {
      const day = new Date(t.createdAt).toDateString();
      const group = map.get(day) ?? { day, first: t.createdAt, items: [] };
      group.items.push(t);
      map.set(day, group);
    }
    return [...map.values()];
  });

  readonly totalIn = computed(() =>
    this.visible()
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0),
  );

  readonly totalOut = computed(() =>
    this.visible()
      .filter((t) => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0),
  );

  readonly icons = {
    dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
    transactions: 'M7 4v16M7 20l-4-4M7 20l4-4M17 20V4M17 4l-4 4M17 4l4 4',
    savings: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    loans: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    bills: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    kyc: 'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6z',
    data: 'M5 12h3l2-6 4 12 2-6h3',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
    down: 'M12 5v14M6 13l6 6 6-6',
    up: 'M12 19V5M6 11l6-6 6 6',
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
    this.fetch(true);
  }

  // reset = true loads page 1 again (new filter, retry). false loads the next page.
  fetch(reset: boolean): void {
    if (this.loading()) return;
    const page = reset ? 1 : this.page() + 1;
    const current = this.filter();
    const type = current === 'all' ? undefined : current;

    this.loading.set(true);
    this.error.set(null);

    this.api
      .getTransaction({ page, limit: PAGE_SIZE, type })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.items.update((current) =>
            reset ? res.transactions : [...current, ...res.transactions],
          );
          this.page.set(page);
          this.hasMore.set(res.hasMore);
          this.total.set(res.total);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          if (err?.status === 401) {
            this.logout();
            return;
          }
          this.error.set(HttpErrorsTs(err, 'Could not load transactions'));
        },
      });
  }

  setFilter(value: filter): void {
    if (this.filter() === value) return;
    this.filter.set(value);
    this.selected.set(null);
    this.fetch(true);
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  select(t: Tx): void {
    this.selected.update((current) => (current?.id === t.id ? null : t));
  }

  // "transfer" -> "Transfer", "savings_deposit" -> "savings deposit"
  labelFor(category: string): string {
    const text = category.replace(/_/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  logout(): void {
    this.api.logout();
    this.router.navigateByUrl('/login');
  }
}
