import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InventorySlotComponent } from '../components/inventory-slot/inventory-slot.component';
import { CompactNumberPipe } from '../pipes/compact-number.pipe';
import { TooltipComponent } from '../components/tooltip/tooltip.component';

// Declarations used by both AppModule views and the lazy page modules.
@NgModule({
  declarations: [InventorySlotComponent, CompactNumberPipe, TooltipComponent],
  imports: [CommonModule],
  exports: [InventorySlotComponent, CompactNumberPipe, TooltipComponent]
})
export class SharedModule {}
