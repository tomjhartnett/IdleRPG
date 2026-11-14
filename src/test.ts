// This file is required by karma.conf.js and loads recursively all the .spec and framework files

import 'zone.js/testing';
import { NgModule, provideZoneChangeDetection } from '@angular/core';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

/**
 * Angular 21 made zoneless change detection the default, for TestBed as well. The app still
 * bootstraps with zone change detection (main.ts: provideZoneChangeDetection()), so the specs
 * must run the same way: zoneless fixtures refresh only views marked dirty, while the specs
 * (written for zone CD) set component state directly and then call fixture.detectChanges().
 */
@NgModule({ providers: [provideZoneChangeDetection()] })
class ZoneChangeDetectionTestingModule {}

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  [BrowserDynamicTestingModule, ZoneChangeDetectionTestingModule],
  platformBrowserDynamicTesting(),
);

/**
 * Make the whole suite deterministic.
 *
 * A lot of this codebase reads Math.random (item quality, rarity rolls, crits,
 * dodge, set drops), and several specs assert on the *variety* those rolls
 * produce. With a real RNG those assertions flake: 20 draws can legitimately
 * collide on one bucket and fail an otherwise-correct build.
 *
 * Each spec gets its own stream, seeded from a hash of its full name, so:
 *  - different tests still see different sequences,
 *  - the same test sees the same sequence on every run and every machine,
 *  - a failure is reproducible rather than a coin flip.
 *
 * Tests that need a specific stream can still wrap a block in withSeededRandom().
 */
const originalRandom = Math.random;

function seedFromString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

beforeEach(function (this: unknown) {
  const spec = (jasmine as any).currentTest?.fullName
    ?? (globalThis as any).__karma__?.config?.args?.[0]
    ?? 'default';

  let state = seedFromString(String(spec));
  Math.random = () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
});

afterEach(() => {
  Math.random = originalRandom;
});
