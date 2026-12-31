import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { SpendingBudgets } from './spending-budgets';

describe('SpendingBudgets', () => {
  let fixture: ComponentFixture<SpendingBudgets>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpendingBudgets],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(SpendingBudgets);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
