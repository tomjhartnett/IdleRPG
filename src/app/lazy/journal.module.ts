import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { JournalComponent } from '../components/journal/journal.component';

// Lazy-loaded page module (Q-25). Loaded on first visit by LazyPageDirective.
@NgModule({
  declarations: [JournalComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class JournalModule {}
