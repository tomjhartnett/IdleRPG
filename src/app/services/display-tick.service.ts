import { Injectable, NgZone } from '@angular/core';
import { interval, Observable } from 'rxjs';
import { share } from 'rxjs/operators';

export const DISPLAY_TICK_MS = 250;

/**
 * One 250 ms timer shared by every timer-driven panel. Started on the first subscriber and
 * stopped when the last one leaves. Runs outside the Angular zone, so a tick does not trigger an
 * app-wide check; a panel redraws itself (detectChanges) only when its own signature moved.
 */
@Injectable({ providedIn: 'root' })
export class DisplayTickService {
  readonly tick$: Observable<number>;

  constructor(zone: NgZone) {
    this.tick$ = new Observable<number>(subscriber =>
      zone.runOutsideAngular(() => interval(DISPLAY_TICK_MS).subscribe(subscriber))
    ).pipe(share());
  }
}
