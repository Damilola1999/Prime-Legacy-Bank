import { TestBed } from '@angular/core/testing';

import { WalletState } from './wallet-state';

describe('WalletState', () => {
  let state: WalletState;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    state = TestBed.inject(WalletState);
  });

  it('starts with no balance', () => {
    expect(state.balance()).toBeNull();
  });

  it('stores a new balance', () => {
    state.setBalance(12500);
    expect(state.balance()).toBe(12500);
  });
});
