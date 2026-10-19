import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { PrestigePageComponent } from '../components/prestige-page/prestige-page.component';

// Lazy-loaded page module (Q-25). Loaded on first visit by LazyPageDirective.
@NgModule({
  declarations: [PrestigePageComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class PrestigeModule {}
