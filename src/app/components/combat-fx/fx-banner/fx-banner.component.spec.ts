import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { FxBannerComponent } from './fx-banner.component';

describe('FxBannerComponent', () => {
  let fixture: ComponentFixture<FxBannerComponent>;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [FxBannerComponent]
    }).compileComponents();
    fixture = TestBed.createComponent(FxBannerComponent);
  });

  it('shows nothing while text is empty', () => {
    fixture.detectChanges();
    expect(el().querySelector('.banner')).toBeNull();
  });

  it('shows the text with the kind class and no icon by default', () => {
    fixture.componentRef.setInput('text', 'Level 5');
    fixture.detectChanges();
    const banner = el().querySelector('.banner')!;
    expect(banner.textContent).toContain('Level 5');
    expect(banner.classList).toContain('banner-levelup');
    expect(banner.getAttribute('role')).toBe('status');
    expect(banner.querySelector('img')).toBeNull();
  });

  it('applies the kind class and renders the icon when given', () => {
    fixture.componentRef.setInput('text', 'Boss cleared');
    fixture.componentRef.setInput('kind', 'boss');
    fixture.componentRef.setInput('icon', 'assets/x.webp');
    fixture.detectChanges();
    const banner = el().querySelector('.banner')!;
    expect(banner.classList).toContain('banner-boss');
    expect(banner.querySelector('img')!.getAttribute('src')).toBe('assets/x.webp');
  });

  it('hides again when the text is cleared', () => {
    fixture.componentRef.setInput('text', 'New zone');
    fixture.componentRef.setInput('kind', 'zone');
    fixture.detectChanges();
    expect(el().querySelector('.banner-zone')).not.toBeNull();
    fixture.componentRef.setInput('text', '');
    fixture.detectChanges();
    expect(el().querySelector('.banner')).toBeNull();
  });
});
