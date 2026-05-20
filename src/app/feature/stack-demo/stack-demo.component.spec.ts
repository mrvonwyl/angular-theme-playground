import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StackDemoComponent } from './stack-demo.component';

describe('StackDemoComponent', () => {
  let component: StackDemoComponent;
  let fixture: ComponentFixture<StackDemoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StackDemoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StackDemoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
