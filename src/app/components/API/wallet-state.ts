import { Injectable, signal } from '@angular/core';

// Holds the balance shown across pages. A payment updates it from the
// transaction's balanceAfter, so the dashboard shows the new balance.
@Injectable({ providedIn: 'root' })
export class WalletState {
  readonly balance = signal<number | null>(null);

  setBalance(value: number): void {
    this.balance.set(value);
  }
}
