import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RevealDirectiveTs } from './reveal.directive';

@Component({
  template: `<p appReveal>Hello</p>`,
  imports: [RevealDirectiveTs],
})
class HostComponent {}

describe('RevealDirectiveTs', () => {
  it('adds the reveal class to the host element', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const p: HTMLElement = fixture.nativeElement.querySelector('p');
    expect(p.classList).toContain('reveal');
  });
});
