import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SaveSlotManagerService, SaveSlot } from '../../services/save-slot-manager.service';
import { CLASSES } from '../../models/class.model';

@Component({
  selector: 'app-main-menu',
  templateUrl: './main-menu.component.html',
  styleUrls: ['./main-menu.component.css']
})
export class MainMenuComponent implements OnInit {
  saveSlots: SaveSlot[] = [];
  showClassSelection = false;
  selectedSlot: number | null = null;
  availableClasses = CLASSES;

  constructor(
    private saveSlotManager: SaveSlotManagerService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSlots();
  }

  loadSlots(): void {
    this.saveSlots = this.saveSlotManager.getAllSlots();
  }

  onNewGame(slot: number): void {
    this.selectedSlot = slot;
    this.showClassSelection = true;
  }

  onLoadGame(slot: number): void {
    this.selectedSlot = slot;
    const data = this.saveSlotManager.loadSlot(slot);
    if (data) {
      this.saveSlotManager.setCurrentSlot(slot);
      this.router.navigate(['/game', slot]).then();
    }
  }

  onDeleteSave(slot: number, event: Event): void {
    event.stopPropagation();

    if (confirm('Are you sure you want to delete this save?')) {
      this.saveSlotManager.deleteSlot(slot);
      this.loadSlots();
    }
  }

  onClassSelected(classId: string): void {
    if (this.selectedSlot === null) return;

    this.saveSlotManager.createNewGame(this.selectedSlot);
    this.saveSlotManager.setCurrentSlot(this.selectedSlot);

    // Navigate to game URL with class query param
    this.router.navigate(['/game', this.selectedSlot], {
      queryParams: { class: classId }
    }).then();
  }

  onCancelClassSelection(): void {
    this.showClassSelection = false;
    this.selectedSlot = null;
  }

  formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toLocaleString();
  }

  getSlotTitle(slot: SaveSlot): string {
    if (!slot.exists) {
      return 'Empty Slot';
    }
    return `Level ${slot.metadata?.playerLevel || '?'} - ${slot.metadata?.totalKills || 0} kills`;
  }

  goToDevTools(): void {
    this.router.navigate(['/dev']);
  }
}

