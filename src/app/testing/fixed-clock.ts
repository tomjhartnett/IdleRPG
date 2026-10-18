// Pins Date.now()/new Date() with jasmine.clock().mockDate (TEST-6).
// Call install() in beforeEach and uninstall() in afterEach; use at(...) to move time.
export const FIXED_NOW = new Date(2026, 5, 1, 12, 0, 0);

export const fixedClock = {
  install(now: Date = FIXED_NOW): void {
    jasmine.clock().install();
    jasmine.clock().mockDate(now);
  },
  at(now: Date | number): void {
    jasmine.clock().mockDate(now instanceof Date ? now : new Date(now));
  },
  uninstall(): void {
    jasmine.clock().uninstall();
  }
};
