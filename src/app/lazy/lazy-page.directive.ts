import { Directive, Injector, Input, OnChanges, OnDestroy, ViewContainerRef, createNgModule } from '@angular/core';
import { LAZY_PAGES } from './lazy-pages';

// Renders a lazy-loaded page into its anchor. Bind the page key; an unknown key (or null loader)
// renders nothing. Switching keys clears the previous page; a stale load is dropped.
@Directive({ selector: '[appLazyPage]', standalone: true })
export class LazyPageDirective implements OnChanges, OnDestroy {
  @Input('appLazyPage') page = '';
  private token = 0;

  constructor(private vcr: ViewContainerRef, private injector: Injector) {}

  ngOnChanges(): void {
    const mine = ++this.token;
    this.vcr.clear();
    const loader = LAZY_PAGES[this.page];
    if (!loader) return;
    void loader().then(({ module, component }) => {
      if (mine !== this.token) return;
      const ref = createNgModule(module, this.injector);
      this.vcr.createComponent(component, { ngModuleRef: ref });
    });
  }

  ngOnDestroy(): void { this.token++; }
}
