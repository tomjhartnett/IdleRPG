import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TutorialOverlayComponent } from '../components/tutorial-overlay/tutorial-overlay.component';

// Lazy-loaded tutorial overlay (fu-257): keeps it out of the initial bundle. Loaded by LazyPageDirective.
@NgModule({
  declarations: [TutorialOverlayComponent],
  imports: [CommonModule]
})
export class TutorialModule {}
