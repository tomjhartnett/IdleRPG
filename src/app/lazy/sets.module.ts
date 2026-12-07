import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SharedModule } from './shared.module';
import { SetConversionComponent } from '../components/set-conversion/set-conversion.component';
import { LoadoutManagerComponent } from '../components/loadout-manager/loadout-manager.component';

// Lazy-loaded page module (dc-7): Sets page and the Loadouts page share it (the sets page embeds the loadout manager).
@NgModule({
  declarations: [SetConversionComponent, LoadoutManagerComponent],
  imports: [CommonModule, FormsModule, MatIconModule, SharedModule]
})
export class SetsModule {}
