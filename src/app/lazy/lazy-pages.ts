import { Type } from '@angular/core';
import { devLoader } from './dev-loader';

export interface LazyPageResult { module: Type<unknown>; component: Type<unknown>; }
export type LazyPageLoader = () => Promise<LazyPageResult>;

const load = <M, C>(mod: Promise<M>, comp: Promise<C>, mk: string, ck: string): Promise<LazyPageResult> =>
  Promise.all([mod, comp]).then(([m, c]) => ({ module: (m as any)[mk], component: (c as any)[ck] }));

export const LAZY_PAGES: Record<string, LazyPageLoader | null> = {
  dev: devLoader,
  prestige: () => load(import('./prestige.module'), import('../components/prestige-page/prestige-page.component'), 'PrestigeModule', 'PrestigePageComponent'),
  relics: () => load(import('./relics.module'), import('../components/relic-page/relic-page.component'), 'RelicsModule', 'RelicPageComponent'),
  smithing: () => load(import('./smithing.module'), import('../components/smithing/smithing.component'), 'SmithingModule', 'SmithingComponent'),
  journal: () => load(import('./journal.module'), import('../components/journal/journal.component'), 'JournalModule', 'JournalComponent'),
  research: () => load(import('./research.module'), import('../components/research-bank/research-bank.component'), 'ResearchModule', 'ResearchBankComponent')
};
