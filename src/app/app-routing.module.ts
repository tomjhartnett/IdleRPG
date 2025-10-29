import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
  { path: '', redirectTo: '/menu', pathMatch: 'full' },
  { path: 'menu', children: [] }, // Handled by AppComponent
  { path: 'dev', children: [] }, // Dev page for balance testing
  { path: 'game/:slot', children: [] } // Game with slot parameter
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })],
  exports: [RouterModule]
})
export class AppRoutingModule { }

