import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { ResearchBankComponent } from '../components/research-bank/research-bank.component';

// Lazy-loaded page module (Q-25). Loaded on first visit by LazyPageDirective.
@NgModule({
  declarations: [ResearchBankComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class ResearchModule {}
