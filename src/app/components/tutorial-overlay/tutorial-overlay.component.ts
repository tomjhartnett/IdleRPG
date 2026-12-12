import { Component, OnInit, OnDestroy, HostListener, ElementRef, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { TutorialService, Tutorial, TutorialStep } from '../../services/tutorial.service';
import { computePlacement, computeBesideGroup, clampBoxToViewport, BESIDE_FIRST, Side, Box } from './tutorial-placement';
import { Subject, takeUntil, combineLatest } from 'rxjs';

@Component({
    selector: 'app-tutorial-overlay',
    templateUrl: './tutorial-overlay.component.html',
    styleUrls: ['./tutorial-overlay.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: []
})
export class TutorialOverlayComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentTutorial: Tutorial | null = null;
  currentStep: TutorialStep | null = null;
  currentStepIndex: number = 0;
  totalSteps: number = 0;

  highlightElement: HTMLElement | null = null;
  highlightRect: DOMRect | null = null;
  /** Final tooltip position in px (already clamped into the viewport). */
  tooltipPosition: { top: number; left: number; } = { top: 80, left: 80 };
  /** Spotlight box, limited to what is visible in the viewport. */
  spotlightRect: Box | null = null;
  /** Side of the target the card sits on (null = docked / no target); drives the arrow. */
  placedSide: Side | null = null;
  arrowPosition: { top: number; left: number } = { top: 0, left: 0 };
  /** fu-164: line from the arrow down to the card when the card sits below the arrow, else null. */
  connector: { top: number; left: number; height: number } | null = null;
  private measureTimer: any = null;
  /** fu-138: watches the DOM while a tutorial is open so a page switch cannot leave the spotlight at the old rect. */
  private domObserver: MutationObserver | null = null;
  /** Retries the target lookup while a lazily loaded page is still arriving. */
  private retryTimer: any = null;
  private static readonly RETRY_MS = 100;
  private static readonly RETRY_MAX_MS = 3000;
  /** fu-155: air between a header card's bottom edge and the first relic row (it was 1px). */
  private static readonly RELIC_ROW_GAP = 12;
  /** Glyph size of the pointer arrow: the single source, bound to the arrow's font-size in the template. */
  readonly arrowSize = 32;
  /** fu-158: header bottom assumed for the docked off-page card when no header is on the page. */
  private static readonly DOCK_FALLBACK_TOP = 56;
  /** fu-158: the card is drawn tighter when a header card cannot otherwise leave a gap above the relic row. */
  compact = false;
  private lastStepIndex = -1;
  /**
   * fu-155: false until the card was placed with its real (measured) size. The card and arrow are drawn invisible
   * (class "placing") until then, so the first visible frame is already the final position: no visible frame at the
   * guessed size and no slide when the real size re-places it. Set only outside change detection (open, placement).
   * fu-187 r3 (OnPush): an accessor, so every write marks the view, including writes from outside the component
   * (a plain field write does not dirty an OnPush view, and the next detectChanges skipped it: placing never cleared).
   */
  get tooltipReady(): boolean { return this.ready; }
  set tooltipReady(value: boolean) {
    if (value === this.ready) return;
    this.ready = value;
    this.mark();
  }
  private ready = false;

  @ViewChild('tooltipBox') set tooltipBox(ref: ElementRef<HTMLElement> | undefined) {
    this.tooltipEl = ref?.nativeElement ?? null;
    // fu-153: the card can render after the step was placed (the placement ran with the default size, and the
    // re-measure timer fired before the card existed, so it found no card and gave up). Place again now it exists.
    if (this.tooltipEl && this.placedWithDefaultSize && this.currentStep) this.scheduleMeasure();
  }
  /** True while the last placement used the guessed card size because the card was not rendered yet. */
  private placedWithDefaultSize = false;
  /** True while the timer's re-place runs, so a still-hidden card does not schedule another. */
  private replacing = false;
  private tooltipEl: HTMLElement | null = null;
  private previousHighlightElement: HTMLElement | null = null;
  /** fu-162: the header nav button of the step's page, ringed while the card is off-page (the way back). */
  private navHintElement: HTMLElement | null = null;
  /** fu-162: header buttons whose aria-label differs from the page label. */
  private static readonly NAV_ARIA: Readonly<Record<string, string>> = { sets: 'Item Sets and Set Item Vault' };

  /** fu-187 (OnPush): cdr is optional only so specs may build the class directly; Angular always injects it. */
  constructor(private tutorialService: TutorialService, private cdr?: ChangeDetectorRef) {}

  /** fu-187: every state change that did not come from a template event (stream, timer, observer, resize) marks the view dirty. */
  private mark(): void { this.cdr?.markForCheck(); }

  ngOnInit(): void {
    combineLatest([
      this.tutorialService.getCurrentTutorial(),
      this.tutorialService.getCurrentStepIndex()
    ]).pipe(takeUntil(this.destroy$)).subscribe(([tutorial, stepIndex]) => {
      const opening = !this.currentTutorial && !!tutorial;
      this.currentTutorial = tutorial;
      this.currentStepIndex = stepIndex;

      if (tutorial) {
        if (opening || stepIndex !== this.lastStepIndex) {
          // fu-158: the card still wears the compact class until change detection runs; drop it now so this step is placed
          // with its real (full) height, not the compact one measured on the previous step.
          if (this.compact) this.tooltipEl?.classList.remove('compact');
          this.compact = false;
        }
        this.lastStepIndex = stepIndex;
        if (opening) { this.tooltipReady = false; this.resetFocusStart(); }
        this.totalSteps = tutorial.steps.length;
        this.currentStep = tutorial.steps[stepIndex];
        this.updateHighlight();
        this.watchDom();
      } else {
        this.unwatchDom();
        this.clearNavHint();
        // Tutorial ended - clean up highlight
        if (this.previousHighlightElement) {
          this.previousHighlightElement.classList.remove('tutorial-highlight');
          this.previousHighlightElement = null;
        }
        this.cancelRetry();
        this.currentStep = null;
        this.offPage = null;
        this.foundForStep = null;
        this.highlightElement = null;
        this.highlightRect = null;
      }
      this.mark();
    });
  }

  /**
   * fu-145: Tab continues from Chrome's "sequential focus navigation starting point", which a mouse click on the
   * page sets to the clicked node (blur and selection collapse do not move it). So a tutorial opened after a click
   * put the next Tab on the page control after the click, not the "Skip to content" link. Release focus, then focus
   * a throwaway zero-size sentinel at the very start of <body> and remove it: the starting point stays at the top of
   * the document, so the skip link (the first tabbable) is the first Tab stop again. Nothing is shown.
   */
  private resetFocusStart(): void {
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body) active.blur();
    const sentinel = document.createElement('span');
    sentinel.tabIndex = -1;
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;overflow:hidden;outline:none;';
    document.body.insertBefore(sentinel, document.body.firstChild);
    sentinel.focus({ preventScroll: true });
    sentinel.remove();
    document.getSelection()?.collapse(document.body, 0);
  }

  ngOnDestroy(): void {
    this.clearNavHint();
    this.unwatchDom();
    this.cancelRetry();
    if (this.measureTimer) { clearTimeout(this.measureTimer); this.measureTimer = null; }
    // Clean up highlight class
    if (this.previousHighlightElement) {
      this.previousHighlightElement.classList.remove('tutorial-highlight');
      this.previousHighlightElement = null;
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.currentStep) {
      this.updateHighlight();
    }
    this.mark();
  }

  /**
   * fu-147: while a tutorial is open Tab and Shift+Tab cycle only through the page's "Skip to content" link and the
   * card's buttons; the page behind the overlay is not reachable. Focus is moved by hand so the order does not depend
   * on where Chrome's sequential focus start happens to be. From anywhere else (body, a page control, MAIN after the
   * skip link) forward goes to the skip link, or to the card's first button when focus is on MAIN#main-content.
   */
  @HostListener('document:keydown', ['$event'])
  onTabKey(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey || !this.currentTutorial) return;
    // Below 900px styles.css hides the overlay host (display:none) while the tutorial stays active: no card to trap in.
    if (!this.tooltipEl || this.tooltipEl.getClientRects().length === 0) return;
    // fu-150: another showing aria-modal dialog (welcome-back, rebirth) owns Tab; stand down so its buttons stay reachable.
    if (this.otherModalOpen(event)) return;
    const card = this.tooltipEl;
    const skip = document.querySelector<HTMLElement>('a[href="#main-content"]');
    // fu-156: while the card is still being placed it is invisible and inert; Tab goes only to the skip link.
    const buttons = this.tooltipReady ? Array.from(card.querySelectorAll<HTMLElement>('button:not([disabled])')) : [];
    // fu-151: the primary button (Next / Got it / Finish) is the first card stop after the skip link; the rest follow in visual order.
    const primary = buttons.find(b => b.classList.contains('btn-primary'));
    const ordered = primary ? [primary, ...buttons.filter(b => b !== primary)] : buttons;
    const stops = skip ? [skip, ...ordered] : ordered;
    if (!stops.length) return;
    event.preventDefault();
    const active = document.activeElement as HTMLElement | null;
    const at = active ? stops.indexOf(active) : -1;
    let to: number;
    if (at >= 0) {
      to = (at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
    } else if (active?.id === 'main-content') {
      to = event.shiftKey ? 0 : Math.min(1, stops.length - 1);
    } else {
      to = event.shiftKey ? stops.length - 1 : 0;
    }
    stops[to].focus();
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: Event): void {
    // fu-134: Enter on the skip link (or any link) must activate it; preventDefault here cancelled the click.
    // fu-147: Enter on any control (checkbox, button, field) belongs to that control: the card's buttons act by
    // their own click, and a page control must not end or advance the tutorial (a single-step tutorial closed on it).
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('a[href], button, input, select, textarea, summary, [role="button"], [contenteditable=""], [contenteditable="true"]')) { return; }
    if (this.otherModalOpen(event)) return;
    if (this.currentTutorial) {
      event.preventDefault();
      // fu-152: off the tutorial page Enter does what the card offers (Go back), never advance or end.
      if (this.offPage) { this.goBack(); return; }
      this.next();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event: Event): void {
    if (this.otherModalOpen(event)) return;
    if (this.currentTutorial && this.currentTutorial.skippable) {
      event.preventDefault();
      this.skip();
    }
  }

  @HostListener('document:keydown.shift.escape', ['$event'])
  onShiftEscapeKey(event: Event): void {
    if (this.otherModalOpen(event)) return;
    if (this.currentTutorial) {
      event.preventDefault();
      this.skipAll();
    }
  }

  /** fu-154: another showing aria-modal dialog (welcome-back, rebirth) owns Tab, Enter and Escape while it is open. */
  private otherModalOpen(event?: Event): boolean {
    // fu-156/fu-159: a dialog that closes itself on this same keydown may already be gone when this listener runs.
    // The DOM watcher tracks it: still open per its last look, or closed at or after this event was created.
    // Drain pending observer records first, so a dialog that closed itself on this keydown is seen without a microtask checkpoint.
    const recs = this.domObserver?.takeRecords();
    if (recs?.length) this.refreshModalSeen();
    if (this.modalOpenSeen) return true;
    if (event && this.modalClosedAt >= event.timeStamp) return true;
    return this.anotherModalShowing();
  }

  /** fu-159: whether the DOM watcher last saw another dialog showing, and when (performance.now) it last saw one close. */
  private modalOpenSeen = false;
  private modalClosedAt = -1;
  private refreshModalSeen(): void {
    const open = this.anotherModalShowing();
    if (this.modalOpenSeen && !open) this.modalClosedAt = performance.now();
    this.modalOpenSeen = open;
  }

  private anotherModalShowing(): boolean {
    const card = this.tooltipEl;
    return Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"]'))
      .some(el => !(card && (card.contains(el) || el.contains(card))) && el.getClientRects().length > 0);
  }

  /** fu-152: set while the step's target is gone after a page switch and the tutorial has a page; shows the Go back card. */
  offPage: { id: string; label: string } | null = null;
  /** The step whose target was last found (so a later miss is a page switch, not a slow first render). */
  private foundForStep: TutorialStep | null = null;

  /** fu-152: return to the tutorial's page; the fu-138 watcher then finds the target and brings the highlight back. */
  goBack(): void {
    this.clearNavHint();
    this.tutorialService.navigateToTutorialPage();
    this.mark();
  }

  next(): void {
    if (this.currentStep?.action) {
      this.currentStep.action();
    }
    this.tutorialService.nextStep();
    this.mark();
  }

  previous(): void {
    this.tutorialService.previousStep();
    this.mark();
  }

  /** Skipping one tutorial is harmless (later ones still show), so it needs no confirmation. */
  skip(): void {
    this.confirmingSkipAll = false;
    this.tutorialService.skipTutorial();
    this.mark();
  }

  /**
   * Two-step, in-page confirmation. window.confirm() froze the page under headless Chrome
   * (a native modal nobody answers), so the first click only arms the button.
   */
  confirmingSkipAll = false;

  skipAll(): void {
    if (!this.confirmingSkipAll) {
      this.confirmingSkipAll = true;
      this.mark();
      return;
    }
    this.confirmingSkipAll = false;
    this.tutorialService.skipAllTutorials();
    this.mark();
  }

  cancelSkipAll(): void {
    this.confirmingSkipAll = false;
    this.mark();
  }

  get canGoPrevious(): boolean {
    return this.currentStepIndex > 0;
  }

  get canGoNext(): boolean {
    return this.currentStepIndex < this.totalSteps - 1;
  }

  get isLastStep(): boolean {
    return this.currentStepIndex === this.totalSteps - 1;
  }

  get progressPercent(): number {
    if (this.totalSteps === 0) return 0;
    return ((this.currentStepIndex + 1) / this.totalSteps) * 100;
  }

  get isSingleStep(): boolean {
    return this.totalSteps === 1;
  }

  private watchDom(): void {
    if (this.domObserver || typeof MutationObserver === 'undefined') return;
    // childList only: updateHighlight toggles a class (an attribute change), which must not retrigger this.
    this.domObserver = new MutationObserver(() => { this.refreshModalSeen(); this.syncWithDom(); this.mark(); });
    this.refreshModalSeen();
    this.domObserver.observe(document.body, { childList: true, subtree: true });
  }

  private unwatchDom(): void {
    this.domObserver?.disconnect();
    this.domObserver = null;
    this.modalOpenSeen = false;
    this.modalClosedAt = -1;
  }

  /**
   * fu-138: a page switch (header button, Back) removes or replaces the highlighted element. Recompute the
   * spotlight on the current target, or hide it (the retry lookup brings it back) when the target is gone.
   */
  private syncWithDom(): void {
    const sel = this.currentStep?.targetElement;
    if (!sel) return;
    const now = document.querySelector(sel);
    const stale = this.highlightElement
      ? (!this.highlightElement.isConnected || now !== this.highlightElement)
      : !!now;
    if (stale) this.updateHighlight();
  }

  private cancelRetry(): void {
    if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; }
  }

  private retryLookup(step: TutorialStep, waited: number): void {
    if (waited >= TutorialOverlayComponent.RETRY_MAX_MS) {
      this.tutorialService.warnMissingTarget(step);
      return;
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.currentStep !== step) return;
      const el = step.targetElement ? document.querySelector(step.targetElement) : null;
      if (el) this.updateHighlight();
      else this.retryLookup(step, waited + TutorialOverlayComponent.RETRY_MS);
      this.mark();
    }, TutorialOverlayComponent.RETRY_MS);
  }

  /** fu-162: ring the header nav button of the page the off-page step belongs to. */
  private showNavHint(page: { id: string; label: string }): void {
    const want = TutorialOverlayComponent.NAV_ARIA[page.id] ?? page.label;
    const btn = Array.from(document.querySelectorAll<HTMLElement>('app-header nav button'))
      .find(b => b.getAttribute('aria-label') === want) ?? null;
    btn?.classList.add('tutorial-nav-hint');
    this.navHintElement = btn;
  }

  private clearNavHint(): void {
    this.navHintElement?.classList.remove('tutorial-nav-hint');
    this.navHintElement = null;
  }

  private updateHighlight(): void {
    this.cancelRetry();
    this.clearNavHint();
    // Remove highlight from previous element
    if (this.previousHighlightElement) {
      this.previousHighlightElement.classList.remove('tutorial-highlight');
      this.previousHighlightElement = null;
    }

    if (!this.currentStep?.targetElement) {
      this.offPage = null;
      this.highlightElement = null;
      this.highlightRect = null;
      this.calculateTooltipPosition();
      return;
    }

    // Find the target element
    const element = document.querySelector(this.currentStep.targetElement) as HTMLElement;
    if (!element) {
      // fu-152: a target that was there for this step and is now gone means the player switched page.
      this.offPage = this.foundForStep === this.currentStep
        ? (this.tutorialService.getCurrentTutorialPage?.() ?? null) : null;
      this.highlightElement = null;
      this.highlightRect = null;
      if (this.offPage) this.showNavHint(this.offPage);
      this.calculateTooltipPosition();
      this.retryLookup(this.currentStep, 0);
      return;
    }

    this.offPage = null;
    this.foundForStep = this.currentStep;
    this.highlightElement = element;
    this.revealTarget(element);
    this.highlightRect = element.getBoundingClientRect();

    // Add highlight class to the actual element
    element.classList.add('tutorial-highlight');
    this.previousHighlightElement = element;

    this.calculateTooltipPosition();
  }

  /** html/body do not scroll for the player, but scrollIntoView still moves them in code. */
  private revealTarget(element: HTMLElement): void {
    const r = element.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    if (r.top >= 0 && r.bottom <= vh && r.left >= 0 && r.right <= vw) return;
    // A target taller than the viewport is aligned to its top; the card docks around it.
    element.scrollIntoView?.({ block: r.height > vh ? 'start' : 'center', inline: 'nearest' });
  }

  /** fu-163: box of the page description (relic page), or null when there is none. */
  private descriptionBox(): DOMRect | null {
    const el = document.querySelector('[data-tutorial="relic-awaken-info"]');
    const r = el?.getBoundingClientRect();
    return r && r.width > 0 && r.height > 0 ? r : null;
  }

  /** Box around the whole first row of the step's rowGroup cards when the highlighted element is one of them, else null. */
  private rowGroupBox(): Box | null {
    const el = this.highlightElement;
    const group = this.currentStep?.rowGroup;
    if (!el || !group || !el.matches(group) || !this.highlightRect) return null;
    const first = this.highlightRect;
    let left = first.left, right = first.left + first.width, bottom = first.top + first.height;
    document.querySelectorAll(group).forEach(card => {
      const r = card.getBoundingClientRect();
      if (Math.abs(r.top - first.top) > 4) return;
      left = Math.min(left, r.left);
      right = Math.max(right, r.right);
      bottom = Math.max(bottom, r.bottom);
    });
    return { top: first.top, left, width: right - left, height: bottom - first.top };
  }

  /** Box around every card (all rows) of the step's rowGroup when the highlighted element is one of them, else null. */
  private groupBox(): Box | null {
    const el = this.highlightElement;
    const group = this.currentStep?.rowGroup;
    if (!el || !group || !el.matches(group) || !this.highlightRect) return null;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    document.querySelectorAll(group).forEach(card => {
      const r = card.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      left = Math.min(left, r.left); top = Math.min(top, r.top);
      right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
    });
    return right > left ? { top, left, width: right - left, height: bottom - top } : null;
  }

  private calculateTooltipPosition(): void {
    // fu-164 (review): only the one path below that sets it draws a connector; every other path (off-page dock, early return) has none.
    this.connector = null;
    this.mark();
    const vp = { width: window.innerWidth, height: window.innerHeight };
    // fu-138 round 4: layout size (offset*), not getBoundingClientRect, which shrinks while the card scales in.
    const measured = this.tooltipEl ? { width: this.tooltipEl.offsetWidth, height: this.tooltipEl.offsetHeight } : null;
    const tip = measured && measured.width > 0
      ? { width: measured.width, height: measured.height }
      : { width: Math.min(420, vp.width - 16), height: 260 };
    const vis = this.highlightRect ? clampBoxToViewport(this.highlightRect, vp) : null;
    this.spotlightRect = vis && vis.width > 0 && vis.height > 0 ? vis : null;

    // fu-158: off the tutorial page the card docks at a fixed spot just under the header (centred), never over content.
    if (this.offPage) {
      // fu-162 (walk finding): bottom centre of the viewport, so the page title and description stay uncovered;
      // the ringed header nav button is the pointer back. No arrow.
      this.tooltipPosition = { top: vp.height - tip.height - 16, left: Math.max(8, (vp.width - tip.width) / 2) };
      this.placedSide = null;
      this.finishPlacement(measured);
      return;
    }

    // Beside the target first (right, left, bottom, top), whichever has room. A header nav button goes
    // below the header instead, so the card covers none of its neighbouring buttons.
    const inHeader = !!this.highlightElement?.closest('app-header');
    // fu-137: a relic card sits in a row of cards; beside it the card would hide the rest of the row,
    // so it goes below the whole row instead.
    const rowBox = this.rowGroupBox();
    // fu-157: beside the whole group (all rows) when there is room, so no relic card is covered; else below the first row.
    const groupBox = rowBox && !inHeader ? this.groupBox() : null;
    const beside = groupBox && this.highlightRect ? computeBesideGroup(groupBox, this.highlightRect, tip, vp) : null;
    const p = beside ?? computePlacement(rowBox ?? this.highlightRect, inHeader || rowBox ? 'bottom' : BESIDE_FIRST, tip, vp);
    if (!beside && rowBox && p.side === 'bottom' && this.highlightRect) {
      // fu-138: start the card just left of the first card's centre so the arrow lands on that card, not on the row middle.
      const maxLeft = Math.max(8, vp.width - tip.width - 8);
      const cardCx = this.highlightRect.left + this.highlightRect.width / 2;
      p.left = Math.min(Math.max(cardCx - 48, 8), maxLeft);
    }
    if (inHeader && p.side === 'bottom' && this.highlightRect) {
      // fu-138: a header card must not cover the first row of relic cards below the header; tuck it up
      // (never closer than 6px to the button) so its bottom edge clears that row.
      const group = this.currentStep?.rowGroup;
      const row = group ? document.querySelector(group) : null;
      if (row) {
        const rowTop = row.getBoundingClientRect().top;
        const minTop = this.highlightRect.top + this.highlightRect.height + 6;
        // fu-155: keep RELIC_ROW_GAP between the card bottom and the row top while the card can still clear the tab.
        const gap = TutorialOverlayComponent.RELIC_ROW_GAP;
        // fu-158: when even the highest spot leaves no gap (1920 wide), switch to the compact card (less padding) and re-place.
        if (measured && !this.compact && tip.height > rowTop - gap - minTop) {
          this.compact = true;
          this.placedWithDefaultSize = true;
          this.tooltipReady = false;
          this.scheduleMeasure();
          return;
        }
        if (p.top + tip.height > rowTop - gap) p.top = Math.max(minTop, Math.min(p.top, rowTop - gap - tip.height));
        // fu-163/fu-164: a card over the page description would cut its first line (1920) or the title and the start
        // of the description (1366); keep the horizontal anchor (the arrow keeps pointing at the button) and move the
        // card down, 12px below the description. The connector then joins the arrow to the card.
        const d = this.descriptionBox();
        if (d && p.left < d.right && p.left + tip.width > d.left && p.top < d.bottom && p.top + tip.height > d.top) {
          p.top = Math.min(d.bottom + TutorialOverlayComponent.RELIC_ROW_GAP, vp.height - tip.height - 8);
        }
      }
    }
    this.tooltipPosition = { top: p.top, left: p.left };
    this.placedSide = p.side;

    // Arrow sits on the target edge that faces the card and points at the target.
    const s = this.spotlightRect;
    if (s && p.side) {
      const cx = s.left + s.width / 2;
      const cy = s.top + s.height / 2;
      switch (p.side) {
        case 'bottom': {
          // fu-138: under a row of cards the tooltip starts just left of the first card's centre; the arrow lands on
          // that centre, clamped inside the tooltip when the card sits near a viewport edge (left or maxLeft wins).
          const edge = 16;
          const left = rowBox
            ? Math.min(Math.max(cx, p.left + edge), p.left + tip.width - edge)
            : cx;
          this.arrowPosition = { top: s.top + s.height + 4, left };
          break;
        }
        case 'top': this.arrowPosition = { top: s.top - 4, left: cx }; break;
        case 'left': this.arrowPosition = { top: cy, left: s.left - 4 }; break;
        case 'right': this.arrowPosition = { top: cy, left: s.left + s.width + 4 }; break;
      }
    }

    // fu-164: a card pushed below its arrow (the description sits between) gets a line from the arrow down to its top edge.
    if (s && p.side === 'bottom') {
      const top = this.arrowPosition.top + this.arrowSize;
      if (p.top - top > 4) this.connector = { top, left: this.arrowPosition.left, height: p.top - top };
    }

    this.finishPlacement(measured);
  }

  private finishPlacement(measured: { width: number; height: number } | null): void {
    // The card's real size is only known after it renders: re-place once with it.
    this.placedWithDefaultSize = !measured || measured.width === 0;
    // fu-155: only a placement made with the card's real size may be shown.
    this.tooltipReady = !this.placedWithDefaultSize;
    this.mark();
    // fu-154: a card that exists but has no width is hidden (host display:none below 900px): re-place once, not in a
    // loop; the window resize that shows it again places it.
    if (!measured || (measured.width === 0 && !this.replacing)) this.scheduleMeasure();
  }

  private scheduleMeasure(): void {
    if (this.measureTimer) clearTimeout(this.measureTimer);
    this.measureTimer = setTimeout(() => {
      this.measureTimer = null;
      if (this.tooltipEl && this.currentStep) {
        this.replacing = true;
        try { this.calculateTooltipPosition(); } finally { this.replacing = false; }
        this.mark();
      }
    }, 0);
  }
}
