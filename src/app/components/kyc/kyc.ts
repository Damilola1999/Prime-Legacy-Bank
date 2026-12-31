import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, DocType, KycDocument } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: 'NIN', label: 'National ID (NIN)' },
  { value: 'PASSPORT', label: 'International passport' },
  { value: 'DRIVERS_LICENSE', label: "Driver's licence" },
  { value: 'VOTERS_CARD', label: "Voter's card" },
  { value: 'UTILITY_BILL', label: 'Utility bill' },
];

@Component({
  selector: 'app-kyc',
  imports: [RouterLink, DatePipe],
  templateUrl: './kyc.html',
})
export class Kyc implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/kyc';
  readonly docTypes = DOC_TYPES;

  readonly tier = signal<1 | 2 | 3>(1);
  readonly documents = signal<KycDocument[]>([]);

  readonly docType = signal<DocType>('NIN');
  readonly idNumber = signal('');
  readonly fileKey = signal('');

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly canSubmit = computed(() => this.fileKey().trim().length > 0 && !this.busy());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .getKycDocuments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.tier.set(res.tier);
          this.documents.set(res.documents);
        },
        error: (err) => this.fail(err, 'Could not load your documents.'),
      });
  }

  submit(): void {
    if (!this.canSubmit()) return;

    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.api
      .submitKyc({
        docType: this.docType(),
        idNumber: this.idNumber().trim() || undefined,
        fileKey: this.fileKey().trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.idNumber.set('');
          this.fileKey.set('');
          this.notice.set('Document submitted for review.');
          this.load();
        },
        error: (err) => {
          this.busy.set(false);
          this.fail(err, 'The document could not be submitted.');
        },
      });
  }

  labelFor(value: DocType): string {
    return DOC_TYPES.find((d) => d.value === value)?.label ?? value;
  }

  statusClass(status: KycDocument['status']): string {
    if (status === 'approved') return 'ok';
    if (status === 'rejected') return 'bad';
    return 'warn';
  }

  docTypeFrom(event: Event): void {
    this.docType.set((event.target as HTMLSelectElement).value as DocType);
  }

  text(event: Event): string {
    return (event.target as HTMLInputElement).value;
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
