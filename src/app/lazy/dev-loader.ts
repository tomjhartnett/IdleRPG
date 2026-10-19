import { LazyPageLoader } from './lazy-pages';

// Dev builds only: production swaps this file for dev-loader.prod.ts so the dev page is not bundled.
export const devLoader: LazyPageLoader | null = () =>
  import('./dev.module').then(m => import('../components/dev-page/dev-page.component').then(c => ({ module: m.DevModule, component: c.DevPageComponent })));
