import { trackByValue, trackByIndex, trackById } from '../track-by';
import { Component, EventEmitter, OnDestroy, OnInit, Output, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { SaveSlotManagerService, SaveSlot } from '../../services/save-slot-manager.service';
import { CLASSES, CLASS_INFO } from '../../models/class.model';
import { AbilityDef, CLASS_ABILITY_IDS, ClassId, getAbility, isClassId } from '../../engine/abilities';
import { heroImageUrl, HERO_IDS } from '../../data/creature-art';
import { zoneForLevel } from '../../engine/zones';
import { checkImportText, MAX_IMPORT_BYTES } from '../../services/save-load.service';
import { environment } from '../../../environments/environment';

@Component({
    selector: 'app-main-menu',
    templateUrl: './main-menu.component.html',
    styleUrls: ['./main-menu.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class MainMenuComponent implements OnInit, OnDestroy {
  readonly trackByValue = trackByValue;
  readonly trackByIndex = trackByIndex;
  readonly trackById = trackById;
  saveSlots: SaveSlot[] = [];
  /** fu-188 r2 (OnPush): accessors, so a write from outside the component also marks the view. */
  get showClassSelection(): boolean { return this._showClassSelection; }
  set showClassSelection(v: boolean) { if (v !== this._showClassSelection) { this._showClassSelection = v; this.cdr.markForCheck(); } }
  private _showClassSelection = false;
  get selectedSlot(): number | null { return this._selectedSlot; }
  set selectedSlot(v: number | null) { if (v !== this._selectedSlot) { this._selectedSlot = v; this.cdr.markForCheck(); } }
  private _selectedSlot: number | null = null;
  availableClasses = CLASSES;
  /** Emits the chosen class id when a new game starts (D7). */
  @Output() classSelected = new EventEmitter<ClassId>();
  readonly showDevTools = !environment.production;
  /** Slot awaiting an in-UI delete confirmation. */
  confirmingDelete: number | null = null;
  /** Message from the last import/export/restore action. */
  notice: { slot: number; text: string; error: boolean } | null = null;

  /** Import waiting for the player to confirm replacing an existing save (ONB-3). */
  pendingImport: { slot: number; file: File; input: HTMLInputElement } | null = null;
  /** Pre-check of an import file's text (error message or null); replaceable in tests. */
  validateImport: (text: string) => string | null = checkImportText;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private saveSlotManager: SaveSlotManagerService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSlots();
    this.verifySlots();
  }

  ngOnDestroy(): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
  }

  /**
   * ONB-7: check every saved slot when the menu opens, so a damaged save shows as damaged
   * before the player clicks it, and a silent fall back to the backup is announced.
   */
  private verifySlots(): void {
    const previous = this.saveSlotManager.getCurrentSlotValue?.() ?? null;
    let changed = false;
    for (const slot of this.saveSlots) {
      if (!slot.exists || slot.corrupt) continue;
      const data = this.saveSlotManager.loadSlot(slot.slot);
      const stamp = slot.metadata?.timestamp ?? 0;
      if (!data) {
        changed = true;
      } else if (stamp && data.timestamp && data.timestamp < stamp - 1000) {
        changed = true;
        this.setNotice(slot.slot, 'Your latest save was damaged, so your previous save from '
          + this.timeAgo(data.timestamp) + ' was loaded.', true, false);
      }
    }
    if (previous !== null) this.saveSlotManager.setCurrentSlot(previous);
    if (changed) {
      const keep = this.notice;
      this.loadSlots();
      this.notice = keep;
    }
  }

  /** Slots to show: every used slot plus only the first empty one (ONB-5, Q-30). */
  get visibleSlots(): SaveSlot[] {
    let seenEmpty = false;
    return this.saveSlots.filter(s => {
      if (s.exists) return true;
      if (seenEmpty) return false;
      seenEmpty = true;
      return true;
    });
  }

  get hiddenEmptyCount(): number {
    return this.saveSlots.length - this.visibleSlots.length;
  }

  private setNotice(slot: number, text: string, error: boolean, autoClear = true): void {
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.notice = { slot, text, error };
    this.cdr.markForCheck();
    if (autoClear) {
      this.noticeTimer = setTimeout(() => { this.notice = null; this.cdr.markForCheck(); }, 6000);
    }
  }

  loadSlots(): void {
    this.saveSlots = this.saveSlotManager.getAllSlots();
    this.cdr.markForCheck();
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
    // AUD-S3: one confirmation per slot at a time.
    this.cancelImport();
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
    this.setNotice(slot, ok ? 'Backup restored.' : 'No readable backup was found.', !ok);
    this.loadSlots();
  }

  onExport(slot: number): void {
    const ok = this.saveSlotManager.exportSlot(slot);
    this.setNotice(slot, ok ? 'Save exported. Check your downloads folder for the .json file.' : 'Nothing valid to export.', !ok);
  }

  async onImportFile(slot: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (!file) return;
    const existing = this.saveSlots.find(s => s.slot === slot);
    if (existing && existing.exists) {
      // AUD-S4: validate first; a bad file shows its error and never asks to replace.
      let error: string | null;
      try {
        error = file.size > MAX_IMPORT_BYTES ? 'That file is too large to be a save.' : this.validateImport(await file.text());
      } catch {
        error = 'Could not read that file.';
      }
      if (error) {
        try { input.value = ''; } catch { /* harmless */ }
        this.setNotice(slot, 'Import failed: ' + error, true);
        return;
      }
      // ONB-3: replacing a save needs a second click. AUD-S3: close a delete prompt first.
      this.confirmingDelete = null;
      this.pendingImport = { slot, file, input };
      this.cdr.markForCheck();
      return;
    }
    return this.runImport(slot, file, input);
  }

  confirmImport(): Promise<void> {
    const p = this.pendingImport;
    this.pendingImport = null;
    return p ? this.runImport(p.slot, p.file, p.input) : Promise.resolve();
  }

  cancelImport(): void {
    if (this.pendingImport) {
      try { this.pendingImport.input.value = ''; } catch { /* harmless */ }
    }
    this.pendingImport = null;
  }

  private async runImport(slot: number, file: File, input: HTMLInputElement): Promise<void> {
    const result = await this.saveSlotManager.importSlot(file, slot);
    try { input.value = ''; } catch { /* some browsers refuse; harmless */ }
    if (result.ok) this.setNotice(slot, 'Save imported.', false);
    else this.setNotice(slot, 'Import failed: ' + result.error, true);
    this.loadSlots();
  }

  classInfo(classId: string) {
    return CLASS_INFO[isClassId(classId) ? classId : 'warrior'];
  }

  /** The class's five skills, in unlock order. */
  private classSkillCache = new Map<string, AbilityDef[]>();
  classSkills(classId: string): AbilityDef[] {
    let list = this.classSkillCache.get(classId);
    if (!list) {
      list = CLASS_ABILITY_IDS[isClassId(classId) ? classId : 'warrior'].map(id => getAbility(id)!);
      this.classSkillCache.set(classId, list);
    }
    return list;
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
