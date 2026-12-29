import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { API } from '../../API/api';
import { PhoneMockup } from '../../phone-mockup/phone-mockup';
import { HttpErrorsTs } from '../../shared/http-errors';

const DEVICE_KEY = 'wallet_device_id';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, PhoneMockup],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private api = inject(API);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  show(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    const { email, password } = this.form.getRawValue();
    this.api.login(email.trim(), password, this.deviceId()).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (err) => {
        this.error.set(HttpErrorsTs(err, 'Invalid email or password.'));
        this.loading.set(false);
      },
    });
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  // The backend uses this to raise "new device" alerts.
  private deviceId(): string {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  }
}
