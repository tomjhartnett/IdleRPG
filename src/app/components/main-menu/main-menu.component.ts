import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { SaveSlotManagerService, SaveSlot } from '../../services/save-slot-manager.service';
import { CLASSES, CLASS_INFO } from '../../models/class.model';
import { AbilityDef, CLASS_ABILITY_IDS, ClassId, getAbility, isClassId } from '../../engine/abilities';
import { environment } from '../../../environments/environment';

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
  /** Emits the chosen class id when a new game starts (D7). */
  @Output() classSelected = new EventEmitter<ClassId>();
  readonly showDevTools = !environment.production;
  /** Slot awaiting an in-UI delete confirmation. */
  confirmingDelete: number | null = null;
  /** Message from the last import/export/restore action. */
  notice: { slot: number; text: string; error: boolean } | null = null;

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
    } else {
      // The load failed and the slot is now flagged damaged: refresh to show the options.
      this.loadSlots();
    }
  }

  /** First click asks for confirmation inside the UI; confirmDelete does the delete. */
  onDeleteSave(slot: number): void {
    this.confirmingDelete = slot;
  }

  confirmDelete(slot: number): void {
    this.saveSlotManager.deleteSlot(slot);
    this.confirmingDelete = null;
    this.notice = null;
    this.loadSlots();
  }

  cancelDelete(): void {
    this.confirmingDelete = null;
  }

  onRestoreBackup(slot: number): void {
    const ok = this.saveSlotManager.restoreBackup(slot);
    this.notice = { slot, error: !ok, text: ok ? 'Backup restored.' : 'No readable backup was found.' };
    this.loadSlots();
  }

  onExport(slot: number): void {
    const ok = this.saveSlotManager.exportSlot(slot);
    this.notice = { slot, error: !ok, text: ok ? 'Save exported.' : 'Nothing valid to export.' };
  }

  async onImportFile(slot: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (!file) return;
    const result = await this.saveSlotManager.importSlot(file, slot);
    try { input.value = ''; } catch { /* some browsers refuse; harmless */ }
    this.notice = result.ok
      ? { slot, error: false, text: 'Save imported.' }
      : { slot, error: true, text: 'Import failed: ' + result.error };
    this.loadSlots();
  }

  classInfo(classId: string) {
    return CLASS_INFO[isClassId(classId) ? classId : 'warrior'];
  }

  /** The class's five skills, in unlock order. */
  classSkills(classId: string): AbilityDef[] {
    return CLASS_ABILITY_IDS[isClassId(classId) ? classId : 'warrior'].map(id => getAbility(id)!);
  }

  onClassSelected(classId: string): void {
    if (this.selectedSlot === null) return;
    if (isClassId(classId)) this.classSelected.emit(classId);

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
