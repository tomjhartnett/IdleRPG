import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { environment } from '../environments/environment';

const routes: Routes = [
  { path: '', redirectTo: '/menu', pathMatch: 'full' },
  { path: 'menu', children: [] }, // Handled by AppComponent
  ...(environment.production ? [] : [{ path: 'dev', children: [] }]), // Dev page for balance testing (dev builds only)
  { path: 'game/:slot', children: [] }, // Game with slot parameter
  { path: '**', redirectTo: '/menu' } // Unknown URLs fall back to the menu
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })],
  exports: [RouterModule]
})
export class AppRoutingModule { }

