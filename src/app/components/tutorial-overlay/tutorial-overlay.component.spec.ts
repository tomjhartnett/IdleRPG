import { fakeAsync, tick, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Tutorial, TutorialService } from '../../services/tutorial.service';
import { TutorialOverlayComponent } from './tutorial-overlay.component';

/** Step-flow tests drive the component class directly against a stub service (no template, no timers left over). */
describe('TutorialOverlayComponent step flow', () => {
  let tutorial$: BehaviorSubject<Tutorial | null>;
  let index$: BehaviorSubject<number>;
  let service: any;
  let cmp: TutorialOverlayComponent;
  let stepAction: jasmine.Spy;

  const makeTutorial = (skippable = true): Tutorial => ({
    id: 't1', name: 'T', skippable,
    steps: [
      { id: 's1', title: 'One', description: 'd1', action: stepAction },
      { id: 's2', title: 'Two', description: 'd2' },
      { id: 's3', title: 'Three', description: 'd3' }
    ]
  });

  beforeEach(() => {
    stepAction = jasmine.createSpy('action');
    tutorial$ = new BehaviorSubject<Tutorial | null>(null);
    index$ = new BehaviorSubject<number>(0);
    service = {
      getCurrentTutorial: () => tutorial$.asObservable(),
      getCurrentStepIndex: () => index$.asObservable(),
      nextStep: jasmine.createSpy('nextStep'),
      previousStep: jasmine.createSpy('previousStep'),
      skipTutorial: jasmine.createSpy('skipTutorial'),
      skipAllTutorials: jasmine.createSpy('skipAllTutorials'),
      warnMissingTarget: jasmine.createSpy('warnMissingTarget')
    };
    cmp = new TutorialOverlayComponent(service);
    cmp.ngOnInit();
  });

  afterEach(() => cmp.ngOnDestroy());

  it('has no step while no tutorial is active', () => {
    expect(cmp.currentStep).toBeNull();
    expect(cmp.progressPercent).toBe(0);
  });

  it('opening a tutorial releases page focus and restarts Tab at the document top, so the skip link is first (fu-145)', () => {
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    try {
      btn.focus();
      expect(document.activeElement).toBe(btn);
      tutorial$.next(makeTutorial());
      expect(document.activeElement).toBe(document.body);
      const sel = document.getSelection();
      expect(sel?.anchorNode).toBe(document.body);
      expect(sel?.anchorOffset).toBe(0);
    } finally {
      btn.remove();
    }
  });

  it('after a click on a page element, opening a tutorial parks the focus start at the top of body via a removed sentinel (fu-145 case B)', () => {
    const skip = document.createElement('a');
    skip.href = '#main-content';
    document.body.insertBefore(skip, document.body.firstChild);
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    const focused: HTMLElement[] = [];
    const origFocus = HTMLElement.prototype.focus;
    spyOn(HTMLElement.prototype, 'focus').and.callFake(function (this: HTMLElement, opts?: FocusOptions) {
      focused.push(this);
      origFocus.call(this, opts);
    });
    try {
      // The page element was clicked (mouse focus + selection), then the tutorial opens.
      btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      origFocus.call(btn);
      tutorial$.next(makeTutorial());
      // A throwaway node at the very start of <body> (before the skip link) took focus, and is gone again.
      expect(focused.length).toBe(1);
      const sentinel = focused[0];
      expect(sentinel).not.toBe(btn);
      expect(sentinel.isConnected).toBeFalse();
      expect(document.activeElement).toBe(document.body);
      expect(document.body.firstChild).toBe(skip);
      expect(document.getSelection()?.anchorNode).toBe(document.body);
    } finally {
      btn.remove();
      skip.remove();
    }
  });

  it('keeps focus on the overlay when only the step changes (fu-145)', () => {
    tutorial$.next(makeTutorial());
    const btn = document.createElement('button');
    document.body.appendChild(btn);
    try {
      btn.focus();
      index$.next(1);
      expect(document.activeElement).toBe(btn);
    } finally {
      btn.remove();
    }
  });

  it('tracks the current step, total and progress as the step index moves', () => {
    tutorial$.next(makeTutorial());
    expect(cmp.totalSteps).toBe(3);
    expect(cmp.currentStep?.id).toBe('s1');
    expect(cmp.canGoPrevious).toBeFalse();
    expect(cmp.canGoNext).toBeTrue();
    expect(cmp.progressPercent).toBeCloseTo(100 / 3);

    index$.next(2);
    expect(cmp.currentStep?.id).toBe('s3');
    expect(cmp.isLastStep).toBeTrue();
    expect(cmp.canGoNext).toBeFalse();
    expect(cmp.canGoPrevious).toBeTrue();
    expect(cmp.progressPercent).toBe(100);
  });

  it('next runs the step action then advances; previous goes back', () => {
    tutorial$.next(makeTutorial());
    cmp.next();
    expect(stepAction).toHaveBeenCalledTimes(1);
    expect(service.nextStep).toHaveBeenCalledTimes(1);
    cmp.previous();
    expect(service.previousStep).toHaveBeenCalledTimes(1);
  });

  it('clears the step when the tutorial ends', () => {
    tutorial$.next(makeTutorial());
    tutorial$.next(null);
    expect(cmp.currentStep).toBeNull();
    expect(cmp.highlightElement).toBeNull();
  });

  it('skip-all needs two calls: the first only arms the confirmation', () => {
    tutorial$.next(makeTutorial());
    cmp.skipAll();
    expect(cmp.confirmingSkipAll).toBeTrue();
    expect(service.skipAllTutorials).not.toHaveBeenCalled();
    cmp.skipAll();
    expect(service.skipAllTutorials).toHaveBeenCalledTimes(1);
    expect(cmp.confirmingSkipAll).toBeFalse();
  });

  it('cancelSkipAll disarms the confirmation', () => {
    cmp.skipAll();
    cmp.cancelSkipAll();
    expect(cmp.confirmingSkipAll).toBeFalse();
  });

  it('Escape skips only skippable tutorials', () => {
    tutorial$.next(makeTutorial(false));
    cmp.onEscapeKey(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(service.skipTutorial).not.toHaveBeenCalled();

    tutorial$.next(makeTutorial(true));
    cmp.onEscapeKey(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(service.skipTutorial).toHaveBeenCalledTimes(1);
  });

  it('Enter advances the tutorial', () => {
    tutorial$.next(makeTutorial());
    cmp.onEnterKey(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(service.nextStep).toHaveBeenCalledTimes(1);
  });

  /** Dispatches a cancelable Enter keydown on `target` (attached to the document) and routes it to onEnterKey. */
  const pressEnterOn = (target: HTMLElement): KeyboardEvent => {
    document.body.appendChild(target);
    const listener = (e: Event) => cmp.onEnterKey(e as KeyboardEvent);
    target.addEventListener('keydown', listener);
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    target.removeEventListener('keydown', listener);
    target.remove();
    return event;
  };

  it('Enter on a link is neither prevented nor advances the tutorial', () => {
    tutorial$.next(makeTutorial());
    const link = document.createElement('a');
    link.setAttribute('href', '#x');
    const event = pressEnterOn(link);
    expect(event.defaultPrevented).toBeFalse();
    expect(service.nextStep).not.toHaveBeenCalled();
    expect(cmp.currentStep?.id).toBe('s1');
  });

  it('Enter on a non-link target still advances and is prevented', () => {
    tutorial$.next(makeTutorial());
    const event = pressEnterOn(document.createElement('div'));
    expect(event.defaultPrevented).toBeTrue();
    expect(service.nextStep).toHaveBeenCalledTimes(1);
  });

  it('reports a missing highlight target to the service after retrying', fakeAsync(() => {
    const t = makeTutorial();
    t.steps[0].targetElement = '#does-not-exist-fu90';
    tutorial$.next(t);
    expect(service.warnMissingTarget).not.toHaveBeenCalled();
    tick(3000);
    expect(service.warnMissingTarget).toHaveBeenCalledWith(t.steps[0]);
    expect(cmp.highlightElement).toBeNull();
  }));

  it('highlights a target that appears after 1 s', fakeAsync(() => {
    const t = makeTutorial();
    t.steps[0].targetElement = '#late-target-fu107';
    tutorial$.next(t);
    tick(1000);
    const el = document.createElement('div');
    el.id = 'late-target-fu107';
    document.body.appendChild(el);
    try {
      tick(100);
      expect(cmp.highlightElement).toBe(el);
      expect(el.classList.contains('tutorial-highlight')).toBeTrue();
      expect(service.warnMissingTarget).not.toHaveBeenCalled();
      tick(1);
    } finally {
      el.remove();
    }
  }));

  it('clears the retry timer when the tutorial closes', fakeAsync(() => {
    const t = makeTutorial();
    t.steps[0].targetElement = '#never-fu107';
    tutorial$.next(t);
    tutorial$.next(null);
    tick(5000);
    expect(service.warnMissingTarget).not.toHaveBeenCalled();
  }));

  describe('tooltip placement', () => {
    it('puts the card below the header for a header nav button, covering no neighbour', fakeAsync(() => {
      const header = document.createElement('app-header');
      header.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:60px;display:block';
      const btn = document.createElement('button');
      btn.id = 'hdr-target-fu128';
      btn.style.cssText = 'position:absolute;top:10px;left:20px;width:100px;height:40px';
      header.appendChild(btn);
      document.body.appendChild(header);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '#hdr-target-fu128';
        tutorial$.next(t);
        tick(1);
        expect(cmp.placedSide).toBe('bottom');
        expect(cmp.tooltipPosition.top).toBeGreaterThanOrEqual(header.getBoundingClientRect().bottom);
      } finally {
        header.remove();
      }
    }));

    it('puts the card below the whole row of relic cards (fu-137), covering none of them', fakeAsync(() => {
      const list = document.createElement('div');
      list.className = 'relic-list';
      list.style.cssText = 'position:fixed;top:0;left:20px;display:block';
      const cards: HTMLElement[] = [];
      for (let i = 0; i < 4; i++) {
        const c = document.createElement('div');
        c.className = 'relic-card';
        c.style.cssText = 'position:absolute;top:0;width:120px;height:50px;left:' + (i * 130) + 'px';
        list.appendChild(c);
        cards.push(c);
      }
      document.body.appendChild(list);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '.relic-list .relic-card';
        t.steps[0].rowGroup = '.relic-list .relic-card';
        tutorial$.next(t);
        tick(1);
        expect(cmp.placedSide).toBe('bottom');
        const rowBottom = Math.max(...cards.map(c => c.getBoundingClientRect().bottom));
        expect(cmp.tooltipPosition.top).toBeGreaterThanOrEqual(rowBottom);
      } finally {
        list.remove();
      }
    }));

    it('puts the card left of the relic list when there is room, covering no relic card, arrow on the first card (fu-157)', fakeAsync(() => {
      const list = document.createElement('div');
      list.className = 'relic-list';
      list.style.cssText = 'position:fixed;top:100px;left:700px;display:block';
      const cards: HTMLElement[] = [];
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('div');
        c.className = 'relic-card';
        c.style.cssText = 'position:absolute;width:120px;height:50px;top:' + (Math.floor(i / 3) * 70) + 'px;left:' + ((i % 3) * 130) + 'px';
        list.appendChild(c);
        cards.push(c);
      }
      document.body.appendChild(list);
      // The step-flow harness has no template, so give the component a real sized card to measure.
      const tip = document.createElement('div');
      tip.style.cssText = 'position:fixed;top:0;left:0;width:400px;height:200px;visibility:hidden';
      document.body.appendChild(tip);
      (cmp as any).tooltipEl = tip;
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '.relic-list .relic-card';
        t.steps[0].rowGroup = '.relic-list .relic-card';
        tutorial$.next(t);
        tick(1);
        expect(cmp.placedSide).toBe('left');
        tick(50);
        const box = { left: cmp.tooltipPosition.left, right: cmp.tooltipPosition.left + tip.offsetWidth,
          top: cmp.tooltipPosition.top, bottom: cmp.tooltipPosition.top + tip.offsetHeight };
        for (const c of cards) {
          const r = c.getBoundingClientRect();
          const overlaps = box.left < r.right && box.right > r.left && box.top < r.bottom && box.bottom > r.top;
          expect(overlaps).withContext('relic card at ' + r.left + ',' + r.top).toBeFalse();
        }
        expect(700 - box.right).toBe(20);
        expect(cmp.arrowPosition.left).toBe(696); // first card left edge - 4
      } finally {
        list.remove();
        tip.remove();
      }
    }));

    it('hides the spotlight when a page switch removes the target, and re-places it when a new one arrives (fu-138)', async () => {
      const make = (top: number) => {
        const el = document.createElement('div');
        el.id = 'pageswitch-target-fu138';
        el.style.cssText = `position:fixed;top:${top}px;left:300px;width:100px;height:40px`;
        document.body.appendChild(el);
        return el;
      };
      const settle = () => new Promise<void>(r => setTimeout(r, 20));
      const first = make(100);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '#pageswitch-target-fu138';
        tutorial$.next(t);
        await settle();
        expect(cmp.spotlightRect?.top).toBe(100);

        first.remove(); // page switch: the old page's element is gone
        await settle();
        expect(cmp.spotlightRect).toBeNull();
        expect(cmp.highlightElement).toBeNull();

        const second = make(250); // the new page renders its own element
        await new Promise<void>(r => setTimeout(r, 250));
        expect(cmp.spotlightRect?.top).toBe(250);
        second.remove();
      } finally {
        first.remove();
      }
    });

    it('points the arrow at the first relic card centre, not the row centre (fu-138)', fakeAsync(() => {
      const list = document.createElement('div');
      list.className = 'relic-list';
      list.style.cssText = 'position:fixed;top:0;left:20px;display:block';
      const cards: HTMLElement[] = [];
      for (let i = 0; i < 7; i++) {
        const c = document.createElement('div');
        c.className = 'relic-card';
        c.style.cssText = 'position:absolute;top:0;width:120px;height:50px;left:' + (i * 130) + 'px';
        list.appendChild(c);
        cards.push(c);
      }
      document.body.appendChild(list);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '.relic-list .relic-card';
        t.steps[0].rowGroup = '.relic-list .relic-card';
        tutorial$.next(t);
        tick(1);
        const r = cards[0].getBoundingClientRect();
        const firstCx = r.left + r.width / 2;
        const tipLeft = cmp.tooltipPosition.left;
        // The card starts just left of the first card's centre, so the arrow sits exactly on that centre.
        expect(cmp.arrowPosition.left).toBeCloseTo(firstCx, 0);
        expect(cmp.arrowPosition.left).toBeGreaterThanOrEqual(tipLeft + 16);
      } finally {
        list.remove();
      }
    }));

    it('does not repeat the re-place timer while the card stays hidden (fu-154)', fakeAsync(() => {
      const tipBox = document.createElement('div');
      tipBox.style.cssText = 'display:none;width:460px;height:200px';
      document.body.appendChild(tipBox);
      try {
        tutorial$.next(makeTutorial());
        tick(1);
        cmp.tooltipBox = { nativeElement: tipBox } as any;
        const spy = spyOn<any>(cmp, 'calculateTooltipPosition').and.callThrough();
        tick(1);
        tick(50);
        tick(500);
        expect(spy.calls.count()).toBeLessThanOrEqual(1);
      } finally {
        tipBox.remove();
      }
    }));

    it('re-places a card that renders after the step was placed, keeping 12px from the spotlight (fu-153)', fakeAsync(() => {
      const target = document.createElement('div');
      // Right edge near the viewport edge, so the card goes to the left of the target.
      const left = 500;
      target.style.cssText = `position:fixed;top:200px;left:${left}px;width:${window.innerWidth - left - 20}px;height:100px`;
      const tipBox = document.createElement('div');
      tipBox.style.cssText = 'position:fixed;top:0;left:0;width:460px;height:200px;visibility:hidden';
      target.id = 'fu153-target';
      document.body.appendChild(target);
      document.body.appendChild(tipBox);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '#fu153-target';
        tutorial$.next(t);
        tick(1); // placed with the default 420px card: no card in the DOM yet
        expect(cmp.placedSide).toBe('left');
        // The card renders now (460px wide): the view query hands it to the component.
        cmp.tooltipBox = { nativeElement: tipBox } as any;
        tick(1);
        const gap = target.getBoundingClientRect().left - (cmp.tooltipPosition.left + tipBox.offsetWidth);
        expect(gap).toBeGreaterThanOrEqual(12);
      } finally {
        target.remove();
        tipBox.remove();
      }
    }));

    it('shows the card only once it was placed with its real size, at its final position (fu-155)', fakeAsync(() => {
      const target = document.createElement('div');
      const left = 500;
      target.style.cssText = `position:fixed;top:200px;left:${left}px;width:${window.innerWidth - left - 20}px;height:100px`;
      target.id = 'fu155-target';
      const tipBox = document.createElement('div');
      tipBox.style.cssText = 'position:fixed;top:0;left:0;width:460px;height:200px;visibility:hidden';
      document.body.appendChild(target);
      document.body.appendChild(tipBox);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '#fu155-target';
        tutorial$.next(t);
        tick(1); // placed with the guessed 420x260 card: no card in the DOM yet
        expect(cmp.tooltipReady).toBeFalse(); // so nothing may be drawn at that position
        const guessedLeft = cmp.tooltipPosition.left;
        cmp.tooltipBox = { nativeElement: tipBox } as any;
        expect(cmp.tooltipReady).toBeFalse(); // still hidden until the real-size placement ran
        tick(1);
        expect(cmp.tooltipReady).toBeTrue();
        // The revealed position is the real-size one (460 wide, not 420), 20px left of the target.
        expect(cmp.tooltipPosition.left).toBe(target.getBoundingClientRect().left - 20 - 460);
        expect(cmp.tooltipPosition.left).not.toBe(guessedLeft);
      } finally {
        target.remove();
        tipBox.remove();
      }
    }));

    it('keeps a card that has no width (hidden below 900px) invisible until it can be measured (fu-155)', fakeAsync(() => {
      const tipBox = document.createElement('div');
      tipBox.style.cssText = 'display:none;width:460px;height:200px';
      document.body.appendChild(tipBox);
      try {
        tutorial$.next(makeTutorial());
        tick(1);
        cmp.tooltipBox = { nativeElement: tipBox } as any;
        tick(1);
        expect(cmp.tooltipReady).toBeFalse();
        tipBox.style.display = 'block';
        cmp.onResize(); // the window resize that shows the host again
        tick(1);
        expect(cmp.tooltipReady).toBeTrue();
      } finally {
        tipBox.remove();
      }
    }));

    describe('header tooltip tuck above the first relic row (fu-138)', () => {
      let added: HTMLElement[] = [];
      afterEach(() => { added.forEach(n => n.remove()); added = []; });

      const setup = (cardTopFor: (tipTop: number, tipH: number) => number, tipScale = 1) => {
        const header = document.createElement('app-header');
        header.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:60px;display:block';
        const btn = document.createElement('button');
        btn.id = 'hdr-tuck-fu138';
        btn.style.cssText = 'position:absolute;top:10px;left:20px;width:100px;height:40px';
        header.appendChild(btn);
        const card = document.createElement('div');
        card.className = 'relic-card';
        card.style.cssText = 'position:fixed;left:20px;width:120px;height:50px;top:5000px';
        const list = document.createElement('div');
        list.className = 'relic-list';
        list.appendChild(card);
        // The step-flow harness has no template, so give the component a real sized card to measure.
        const tipBox = document.createElement('div');
        tipBox.style.cssText = 'position:fixed;top:0;left:0;width:400px;height:200px;visibility:hidden';
        if (tipScale !== 1) tipBox.style.transform = 'scale(' + tipScale + ')';
        document.body.appendChild(header);
        document.body.appendChild(list);
        document.body.appendChild(tipBox);
        added.push(header, list, tipBox);
        (cmp as any).tooltipEl = tipBox;
        const t = makeTutorial();
        t.steps[0].targetElement = '#hdr-tuck-fu138';
        t.steps[0].rowGroup = '.relic-list .relic-card';
        tutorial$.next(t);
        tick(1);
        const tipH = ((cmp as any).tooltipEl as HTMLElement).getBoundingClientRect().height;
        const tipTop = cmp.tooltipPosition.top;
        card.style.top = cardTopFor(tipTop, tipH) + 'px';
        (cmp as any).calculateTooltipPosition();
        tick(1);
        return { header, list, card, tipH, btnBottom: btn.getBoundingClientRect().bottom };
      };

      it('tucks the card above the first relic card so it covers none of it', fakeAsync(() => {
        const s = setup((top, h) => top + h - 10);
        expect(cmp.placedSide).toBe('bottom');
        const cardTop = s.card.getBoundingClientRect().top;
        expect(cmp.tooltipPosition.top + s.tipH).toBeLessThanOrEqual(cardTop - 1);
        expect(cmp.tooltipPosition.top).toBeGreaterThanOrEqual(s.btnBottom + 6);
      }));

      it('places by layout size, so a card mid scale-in lands where the settled card does', fakeAsync(() => {
        const run = (scale: number) => { const s = setup(() => 240, scale); const top = cmp.tooltipPosition.top; s.header.remove(); return top; };
        const settled = run(1);
        const midAnimation = run(0.9);
        expect(midAnimation).toBe(settled);
      }));

      it('keeps 12px between the card bottom and the first relic row when the tab still clears (fu-155)', fakeAsync(() => {
        // Untucked the card would end 5px above the row (bottom 270, row 275): inside the 12px air, so it moves up 7px.
        const s = setup(() => 275);
        const rowTop = s.card.getBoundingClientRect().top;
        expect(rowTop - (cmp.tooltipPosition.top + s.tipH)).toBe(12);
        expect(cmp.tooltipPosition.top).toBeGreaterThanOrEqual(s.btnBottom + 6);
      }));

      it('uses the compact card, then keeps 12px above the row, when the card cannot otherwise clear it (fu-158)', fakeAsync(() => {
        // Button bottom 50, row at 200, card 200 tall: room for 200 - 12 - 56 = 132, so the card goes compact.
        const s = setup(() => 200);
        expect(cmp.compact).toBeTrue();
        const box = (cmp as any).tooltipEl as HTMLElement;
        box.style.height = '120px'; // what the tighter padding does to the real card
        (cmp as any).calculateTooltipPosition();
        tick(1);
        expect(200 - (cmp.tooltipPosition.top + 120)).toBe(12);
        expect(s.btnBottom).toBeLessThan(cmp.tooltipPosition.top);
      }));

      /** A page description at the top of the page, under the header, where the card would land. */
      const addDescription = () => {
        const desc = document.createElement('p');
        desc.setAttribute('data-tutorial', 'relic-awaken-info');
        desc.style.cssText = 'position:fixed;top:60px;left:50px;margin:0;width:300px';
        desc.textContent = 'Equip a Relic to level it';
        document.body.appendChild(desc);
        added.push(desc);
        return desc;
      };
      const place = () => { (cmp as any).calculateTooltipPosition(); tick(1); };

      it('moves the compact card down to 12px below the page description, keeping its left (fu-163)', fakeAsync(() => {
        setup(() => 400);
        const desc = addDescription();
        const left = cmp.tooltipPosition.left;
        cmp.compact = true;
        place();
        expect(cmp.tooltipPosition.left).toBe(left);
        expect(cmp.tooltipPosition.top).toBe(desc.getBoundingClientRect().bottom + 12);
      }));

      it('moves the normal (1366) card below the description too, so the title and its start stay readable (fu-164)', fakeAsync(() => {
        setup(() => 400);
        const desc = addDescription();
        const left = cmp.tooltipPosition.left;
        expect(cmp.compact).toBeFalse();
        place();
        expect(cmp.tooltipPosition.left).toBe(left);
        expect(cmp.tooltipPosition.top).toBe(desc.getBoundingClientRect().bottom + 12);
      }));

      it('joins the arrow to a card that sits below it with a connector, and has none when they touch (fu-164)', fakeAsync(() => {
        setup(() => 400);
        expect(cmp.connector).toBeNull(); // no description: the card is right under the arrow
        addDescription();
        place();
        const c = cmp.connector!;
        expect(c).not.toBeNull();
        expect(c.left).toBe(cmp.arrowPosition.left);
        expect(c.top).toBe(cmp.arrowPosition.top + cmp.arrowSize);
        expect(c.top + c.height).toBe(cmp.tooltipPosition.top);
      }));

      it('clears the connector when the card docks off-page (fu-164 review)', fakeAsync(() => {
        setup(() => 400);
        addDescription();
        place();
        expect(cmp.connector).not.toBeNull();
        (cmp as any).offPage = { id: 'other', label: 'Other' };
        place();
        expect(cmp.connector).toBeNull();
      }));

      it('clears the connector when the step changes to one with no target (fu-164 review)', fakeAsync(() => {
        setup(() => 400);
        addDescription();
        place();
        expect(cmp.connector).not.toBeNull();
        const t = makeTutorial();
        t.steps.push({ ...t.steps[0], targetElement: undefined } as any);
        tutorial$.next(t);
        index$.next(1);
        tick(1);
        expect(cmp.connector).toBeNull();
      }));

      it('drops the compact class at once on the next step, so it is not placed with the compact height (fu-158)', fakeAsync(() => {
        setup(() => 200);
        expect(cmp.compact).toBeTrue();
        const box = (cmp as any).tooltipEl as HTMLElement;
        box.classList.add('compact'); // what the [class.compact] binding has done by now
        const t = makeTutorial();
        t.steps.push({ ...t.steps[0] });
        tutorial$.next(t);
        index$.next(1);
        expect(cmp.compact).toBeFalse();
        expect(box.classList.contains('compact')).toBeFalse();
        tick(1);
      }));

      it('stays at the normal size when the card already clears the row with the gap (fu-158)', fakeAsync(() => {
        setup(() => 400);
        expect(cmp.compact).toBeFalse();
      }));

      it('never tucks closer than 6px to the button, even if the row is nearer', fakeAsync(() => {
        const s = setup(() => 60);
        expect(cmp.tooltipPosition.top).toBe(s.btnBottom + 6);
      }));
    });

    const place = (targetVertical: 'top' | 'bottom', targetLeft: (vw: number) => number) => {
      const el = document.createElement('div');
      el.id = 'place-target-fu114';
      const vw = window.innerWidth;
      // 'top' puts the target near the top of the viewport and 'bottom' near the bottom, where a below/above card would
      // fit, so only beside-first picks right/left.
      const topPx = targetVertical === 'top' ? 20 : window.innerHeight - 60;
      el.style.cssText = 'position:fixed;width:100px;height:40px;top:' + topPx + 'px;left:' + targetLeft(vw) + 'px';
      document.body.appendChild(el);
      try {
        const t = makeTutorial();
        t.steps[0].targetElement = '#place-target-fu114';
        tutorial$.next(t);
        tick(1);
        return { rect: el.getBoundingClientRect(), tip: cmp.tooltipPosition, side: cmp.placedSide };
      } finally {
        el.remove();
      }
    };

    it('puts the card to the right of the target with the target near the top of the viewport', fakeAsync(() => {
      const { rect, tip, side } = place('top', () => 20);
      expect(side).toBe('right');
      expect(tip.left).toBeGreaterThanOrEqual(rect.right);
    }));

    it('puts the card to the right of the target with the target near the bottom of the viewport', fakeAsync(() => {
      const { rect, tip, side } = place('bottom', () => 20);
      expect(side).toBe('right');
      expect(tip.left).toBeGreaterThanOrEqual(rect.right);
    }));

    it('falls to the left when the right side has no room', fakeAsync(() => {
      const { rect, tip, side } = place('top', vw => vw - 120);
      expect(side).toBe('left');
      expect(tip.left).toBeLessThan(rect.left);
    }));
  });
});

/** fu-187: the component is OnPush; state changes that arrive through the service streams must still redraw the card. */
describe('TutorialOverlayComponent OnPush refresh (fu-187)', () => {
  it('redraws the card text when the service changes step, closes and reopens', () => {
    const tutorial: Tutorial = {
      id: 't1', name: 'T', skippable: true,
      steps: [
        { id: 's1', title: 'First title', description: 'd1' },
        { id: 's2', title: 'Second title', description: 'd2' }
      ]
    };
    const tutorial$ = new BehaviorSubject<Tutorial | null>(null);
    const index$ = new BehaviorSubject<number>(0);
    const service: any = {
      getCurrentTutorial: () => tutorial$.asObservable(),
      getCurrentStepIndex: () => index$.asObservable(),
      nextStep: () => {}, previousStep: () => {}, skipTutorial: () => {}, skipAllTutorials: () => {},
      warnMissingTarget: () => {}
    };
    TestBed.configureTestingModule({
      declarations: [TutorialOverlayComponent],
      providers: [{ provide: TutorialService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA]
    });
    const fx = TestBed.createComponent(TutorialOverlayComponent);
    fx.detectChanges();
    const title = () => (fx.nativeElement.querySelector('.tooltip-title') as HTMLElement | null)?.textContent?.trim() ?? null;
    expect(title()).toBeNull();

    tutorial$.next(tutorial);
    fx.detectChanges();
    expect(title()).toBe('First title');

    index$.next(1);
    fx.detectChanges();
    expect(title()).toBe('Second title');
    expect(fx.nativeElement.querySelector('[data-testid="tutorial-step"]').textContent).toContain('Step 2 / 2');

    tutorial$.next(null);
    fx.detectChanges();
    expect(title()).toBeNull();
    fx.destroy();
  });
});

/** Template check: the footer gets the `confirming` class (lets it wrap) only while Skip All is awaiting confirmation. */
describe('TutorialOverlayComponent skip-all confirming class', () => {
  it('sets the class when Skip All confirmation starts and removes it when it ends', () => {
    const tutorial: Tutorial = {
      id: 't1', name: 'T', skippable: true,
      steps: [{ id: 's1', title: 'One', description: 'd1' }]
    };
    const service: any = {
      getCurrentTutorial: () => new BehaviorSubject<Tutorial | null>(tutorial).asObservable(),
      getCurrentStepIndex: () => new BehaviorSubject<number>(0).asObservable(),
      nextStep: () => {}, previousStep: () => {}, skipTutorial: () => {}, skipAllTutorials: () => {},
      warnMissingTarget: () => {}
    };
    TestBed.configureTestingModule({
      declarations: [TutorialOverlayComponent],
      providers: [{ provide: TutorialService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA]
    });
    const fx = TestBed.createComponent(TutorialOverlayComponent);
    fx.detectChanges();
    const actions = () => fx.nativeElement.querySelector('.tooltip-actions') as HTMLElement;
    expect(actions()).not.toBeNull();
    expect(actions().classList.contains('confirming')).toBeFalse();

    fx.componentInstance.skipAll();
    fx.detectChanges();
    expect(actions().classList.contains('confirming')).toBeTrue();

    fx.componentInstance.cancelSkipAll();
    fx.detectChanges();
    expect(actions().classList.contains('confirming')).toBeFalse();
    fx.destroy();
  });
});

/** fu-147: rendered overlay (real template and document keydown listeners) with a skip link, MAIN and a page checkbox around it. */
describe('TutorialOverlayComponent keyboard trap and step hook (fu-147)', () => {
  let tutorial$: BehaviorSubject<Tutorial | null>;
  let index$: BehaviorSubject<number>;
  let service: any;
  let fx: any;
  let skip: HTMLAnchorElement, main: HTMLElement, box: HTMLInputElement, pageBtn: HTMLButtonElement;

  const tutorialOf = (steps: number): Tutorial => ({
    id: 't1', name: 'T', skippable: true,
    steps: Array.from({ length: steps }, (_, i) => ({ id: 's' + i, title: 'T' + i, description: 'd' + i }))
  });
  const open = (steps: number) => {
    tutorial$.next(tutorialOf(steps));
    // fu-156: these specs drive an already-placed card (Tab skips a card that is still being placed). The fixture is not
    // in the page, so the card never measures; mark it placed. The fu-156 specs below set tooltipReady back to false.
    fx.componentInstance.tooltipReady = true;
    fx.detectChanges();
  };
  const labels = () => Array.from(fx.nativeElement.querySelectorAll('button') as NodeListOf<HTMLElement>).map(b => (b.textContent || '').trim());
  const press = (key: string, opts: KeyboardEventInit = {}, on: EventTarget = document.body): KeyboardEvent => {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts });
    on.dispatchEvent(e);
    return e;
  };
  const focusedLabel = () => {
    const a = document.activeElement as HTMLElement;
    return a === skip ? 'SKIP' : a === main ? 'MAIN' : a === document.body ? 'BODY' : (a.textContent || '').trim();
  };

  beforeEach(() => {
    tutorial$ = new BehaviorSubject<Tutorial | null>(null);
    index$ = new BehaviorSubject<number>(0);
    service = {
      getCurrentTutorial: () => tutorial$.asObservable(),
      getCurrentStepIndex: () => index$.asObservable(),
      nextStep: jasmine.createSpy('nextStep'), previousStep: jasmine.createSpy('previousStep'),
      skipTutorial: jasmine.createSpy('skipTutorial'), skipAllTutorials: jasmine.createSpy('skipAllTutorials'),
      warnMissingTarget: () => {},
      getCurrentTutorialPage: jasmine.createSpy('getCurrentTutorialPage').and.returnValue({ id: 'relics', label: 'Relics' }),
      navigateToTutorialPage: jasmine.createSpy('navigateToTutorialPage')
    };
    skip = document.createElement('a');
    skip.setAttribute('href', '#main-content');
    skip.textContent = 'Skip to content';
    main = document.createElement('main');
    main.id = 'main-content';
    main.tabIndex = -1;
    box = document.createElement('input');
    box.type = 'checkbox';
    pageBtn = document.createElement('button');
    pageBtn.textContent = 'Page button';
    main.append(box, pageBtn);
    document.body.insertBefore(skip, document.body.firstChild);
    document.body.appendChild(main);
    TestBed.configureTestingModule({
      declarations: [TutorialOverlayComponent],
      providers: [{ provide: TutorialService, useValue: service }],
      schemas: [NO_ERRORS_SCHEMA]
    });
    fx = TestBed.createComponent(TutorialOverlayComponent);
    fx.detectChanges();
  });

  afterEach(() => {
    fx.destroy();
    skip.remove();
    main.remove();
  });

  describe('page-switch card with Go back (fu-152)', () => {
    const settle = (ms = 30) => new Promise<void>(r => setTimeout(r, ms));
    let target: HTMLElement;
    const makeTarget = () => {
      target = document.createElement('div');
      target.id = 'fu152-target';
      target.style.cssText = 'position:fixed;top:100px;left:300px;width:100px;height:40px';
      document.body.appendChild(target);
    };
    const openWithTarget = async () => {
      const t = tutorialOf(2);
      t.steps[0].targetElement = '#fu152-target';
      tutorial$.next(t);
      fx.componentInstance.tooltipReady = true;
      fx.detectChanges();
      await settle();
    };
    const text = () => (fx.nativeElement.querySelector('.tooltip-content') as HTMLElement).textContent!.trim();
    afterEach(() => target?.remove());

    it('shows "This step is on the <page> page" with Go back once a page switch removes the target', async () => {
      makeTarget();
      await openWithTarget();
      expect(text()).toBe('d0');
      expect(labels()).not.toContain('Go back');
      target.remove();
      await settle();
      fx.detectChanges();
      expect(text()).toBe('This step is on the Relics page');
      expect(labels()).toContain('Go back');
    });

    it('Go back calls the service, is in the Tab cycle, and the step card returns once the target exists again', async () => {
      makeTarget();
      await openWithTarget();
      target.remove();
      await settle();
      fx.detectChanges();
      const goBack = fx.nativeElement.querySelector('[data-testid="tutorial-go-back"]') as HTMLButtonElement;
      goBack.click();
      expect(service.navigateToTutorialPage).toHaveBeenCalledTimes(1);
      const seen: string[] = [];
      for (let i = 0; i < 4; i++) { press('Tab'); seen.push(focusedLabel()); }
      expect(seen).toContain('Go back');
      makeTarget(); // the page loaded again
      await settle(250);
      fx.detectChanges();
      expect(text()).toBe('d0');
      expect(labels()).not.toContain('Go back');
      expect(fx.componentInstance.spotlightRect?.top).toBe(100);
    });

    it('Enter on the page body while off-page goes back (not next); on-page it advances; the hint follows', async () => {
      makeTarget();
      await openWithTarget();
      const hint = () => (fx.nativeElement.querySelector('.keyboard-hints') as HTMLElement).textContent!;
      expect(hint()).toContain('Enter Next');
      target.remove();
      await settle();
      fx.detectChanges();
      expect(hint()).toContain('Enter Go back');
      const e = press('Enter', {}, document.body);
      expect(e.defaultPrevented).toBeTrue();
      expect(service.navigateToTutorialPage).toHaveBeenCalledTimes(1);
      expect(service.nextStep).not.toHaveBeenCalled();
      expect(service.skipTutorial).not.toHaveBeenCalled();
      makeTarget(); // back on the page
      await settle(250);
      fx.detectChanges();
      expect(hint()).toContain('Enter Next');
      press('Enter', {}, document.body);
      expect(service.nextStep).toHaveBeenCalledTimes(1);
      expect(service.navigateToTutorialPage).toHaveBeenCalledTimes(1);
    });

    it('off-page card on step 2 shows only Go back, Skip Tutorial and Skip All: no Previous, no Next (fu-158)', async () => {
      makeTarget();
      const t = tutorialOf(3);
      t.steps[1].targetElement = '#fu152-target';
      index$.next(1);
      tutorial$.next(t);
      fx.componentInstance.tooltipReady = true;
      fx.detectChanges();
      await settle();
      expect(labels()).toContain('← Previous');
      target.remove();
      await settle();
      fx.detectChanges();
      expect(labels()).toEqual(['Skip Tutorial', 'Skip All', 'Go back']);
    });

    it('off-page card is docked at a fixed spot under the header, centred, with the docked class and no arrow (fu-158)', async () => {
      makeTarget();
      await openWithTarget();
      const card = () => fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
      expect(card().classList.contains('docked')).toBeFalse();
      target.remove();
      await settle();
      fx.detectChanges();
      expect(card().classList.contains('docked')).toBeTrue();
      // fu-162: no app-header in the fixture: the same bottom-centre dock.
      expect(fx.componentInstance.tooltipPosition.top).toBe(window.innerHeight - card().offsetHeight - 16);
      expect(fx.componentInstance.tooltipPosition.left).toBe(Math.max(8, (window.innerWidth - card().offsetWidth) / 2));
      expect(fx.componentInstance.placedSide).toBeNull();
      expect(fx.nativeElement.querySelector('.overlay-backdrop')).not.toBeNull();
    });

    describe('nav button ring and anchored card (fu-162)', () => {
      let header: HTMLElement;
      let navBtn: HTMLElement;
      beforeEach(() => {
        header = document.createElement('app-header');
        header.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:64px;display:block';
        header.innerHTML = '<nav><button aria-label="Relics" style="position:absolute;left:200px;top:8px;width:80px;height:48px">Relics</button></nav>';
        document.body.appendChild(header);
        navBtn = header.querySelector('button') as HTMLElement;
      });
      afterEach(() => header.remove());
      const goOffPage = async () => {
        makeTarget();
        await openWithTarget();
        expect(navBtn.classList.contains('tutorial-nav-hint')).toBeFalse();
        target.remove();
        await settle();
        fx.detectChanges();
      };
      const ringed = () => navBtn.classList.contains('tutorial-nav-hint');

      it('rings the step page\'s header button while off-page, and removes it when the target returns', async () => {
        await goOffPage();
        expect(ringed()).toBeTrue();
        makeTarget();
        await settle(250);
        expect(ringed()).toBeFalse();
      });

      it('removes the ring on Go back', async () => {
        await goOffPage();
        fx.componentInstance.goBack();
        expect(ringed()).toBeFalse();
      });

      it('removes the ring when the tutorial ends (skip)', async () => {
        await goOffPage();
        tutorial$.next(null);
        expect(ringed()).toBeFalse();
      });

      it('removes the ring on destroy', async () => {
        await goOffPage();
        fx.destroy();
        expect(ringed()).toBeFalse();
      });

      it('docks the card at the bottom centre of the viewport with no arrow (fu-162)', async () => {
        await goOffPage();
        const card = fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
        const cmp2 = fx.componentInstance;
        expect(cmp2.tooltipPosition.top).toBe(window.innerHeight - card.offsetHeight - 16);
        expect(cmp2.tooltipPosition.left).toBe(Math.max(8, (window.innerWidth - card.offsetWidth) / 2));
        expect(cmp2.placedSide).toBeNull();
        expect(fx.nativeElement.querySelector('.pointer-arrow')).toBeNull();
        expect(ringed()).toBeTrue();
        expect(labels()).not.toContain('← Previous');
      });
    });

    it('Skip All is drawn quieter than Skip Tutorial (no border, underlined, lighter), both with text contrast of at least 4.5:1 on the card (fu-162, fu-208)', async () => {
      makeTarget();
      await openWithTarget();
      const btn = (t: string) => Array.from(fx.nativeElement.querySelectorAll('button') as NodeListOf<HTMLElement>).find(b => b.textContent!.trim() === t)!;
      const card = fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
      const a = getComputedStyle(btn('Skip Tutorial'));
      const b = getComputedStyle(btn('Skip All'));
      expect(b.color).toBe(a.color);
      expect(a.textDecorationLine).not.toBe('underline');
      expect(b.borderTopColor).toBe('rgba(0, 0, 0, 0)');
      expect(b.textDecorationLine).toBe('underline');
      expect(Number(b.fontWeight)).toBeLessThan(Number(a.fontWeight));
      expect(b.backgroundColor).toBe(a.backgroundColor);
      const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const lum = (c: number[]) => { const [r, g, bl] = c.map(v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
      const l2 = lum(rgb(getComputedStyle(card).backgroundColor));
      for (const st of [a, b]) {
        const l1 = lum(rgb(st.color));
        expect((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('the compact card relaxes its spacing to 10px padding and 12px gaps (fu-162)', async () => {
      makeTarget();
      await openWithTarget();
      fx.componentInstance.compact = true;
      fx.detectChanges();
      const card = fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
      expect(getComputedStyle(card).paddingTop).toBe('10px');
      expect(getComputedStyle(card.querySelector('.progress-bar') as HTMLElement).marginBottom).toBe('12px');
      expect(getComputedStyle(card.querySelector('.tooltip-content') as HTMLElement).marginBottom).toBe('12px');
    });

    it('keeps today\'s behaviour (no Go back card) for a tutorial with no mapped page', async () => {
      service.getCurrentTutorialPage.and.returnValue(null);
      makeTarget();
      await openWithTarget();
      target.remove();
      await settle();
      fx.detectChanges();
      expect(text()).toBe('d0');
      expect(labels()).not.toContain('Go back');
    });
  });

  it('Tab cycles only through the skip link and the card buttons, never the page controls', () => {
    open(2);
    expect(labels()).toEqual(['Skip Tutorial', 'Skip All', 'Next →']);
    box.focus();
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { expect(press('Tab').defaultPrevented).toBeTrue(); seen.push(focusedLabel()); }
    // fu-151: the primary button is the first card stop after the skip link; the rest follow in visual order.
    expect(seen).toEqual(['SKIP', 'Next →', 'Skip Tutorial', 'Skip All', 'SKIP', 'Next →']);
  });

  it('Escape, Shift+Escape and Enter stand down while another aria-modal dialog is open (fu-154)', async () => {
    open(2);
    const dlg = document.createElement('div');
    dlg.setAttribute('aria-modal', 'true');
    dlg.style.cssText = 'position:fixed;top:0;left:0;width:100px;height:100px';
    document.body.appendChild(dlg);
    try {
      press('Escape');
      press('Escape', { shiftKey: true });
      expect(fx.componentInstance.confirmingSkipAll).toBeFalse();
      press('Escape', { shiftKey: true });
      press('Enter');
      expect(service.skipTutorial).not.toHaveBeenCalled();
      expect(service.skipAllTutorials).not.toHaveBeenCalled();
      expect(service.nextStep).not.toHaveBeenCalled();
    } finally {
      dlg.remove();
    }
    // The watcher stamps the close; a keydown made after that stamp is the page's own, not the dialog's.
    await new Promise(r => setTimeout(r, 20));
    press('Enter');
    expect(service.nextStep).toHaveBeenCalled();
  });

  it('card and arrow carry the placing class until the card was placed, then lose it (fu-156)', () => {
    const target = document.createElement('div');
    target.id = 'fu156-target';
    target.style.cssText = 'position:fixed;top:200px;left:500px;width:100px;height:100px';
    document.body.appendChild(target);
    try {
      const t = tutorialOf(1);
      t.steps[0].targetElement = '#fu156-target';
      tutorial$.next(t);
      fx.detectChanges();
      const card = () => fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
      const arrow = () => fx.nativeElement.querySelector('.pointer-arrow') as HTMLElement | null;
      fx.componentInstance.tooltipReady = false;
      fx.detectChanges();
      expect(card().classList.contains('placing')).toBeTrue();
      expect(arrow()).not.toBeNull();
      expect(arrow()!.classList.contains('placing')).toBeTrue();
      fx.componentInstance.tooltipReady = true;
      fx.detectChanges();
      expect(card().classList.contains('placing')).toBeFalse();
      expect(arrow()!.classList.contains('placing')).toBeFalse();
    } finally {
      target.remove();
    }
  });

  it('while placing the card is inert: Tab never reaches a card button and a button cannot take focus (fu-156)', () => {
    open(2);
    fx.componentInstance.tooltipReady = false;
    fx.detectChanges();
    const card = fx.nativeElement.querySelector('.tutorial-tooltip') as HTMLElement;
    expect(card.hasAttribute('inert')).toBeTrue();
    box.focus();
    for (let i = 0; i < 4; i++) {
      press('Tab');
      expect(card.contains(document.activeElement)).toBeFalse();
    }
    expect(focusedLabel()).toBe('SKIP');
    (card.querySelector('.btn-primary') as HTMLElement).focus();
    expect(card.contains(document.activeElement)).toBeFalse();
    press('Enter', {}, document.activeElement as HTMLElement);
    expect(service.nextStep).not.toHaveBeenCalled();
    fx.componentInstance.tooltipReady = true;
    fx.detectChanges();
    expect(card.hasAttribute('inert')).toBeFalse();
    // Focus is still on the skip link (the inert button never took it), so one Tab reaches the primary button.
    press('Tab');
    expect(focusedLabel()).toBe('Next →');
  });

  it('registers no keydown listener on window (the one otherModalOpen path watches the DOM instead) (fu-159)', () => {
    const add = spyOn(window, 'addEventListener').and.callThrough();
    const other = TestBed.createComponent(TutorialOverlayComponent);
    other.detectChanges();
    tutorial$.next(tutorialOf(2));
    other.detectChanges();
    expect(add.calls.allArgs().filter(a => a[0] === 'keydown').length).toBe(0);
    other.destroy();
  });

  it('a dialog that already closed (seen by the watcher) does not block a later Escape (fu-159)', async () => {
    open(2);
    const dlg = document.createElement('div');
    dlg.setAttribute('aria-modal', 'true');
    dlg.style.cssText = 'position:fixed;top:0;left:0;width:100px;height:100px';
    document.body.appendChild(dlg);
    await Promise.resolve();
    dlg.remove();
    await new Promise<void>(r => setTimeout(r, 5));
    press('Escape');
    expect(service.skipTutorial).toHaveBeenCalledTimes(1);
  });

  it('Escape is not taken for the tutorial when a dialog closes itself on that same keydown first (fu-156)', async () => {
    open(2);
    const dlg = document.createElement('div');
    dlg.setAttribute('aria-modal', 'true');
    dlg.style.cssText = 'position:fixed;top:0;left:0;width:100px;height:100px';
    document.body.appendChild(dlg);
    // A new task, as a real keypress is: under zone.js the awaited microtask can run before the native MutationObserver delivers, so one microtask is not enough.
    await new Promise<void>(r => setTimeout(r, 0));
    // Capture phase on document runs before the overlay's bubble listener: the dialog is already gone when the overlay looks.
    // A synchronous dispatch runs no microtask checkpoint, so the observer has not delivered the close; otherModalOpen drains it itself (fu-161).
    const selfClose = (e: KeyboardEvent) => { if (e.key === 'Escape') dlg.remove(); };
    document.addEventListener('keydown', selfClose, true);
    try {
      press('Escape');
      expect(dlg.isConnected).toBeFalse();
      expect(service.skipTutorial).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener('keydown', selfClose, true);
      dlg.remove();
    }
  });

  it('Shift+Tab cycles backwards through the same stops', () => {
    open(2);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) { press('Tab', { shiftKey: true }); seen.push(focusedLabel()); }
    expect(seen).toEqual(['Skip All', 'Skip Tutorial', 'Next →', 'SKIP']);
  });

  it('after the skip link moved focus to MAIN, the next Tab goes to the first card button and the tutorial stays open', () => {
    open(2);
    main.focus();
    press('Tab');
    expect(focusedLabel()).toBe('Next →');
    main.focus();
    press('Tab', { shiftKey: true });
    expect(focusedLabel()).toBe('SKIP');
    expect(service.skipTutorial).not.toHaveBeenCalled();
    expect(fx.nativeElement.querySelector('.tutorial-overlay')).not.toBeNull();
  });

  it('Tab is left alone and focus not moved while the overlay host is hidden (below 900px, rev_d2931b9c9c4f-1)', () => {
    open(2);
    (fx.nativeElement as HTMLElement).style.display = 'none';
    box.focus();
    const e = press('Tab');
    expect(e.defaultPrevented).toBeFalse();
    expect(document.activeElement).toBe(box);
    const s = press('Tab', { shiftKey: true });
    expect(s.defaultPrevented).toBeFalse();
    expect(document.activeElement).toBe(box);
  });

  it('Tab is left alone while another visible aria-modal dialog is open (rev_5c7fff4897b1-1)', () => {
    open(2);
    const dlg = document.createElement('div');
    dlg.setAttribute('aria-modal', 'true');
    dlg.textContent = 'Welcome back';
    const cont = document.createElement('button');
    cont.textContent = 'Continue';
    dlg.appendChild(cont);
    document.body.appendChild(dlg);
    try {
      cont.focus();
      const e = press('Tab');
      expect(e.defaultPrevented).toBeFalse();
      expect(document.activeElement).toBe(cont);
    } finally {
      dlg.remove();
    }
  });

  it('Tab is left alone when no tutorial is open', () => {
    expect(press('Tab').defaultPrevented).toBeFalse();
  });

  it('Enter on a page checkbox neither advances nor ends a single-step tutorial', () => {
    open(1);
    box.focus();
    const e = press('Enter', {}, box);
    expect(e.defaultPrevented).toBeFalse();
    expect(service.nextStep).not.toHaveBeenCalled();
    expect(fx.nativeElement.querySelector('.tutorial-overlay')).not.toBeNull();
  });

  it('Enter on a page button does not advance the tutorial; Enter with focus on MAIN still does', () => {
    open(2);
    press('Enter', {}, pageBtn);
    expect(service.nextStep).not.toHaveBeenCalled();
    press('Enter', {}, main);
    expect(service.nextStep).toHaveBeenCalledTimes(1);
  });

  it('Enter on a card button is left to its own click (no double advance)', () => {
    open(2);
    const next = fx.nativeElement.querySelector('.btn-primary') as HTMLElement;
    const e = press('Enter', {}, next);
    expect(e.defaultPrevented).toBeFalse();
    expect(service.nextStep).not.toHaveBeenCalled();
  });

  it('fu-320: a reduced-motion rule makes .tutorial-highlight steady and wins over its infinite pulse', () => {
    // The fixture from beforeEach has put the component's styles in the page. Rules with the same selector and the same
    // weight: the last one wins, so the reduced-motion rule must come after the infinite pulse.
    const found: { reduced: boolean; text: string; important: boolean }[] = [];
    const walk = (rules: CSSRuleList, reduced: boolean) => {
      for (const r of Array.from(rules)) {
        if (r instanceof CSSMediaRule) {
          walk(r.cssRules, reduced || /prefers-reduced-motion:\s*reduce/.test(r.conditionText));
        } else if (r instanceof CSSStyleRule && r.selectorText === '.tutorial-highlight' && r.style.animationName) {
          found.push({
            reduced, text: r.style.animationName + ' ' + r.style.animationIterationCount,
            important: r.style.getPropertyPriority('animation-name') === 'important'
          });
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { walk(sheet.cssRules, false); } catch { /* cross-origin sheet */ }
    }
    expect(found.some((f) => !f.reduced && f.important && /infinite/.test(f.text))).withContext('the pulse for everyone else').toBeTrue();
    const last = found[found.length - 1];
    expect(last.reduced).withContext('the reduced-motion rule comes last').toBeTrue();
    expect(last.text).toContain('none');
    expect(last.important).toBeTrue();
  });

  it('the step counter has a data-testid="tutorial-step" hook that follows the step', () => {
    open(3);
    const label = () => (fx.nativeElement.querySelector('[data-testid="tutorial-step"]') as HTMLElement).textContent!.trim();
    expect(label()).toBe('Step 1 / 3');
    index$.next(2);
    fx.detectChanges();
    expect(label()).toBe('Step 3 / 3');
  });
});
