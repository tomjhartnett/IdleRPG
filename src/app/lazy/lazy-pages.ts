import { Type } from '@angular/core';
import { devLoader } from './dev-loader';

export interface LazyPageResult { module: Type<unknown>; component: Type<unknown>; }
export type LazyPageLoader = () => Promise<LazyPageResult>;

const load = <M, C>(mod: Promise<M>, comp: Promise<C>, pickModule: (m: M) => Type<unknown>, pickComponent: (c: C) => Type<unknown>): Promise<LazyPageResult> =>
  Promise.all([mod, comp]).then(([m, c]) => ({ module: pickModule(m), component: pickComponent(c) }));

export const LAZY_PAGES: Record<string, LazyPageLoader | null> = {
  dev: devLoader,
  prestige: () => load(import('./prestige.module'), import('../components/prestige-page/prestige-page.component'), m => m.PrestigeModule, c => c.PrestigePageComponent),
  relics: () => load(import('./relics.module'), import('../components/relic-page/relic-page.component'), m => m.RelicsModule, c => c.RelicPageComponent),
  smithing: () => load(import('./smithing.module'), import('../components/smithing/smithing.component'), m => m.SmithingModule, c => c.SmithingComponent),
  journal: () => load(import('./journal.module'), import('../components/journal/journal.component'), m => m.JournalModule, c => c.JournalComponent),
  research: () => load(import('./research.module'), import('../components/research-bank/research-bank.component'), m => m.ResearchModule, c => c.ResearchBankComponent)
};
