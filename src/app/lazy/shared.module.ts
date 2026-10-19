import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventorySlotComponent } from '../components/inventory-slot/inventory-slot.component';
import { CompactNumberPipe } from '../pipes/compact-number.pipe';

// Declarations used by both AppModule views and the lazy page modules.
@NgModule({
  declarations: [InventorySlotComponent, CompactNumberPipe],
  imports: [CommonModule],
  exports: [InventorySlotComponent, CompactNumberPipe]
})
export class SharedModule {}
