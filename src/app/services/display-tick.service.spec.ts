import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { DisplayTickService, DISPLAY_TICK_MS } from './display-tick.service';

describe('DisplayTickService', () => {
  let service: DisplayTickService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DisplayTickService);
  });

  it('runs one interval for several subscribers', fakeAsync(() => {
    const spy = spyOn(window, 'setInterval').and.callThrough();
    let a = 0;
    let b = 0;
    const sa = service.tick$.subscribe(() => a++);
    const sb = service.tick$.subscribe(() => b++);
    tick(DISPLAY_TICK_MS * 2);
    expect(a).toBe(2);
    expect(b).toBe(2);
    expect(spy.calls.count()).toBe(1);
    sa.unsubscribe();
    sb.unsubscribe();
  }));

  it('stops the timer when the last subscriber leaves', fakeAsync(() => {
    const clearSpy = spyOn(window, 'clearInterval').and.callThrough();
    let a = 0;
    const sa = service.tick$.subscribe(() => a++);
    const sb = service.tick$.subscribe();
    tick(DISPLAY_TICK_MS);
    sa.unsubscribe();
    tick(DISPLAY_TICK_MS);
    expect(a).toBe(1);
    expect(clearSpy).not.toHaveBeenCalled();
    sb.unsubscribe();
    // the last unsubscribe must clear the interval (fakeAsync alone silently flushes a leaked one)
    expect(clearSpy).toHaveBeenCalledTimes(1);
  }));

  it('starts again for a later subscriber', fakeAsync(() => {
    const s1 = service.tick$.subscribe();
    s1.unsubscribe();
    let n = 0;
    const s2 = service.tick$.subscribe(() => n++);
    tick(DISPLAY_TICK_MS);
    expect(n).toBe(1);
    s2.unsubscribe();
  }));
});
