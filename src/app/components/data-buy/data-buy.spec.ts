import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DataBuy } from './data-buy';

describe('DataBuy', () => {
  let component: DataBuy;
  let fixture: ComponentFixture<DataBuy>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataBuy],
    }).compileComponents();

    fixture = TestBed.createComponent(DataBuy);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
