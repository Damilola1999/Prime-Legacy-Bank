import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { API, KycDocument } from '../API/api';
import { HttpErrorsTs } from '../shared/http-errors';
import { BOTTOM_LINKS, ICONS, NAV_LINKS } from '../shared/nav';

type Status = KycDocument['status'];

@Component({
  selector: 'app-admin',
  imports: [RouterLink, DatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private api = inject(API);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly icons = ICONS;
  readonly navLinks = NAV_LINKS;
  readonly bottomLinks = BOTTOM_LINKS;
  readonly currentPath = '/admin/kyc';

  readonly tabs: Status[] = ['pending', 'approved', 'rejected'];
  readonly status = signal<Status>('pending');
  readonly documents = signal<KycDocument[]>([]);
  readonly loading = signal(false);

  readonly busyId = signal<string | null>(null);
  readonly rejectId = signal<string | null>(null);
  readonly reason = signal('');

  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);

    this.api
      .getKycReview(this.status())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.documents.set(res.documents);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.fail(err, 'Could not load the documents.');
        },
      });
  }

  setStatus(value: Status): void {
    if (this.status() === value) return;
    this.status.set(value);
    this.rejectId.set(null);
    this.load();
  }

  approve(doc: KycDocument): void {
    this.busyId.set(doc._id);
    this.error.set(null);
    this.notice.set(null);

    this.api
      .approveKyc(doc._id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.busyId.set(null);
          this.notice.set(`Approved. The user is now on tier ${res.userTier}.`);
          this.load();
        },
        error: (err) => {
          this.busyId.set(null);
          this.fail(err, 'The document could not be approved.');
        },
      });
  }

  openReject(doc: KycDocument): void {
    this.rejectId.set(doc._id);
    this.reason.set('');
    this.error.set(null);
  }

  confirmReject(doc: KycDocument): void {
    const text = this.reason().trim();
    if (!text) {
      this.error.set('Enter a reason for the rejection.');
      return;
    }

    this.busyId.set(doc._id);
    this.error.set(null);

    this.api
      .rejectKyc(doc._id, text)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.busyId.set(null);
          this.rejectId.set(null);
          this.notice.set(`Rejected. The user stays on tier ${res.userTier}.`);
          this.load();
        },
        error: (err) => {
          this.busyId.set(null);
          this.fail(err, 'The document could not be rejected.');
        },
      });
  }

  statusClass(status: Status): string {
    if (status === 'approved') return 'ok';
    if (status === 'rejected') return 'bad';
    return 'warn';
  }

  text(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  private fail(err: { status?: number }, fallback: string): void {
    if (err?.status === 401) {
      this.logout();
      return;
    }
    if (err?.status === 403) {
      this.error.set('This page is for admin accounts only.');
      return;
    }
    this.error.set(HttpErrorsTs(err, fallback));
  }

  logout(): void {
    this.api.logout();
    this.router.navigateByUrl('/login');
  }
}
