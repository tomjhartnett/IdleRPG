import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { TutorialService, Tutorial, TutorialStep } from '../../services/tutorial.service';
import { Subject, takeUntil, combineLatest } from 'rxjs';

@Component({
  selector: 'app-tutorial-overlay',
  templateUrl: './tutorial-overlay.component.html',
  styleUrls: ['./tutorial-overlay.component.css']
})
export class TutorialOverlayComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentTutorial: Tutorial | null = null;
  currentStep: TutorialStep | null = null;
  currentStepIndex: number = 0;
  totalSteps: number = 0;

  highlightElement: HTMLElement | null = null;
  highlightRect: DOMRect | null = null;
  tooltipPosition: { top: string; left: string; } = { top: '50%', left: '50%' };
  private previousHighlightElement: HTMLElement | null = null;

  constructor(private tutorialService: TutorialService) {}

  ngOnInit(): void {
    combineLatest([
      this.tutorialService.getCurrentTutorial(),
      this.tutorialService.getCurrentStepIndex()
    ]).pipe(takeUntil(this.destroy$)).subscribe(([tutorial, stepIndex]) => {
      this.currentTutorial = tutorial;
      this.currentStepIndex = stepIndex;

      if (tutorial) {
        this.totalSteps = tutorial.steps.length;
        this.currentStep = tutorial.steps[stepIndex];
        this.updateHighlight();
      } else {
        // Tutorial ended - clean up highlight
        if (this.previousHighlightElement) {
          this.previousHighlightElement.classList.remove('tutorial-highlight');
          this.previousHighlightElement = null;
        }
        this.currentStep = null;
        this.highlightElement = null;
        this.highlightRect = null;
      }
    });
  }

  ngOnDestroy(): void {
    // Clean up highlight class
    if (this.previousHighlightElement) {
      this.previousHighlightElement.classList.remove('tutorial-highlight');
      this.previousHighlightElement = null;
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.currentStep) {
      this.updateHighlight();
    }
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnterKey(event: KeyboardEvent): void {
    if (this.currentTutorial) {
      event.preventDefault();
      this.next();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event: KeyboardEvent): void {
    if (this.currentTutorial && this.currentTutorial.skippable) {
      event.preventDefault();
      this.skip();
    }
  }

  @HostListener('document:keydown.shift.escape', ['$event'])
  onShiftEscapeKey(event: KeyboardEvent): void {
    if (this.currentTutorial) {
      event.preventDefault();
      this.skipAll();
    }
  }

  next(): void {
    if (this.currentStep?.action) {
      this.currentStep.action();
    }
    this.tutorialService.nextStep();
  }

  previous(): void {
    this.tutorialService.previousStep();
  }

  /** Skipping one tutorial is harmless (later ones still show), so it needs no confirmation. */
  skip(): void {
    this.confirmingSkipAll = false;
    this.tutorialService.skipTutorial();
  }

  /**
   * Two-step, in-page confirmation. window.confirm() froze the page under headless Chrome
   * (a native modal nobody answers), so the first click only arms the button.
   */
  confirmingSkipAll = false;

  skipAll(): void {
    if (!this.confirmingSkipAll) {
      this.confirmingSkipAll = true;
      return;
    }
    this.confirmingSkipAll = false;
    this.tutorialService.skipAllTutorials();
  }

  cancelSkipAll(): void {
    this.confirmingSkipAll = false;
  }

  get canGoPrevious(): boolean {
    return this.currentStepIndex > 0;
  }

  get canGoNext(): boolean {
    return this.currentStepIndex < this.totalSteps - 1;
  }

  get isLastStep(): boolean {
    return this.currentStepIndex === this.totalSteps - 1;
  }

  get progressPercent(): number {
    if (this.totalSteps === 0) return 0;
    return ((this.currentStepIndex + 1) / this.totalSteps) * 100;
  }

  private updateHighlight(): void {
    // Remove highlight from previous element
    if (this.previousHighlightElement) {
      this.previousHighlightElement.classList.remove('tutorial-highlight');
      this.previousHighlightElement = null;
    }

    if (!this.currentStep?.targetElement) {
      this.highlightElement = null;
      this.highlightRect = null;
      this.tooltipPosition = { top: '50%', left: '50%' };
      return;
    }

    // Find the target element
    const element = document.querySelector(this.currentStep.targetElement) as HTMLElement;
    if (!element) {
      this.tutorialService.warnMissingTarget(this.currentStep);
      this.highlightElement = null;
      this.highlightRect = null;
      return;
    }

    this.highlightElement = element;
    this.highlightRect = element.getBoundingClientRect();

    // Add highlight class to the actual element
    element.classList.add('tutorial-highlight');
    this.previousHighlightElement = element;

    // Calculate tooltip position based on preferred position
    this.calculateTooltipPosition();
  }

  private calculateTooltipPosition(): void {
    if (!this.highlightRect) return;

    const position = this.currentStep?.position || 'bottom';
    const padding = 20;

    switch (position) {
      case 'top':
        this.tooltipPosition = {
          top: `${this.highlightRect.top - padding}px`,
          left: `${this.highlightRect.left + this.highlightRect.width / 2}px`
        };
        break;
      case 'bottom':
        this.tooltipPosition = {
          top: `${this.highlightRect.bottom + padding}px`,
          left: `${this.highlightRect.left + this.highlightRect.width / 2}px`
        };
        break;
      case 'left':
        this.tooltipPosition = {
          top: `${this.highlightRect.top + this.highlightRect.height / 2}px`,
          left: `${this.highlightRect.left - padding}px`
        };
        break;
      case 'right':
        this.tooltipPosition = {
          top: `${this.highlightRect.top + this.highlightRect.height / 2}px`,
          left: `${this.highlightRect.right + padding}px`
        };
        break;
    }
  }
}

