import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { SmithingComponent } from '../components/smithing/smithing.component';

// Lazy-loaded page module (Q-25). Loaded on first visit by LazyPageDirective.
@NgModule({
  declarations: [SmithingComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class SmithingModule {}
