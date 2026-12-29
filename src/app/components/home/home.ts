import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RevealDirectiveTs } from '../shared/reveal.directive';
import { PhoneMockup } from '../phone-mockup/phone-mockup';

interface Feature {
  title: string;
  text: string;
  icon: string;
}

interface Step {
  title: string;
  text: string;
  icon: string;
}

interface Testimonial {
  quote: string;
  name: string;
  city: string;
  initials: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, RevealDirectiveTs, PhoneMockup],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private platformId = inject(PLATFORM_ID);
  private destroyRef = inject(DestroyRef);

  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);
  readonly activeTestimonial = signal(0);

  readonly features: Feature[] = [
    {
      title: 'Instant Transfers',
      text: 'Send money to any PrimeLegacyBank account.',
      icon: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z',
    },
    {
      title: 'Withdraw to Bank',
      text: 'Move funds to any Nigerian bank.',
      icon: 'M3 10l9-6 9 6M5 10v9M9 10v9M15 10v9M19 10v9M3 21h18',
    },
    {
      title: 'Airtime and Data',
      text: 'Top up MTN, Airtel, Glo or 9mobile.',
      icon: 'M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
    },
    {
      title: 'Bill Payments',
      text: 'Pay for everyday services in one tap.',
      icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
    },
    {
      title: 'Loans',
      text: 'Check your offer and repayment schedule.',
      icon: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    },
    {
      title: 'Savings Goals',
      text: 'Save toward a target, one deposit at a time.',
      icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 12h.01',
    },
    {
      title: 'Budgets and Insights',
      text: 'Track your spending by category.',
      icon: 'M3 3v18h18M7 14l4-4 3 3 5-6',
    },
    {
      title: 'KYC Verification',
      text: 'Upgrade your account tier securely.',
      icon: 'M3 5h18v14H3zM7 10a2 2 0 1 0 0-4M14 9h4M14 13h4M6 16c.5-1.5 2-2 3-2s2.5.5 3 2',
    },
  ];

  readonly steps: Step[] = [
    {
      title: 'Sign Up',
      text: 'Create your free account in minutes.',
      icon: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    },
    {
      title: 'Verify Your Identity',
      text: 'Confirm your identity securely.',
      icon: 'M3 5h18v14H3zM7 10a2 2 0 1 0 0-4M14 9h4M14 13h4',
    },
    {
      title: 'Start Banking',
      text: 'Enjoy seamless banking wherever you are.',
      icon: 'M20 6 9 17l-5-5',
    },
  ];

  readonly securityItems = [
    { label: 'PIN Protection', icon: 'M12 11v4M8 11a4 4 0 0 1 8 0M6 15a6 6 0 0 1 12 0' },
    {
      label: 'Device Alerts',
      icon: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
    },
    { label: 'Freeze Account', icon: 'M12 2v20M2 12h20M5 5l14 14M19 5 5 19' },
    {
      label: 'Trusted Recipients',
      icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    },
  ];

  // Sample quotes from the design. Replace them with real customer quotes before launch.
  readonly testimonials: Testimonial[] = [
    {
      quote: 'PrimeLegacyBank makes banking so easy. I love the speed and security!',
      name: 'Adaeze M.',
      city: 'Lagos',
      initials: 'AM',
    },
    {
      quote: 'Fast, reliable and super convenient. Highly recommended!',
      name: 'Chinedu K.',
      city: 'Abuja',
      initials: 'CK',
    },
    {
      quote: 'A bank that truly cares about its customers. Keep it up!',
      name: 'Blessing T.',
      city: 'Port Harcourt',
      initials: 'BT',
    },
  ];

  constructor() {
    // Rotate testimonials every 5 seconds, only in the browser (not during server rendering).
    if (isPlatformBrowser(this.platformId)) {
      const id = setInterval(
        () => this.activeTestimonial.update((i) => (i + 1) % this.testimonials.length),
        5000,
      );
      this.destroyRef.onDestroy(() => clearInterval(id));
    }
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  goTo(index: number): void {
    this.activeTestimonial.set(index);
  }
}
