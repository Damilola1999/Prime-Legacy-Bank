import { Component, input } from '@angular/core';

@Component({
  selector: 'app-phone-mockup',
  imports: [],
  templateUrl: './phone-mockup.html',
  styleUrl: './phone-mockup.css',
})
export class PhoneMockup {
  readonly balance = input('₦0.00');
  readonly greeting = input('Good Morning');
}
