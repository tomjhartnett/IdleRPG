import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { SaveSlotManagerService, SaveSlot } from '../../services/save-slot-manager.service';
import { CLASSES, CLASS_INFO } from '../../models/class.model';
import { AbilityDef, CLASS_ABILITY_IDS, ClassId, getAbility, isClassId } from '../../engine/abilities';
import { heroImageUrl, HERO_IDS } from '../../data/creature-art';
import { zoneForLevel } from '../../engine/zones';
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

  readonly heroIds = HERO_IDS;
  heroUrl(id: string): string { return heroImageUrl(id); }

  /** Hide an image that failed to load (ability art may not exist yet). */
  hideBroken(event: Event): void {
    (event.target as HTMLElement).style.visibility = 'hidden';
  }

  slotClassName(slot: SaveSlot): string {
    const id = slot.metadata?.classId;
    return id && isClassId(id) ? CLASS_INFO[id].name : '';
  }

  slotZone(slot: SaveSlot): string {
    const lvl = slot.metadata?.playerLevel;
    return lvl ? zoneForLevel(lvl).name : '';
  }

  /** "Reforge +3" when reforged, else the main-hand tier, else empty. */
  slotGear(slot: SaveSlot): string {
    const m = slot.metadata;
    if (!m) return '';
    if (m.reforgeRank && m.reforgeRank > 0) return 'Reforge +' + m.reforgeRank;
    return m.weaponTier ? m.weaponTier + ' weapon' : '';
  }

  /** "2h ago" style relative time. */
  timeAgo(timestamp: number, now: number = Date.now()): string {
    if (!timestamp) return '';
    const sec = Math.max(0, Math.floor((now - timestamp) / 1000));
    if (sec < 60) return 'just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return min + 'm ago';
    const hr = Math.floor(min / 60);
    if (hr < 24) return hr + 'h ago';
    return Math.floor(hr / 24) + 'd ago';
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
