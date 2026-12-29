import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

const API_BASE = environment.backendUrl;
const TOKEN_KEY = environment.tokenKey;

// --------------- Shared types ------------

export type Network = 'MTN' | 'AIRTEL' | 'GLO' | '9MOBILE';
export type SpendCategory =
  'food' | 'transport' | 'bills' | 'shopping' | 'health' | 'transfer' | 'other';
export type DocType = 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE' | 'VOTERS_CARD' | 'UTILITY_BILL';
export type TxStatus = 'credit' | 'debit';
export type TxType = 'credit' | 'debit';
export type TxCategory =
  | 'transfer'
  | 'withdrawal'
  | 'deposit'
  | 'airtime'
  | 'data'
  | 'loan'
  | 'loan_repayment'
  | 'savings_deposit'
  | 'savings_withdrawal';

export type AlertKind =
  | 'new_device'
  | 'transfer_unfamiliar'
  | 'big_transfer'
  | 'account_frozen'
  | 'pin_changed'
  | 'pin_failed'
  | 'transfer_failed';

// All money values are in naira (the server converts from kobo).

export interface User {
  name: string;
  email: string;
  accountNumber: string;
  balance: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Transaction {
  id: string;
  type: TxType;
  category: TxCategory;
  amount: number;
  balanceAfter: number;
  reference: string;
  counterparty: string | null;
  naration: string;
  status: TxStatus;
  createdAt: string;
}

export interface TransactionPage {
  transactions: Transaction[];
  page: number;
  limit?: number;
  hasMore: boolean;
  total: number;
}

export interface TransactionResponse {
  transaction: Transaction;
}

export interface Limits {
  tier: 1 | 2 | 3;
  dailyOutLimit: number;
  dailyUsed: number;
  dailyRemaining: number;
  recieveMin: number;
  recieveMax: number;
  maxLoan: number;
}

export interface SchedulaRow {
  no: number;
  date: string;
  instalment: number;
  interest: number;
  principal: number;
  balanceAfter: number;
}

export interface Loan {
  id: string;
  principal: number;
  totalDue: number;
  balance: number;
  paymentDay: number;
  termMonths: number;
  status: 'active' | 'repaid';
  dueDate: string;
}

export interface LoanOffer {
  eligible: boolean;
  limit: number;
  reason: string | null;
  factors: Record<string, unknown> | null;
}

export interface SavingGoal {
  id: string;
  name: string;
  saved: number;
  interestEarned: number;
  target: number | null;
  lockUntil: string | null;
}

export interface SecuritySettings {
  hasPin: boolean;
  frozen: boolean;
  trustedRecipients: string[];
}

export interface SecurityAlert {
  id: string;
  kind: AlertKind;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Budget {
  category: SpendCategory;
  limit: number;
  spent: number;
  remaining: number;
}

export interface BudgetCheck {
  hasBudget: boolean;
  overBudget: boolean;
  message: string | null;
  spent?: number;
  limit?: number;
  percentAfter: number;
}

export interface KycDocument {
  _id: string;
  user: string;
  docType: DocType;
  idLast4: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updateAt: string;
}

export interface DataPlan {
  code: string;
  network: Network;
  name: string;
  price: number;
}

@Injectable({
  providedIn: 'root',
})
export class API {
  private http = inject(HttpClient);

  // ======= Auth (public)=======

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_BASE}/auth/register`, { name, email, password })
      .pipe(tap((res) => localStorage.setItem(TOKEN_KEY, res.token)));
  }

  login(email: string, password: string, deviceId?: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_BASE}/auth/login`, { email, password, deviceId })
      .pipe(tap((res) => localStorage.setItem(TOKEN_KEY, res.token)));
  }

  // Assumed endpoint. Confirm the path and response with the backend.
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_BASE}/auth/forgot-password`, { email });
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  // ==== Wallet =====

  getMe(): Observable<User> {
    return this.http.get<User>(`${API_BASE}/wallet/me`, this.auth());
  }

  getLimits(): Observable<Limits> {
    return this.http.get<Limits>(`${API_BASE}/wallet/limits`, this.auth());
  }

  lookupAccount(accountNumber: string): Observable<{ name: string; accountNumber: string }> {
    return this.http.get<{ name: string; accountNumber: string }>(
      `${API_BASE}/wallet/lookup/${accountNumber}`,
      this.auth(),
    );
  }

  transfer(body: {
    toAccount: string;
    amount: number;
    narration?: string;
    idempotencyKey?: string;
    pin?: string;
  }): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(`${API_BASE}/wallet/transfer`, body, this.auth());
  }

  withdraw(body: {
    amount: number;
    bank: string;
    accountNumber: string;
    accountName: string;
    narration?: string;
    idempotencyKey?: string;
    pin?: string;
  }): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(`${API_BASE}/wallet/withdraw`, body, this.auth());
  }

  // Test funding. The server refuses this in production.
  fundWallet(amount: number): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(`${API_BASE}/wallet/fund`, { amount }, this.auth());
  }

  // limit is 1 to 50, default 10
  getTransaction(
    query: { page?: number; limit?: number; type?: TxType } = {},
  ): Observable<TransactionPage> {
    return this.http.get<TransactionPage>(`${API_BASE}/wallet/transactions`, {
      ...this.auth(),
      params: this.toParams(query),
    });
  }

  // ====== Bills ====
  getDataPlans(): Observable<{ plans: DataPlan[] }> {
    return this.http.get<{ plans: DataPlan[] }>(`${API_BASE}/bills/data-plans`, this.auth());
  }

  buyAirtime(body: {
    phone: string; // 11 digits starting with 0, e.g 08012345678
    network: Network;
    amount: number; // 50 to 50,000
    idempotencyKey?: string;
  }): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(`${API_BASE}/bills/airtime`, body, this.auth());
  }

  buyData(body: {
    phone: string;
    planCode: string;
    idempotencyKey?: string;
  }): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(`${API_BASE}/bills/data`, body, this.auth());
  }

  // ===== Loans ====
  getLoanOffer(): Observable<LoanOffer> {
    return this.http.get<LoanOffer>(`${API_BASE}/loans/offer`, this.auth());
  }

  getLoans(): Observable<{ loans: Loan[] }> {
    return this.http.get<{ loans: Loan[] }>(`${API_BASE}/loans`, this.auth());
  }

  applyForLoan(body: {
    amount: number;
    termMonths: 1 | 3 | 6;
    paymentDay: number; // 1 to 28
  }): Observable<{ loanId: string; totalDue: number; dueDate: string; schedule: SchedulaRow[] }> {
    return this.http.post<{
      loanId: string;
      totalDue: number;
      dueDate: string;
      schedule: SchedulaRow[];
    }>(`${API_BASE}/loans/apply`, body, this.auth());
  }

  getLoanSchedule(loanId: string): Observable<{ schedule: SchedulaRow[] }> {
    return this.http.get<{ schedule: SchedulaRow[] }>(
      `${API_BASE}/loans/${loanId}/schedule`,
      this.auth(),
    );
  }

  getPayoffQuote(
    loanId: string,
  ): Observable<{ payoff: number; balance: number; interestOwed: number; dueDate: string }> {
    return this.http.get<{
      payoff: number;
      balance: number;
      interestOwed: number;
      dueDate: string;
    }>(`${API_BASE}/loans/${loanId}/payoff`, this.auth());
  }

  repayLoan(
    loanId: string,
    amount: number,
  ): Observable<{
    paid: number;
    outstanding: number;
    status: 'active' | 'repaid';
    transaction: Transaction;
  }> {
    return this.http.post<{
      paid: number;
      outstanding: number;
      status: 'active' | 'repaid';
      transaction: Transaction;
    }>(`${API_BASE}/loans/${loanId}/repay`, { amount }, this.auth());
  }

  // ===== Savings =====

  getGoals(): Observable<{ goals: SavingGoal[] }> {
    return this.http.get<{ goals: SavingGoal[] }>(`${API_BASE}/savings/goals`, this.auth());
  }

  createGoal(body: {
    name: string;
    targetAmount?: number;
    lockUntil?: string;
  }): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${API_BASE}/savings/goals`, body, this.auth());
  }

  depositToGoal(goalId: string, amount: number): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(
      `${API_BASE}/savings/goals/${goalId}/deposit`,
      { amount },
      this.auth(),
    );
  }

  withdrawFromGoal(goalId: string, amount: number): Observable<TransactionResponse> {
    return this.http.post<TransactionResponse>(
      `${API_BASE}/savings/goals/${goalId}/withdraw`,
      { amount },
      this.auth(),
    );
  }

  // ======== Security ======
  getSecurity(): Observable<SecuritySettings> {
    return this.http.get<SecuritySettings>(`${API_BASE}/security`, this.auth());
  }

  setPin(newPin: string, currentPin?: string): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(
      `${API_BASE}/security/pin`,
      { newPin, currentPin },
      this.auth(),
    );
  }

  freezeAccount(): Observable<{ frozen: true }> {
    return this.http.post<{ frozen: true }>(`${API_BASE}/security/freeze`, {}, this.auth());
  }

  unfreezeAccount(pin?: string): Observable<{ frozen: false }> {
    return this.http.post<{ frozen: false }>(`${API_BASE}/security/unfreeze`, { pin }, this.auth());
  }

  addTrustedRecipient(accountNumber: string, pin?: string): Observable<{ added: string }> {
    return this.http.post<{ added: string }>(
      `${API_BASE}/security/trusted-recipients`,
      { accountNumber, pin },
      this.auth(),
    );
  }

  removeTrustedRecipient(accountNumber: string): Observable<{ removed: string }> {
    return this.http.delete<{ removed: string }>(
      `${API_BASE}/security/trusted-recipients/${accountNumber}`,
      this.auth(),
    );
  }

  getAlerts(): Observable<{ alerts: SecurityAlert[] }> {
    return this.http.get<{ alerts: SecurityAlert[] }>(`${API_BASE}/security/alerts`, this.auth());
  }

  // ===== Insights and budgets =====

  getSpending(): Observable<{ since: string; totals: Record<SpendCategory, number> }> {
    return this.http.get<{ since: string; totals: Record<SpendCategory, number> }>(
      `${API_BASE}/insights/spending`,
      this.auth(),
    );
  }

  // months 1 to 12, default 6. Keys are month strings from the server.
  getTrend(months = 6): Observable<{ months: Record<string, Record<string, number>> }> {
    return this.http.get<{ months: Record<string, Record<string, number>> }>(
      `${API_BASE}/insights/trend`,
      {
        ...this.auth(),
        params: this.toParams({ months }),
      },
    );
  }

  getBudgets(): Observable<{ budgets: Budget[] }> {
    return this.http.get<{ budgets: Budget[] }>(`${API_BASE}/insights/budgets`, this.auth());
  }

  setBudget(
    category: SpendCategory,
    monthlyLimit: number,
  ): Observable<{ category: SpendCategory; limit: number }> {
    return this.http.put<{ category: SpendCategory; limit: number }>(
      `${API_BASE}/insights/budgets/${category}`,
      { monthlyLimit },
      this.auth(),
    );
  }

  removeBudget(category: SpendCategory): Observable<{ removed: SpendCategory }> {
    return this.http.delete<{ removed: SpendCategory }>(
      `${API_BASE}/insights/budgets/${category}`,
      this.auth(),
    );
  }

  // Call before the user confirms a payment
  checkBudget(category: SpendCategory, amount: number): Observable<BudgetCheck> {
    return this.http.post<BudgetCheck>(
      `${API_BASE}/insights/budget-check`,
      { category, amount },
      this.auth(),
    );
  }

  // ===== KYC (user side) ====
  submitKyc(body: {
    docType: DocType;
    idNumber?: string;
    fileKey: string;
  }): Observable<{ document: KycDocument }> {
    return this.http.post<{ document: KycDocument }>(
      `${API_BASE}/kyc/documents`,
      body,
      this.auth(),
    );
  }

  getKycDocuments(): Observable<{ tier: 1 | 2 | 3; documents: KycDocument[] }> {
    return this.http.get<{ tier: 1 | 2 | 3; documents: KycDocument[] }>(
      `${API_BASE}/kyc/documents`,
      this.auth(),
    );
  }
  // ===== KYC review (only for users whose role is "admin" in the database) =====

  getKycReview(
    status: 'pending' | 'approved' | 'rejected' = 'pending',
  ): Observable<{ documents: KycDocument[] }> {
    return this.http.get<{ documents: KycDocument[] }>(`${API_BASE}/kyc/review`, {
      ...this.auth(),
      params: this.toParams({ status }),
    });
  }

  approveKyc(docId: string): Observable<{ document: KycDocument; userTier: 1 | 2 | 3 }> {
    return this.http.post<{ document: KycDocument; userTier: 1 | 2 | 3 }>(
      `${API_BASE}/kyc/documents/${docId}/approve`,
      {},
      this.auth(),
    );
  }

  rejectKyc(
    docId: string,
    reason: string,
  ): Observable<{ document: KycDocument; userTier: 1 | 2 | 3 }> {
    return this.http.post<{ document: KycDocument; userTier: 1 | 2 | 3 }>(
      `${API_BASE}/kyc/documents/${docId}/reject`,
      { reason },
      this.auth(),
    );
  }

  // ======= Helpers ====
  private saveToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  private auth() {
    const token = localStorage.getItem(TOKEN_KEY) ?? '';
    return { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) };
  }

  private toParams(obj: object): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
