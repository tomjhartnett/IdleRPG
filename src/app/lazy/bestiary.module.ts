import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { PlayerBestiaryComponent } from '../components/player-bestiary/player-bestiary.component';

// Lazy-loaded page module (dc-7). Loaded on first visit by LazyPageDirective.
@NgModule({
  declarations: [PlayerBestiaryComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class BestiaryModule {}
