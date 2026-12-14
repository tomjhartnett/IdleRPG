import {Component, ElementRef, EventEmitter, HostListener, OnDestroy, OnInit, Output, ChangeDetectionStrategy, ChangeDetectorRef, DoCheck} from '@angular/core';
import {CombatManagerService} from "../../services/combat-manager.service";
import {ItemFilterService} from "../../services/item-filter.service";
import {RelicManagerService} from "../../services/relic-manager.service";
import {interval, Subscription} from "rxjs";
import {PlayerManagementService} from "../../services/player-management.service";
import {SaveSlotManagerService} from "../../services/save-slot-manager.service";
import {BountyService} from "../../services/bounty.service";
import {AudioService} from "../../services/audio.service";
import {abilitiesForClass} from "../../engine/abilities";
import {FeatureUnlockService, FeatureUnlocks} from "../../services/feature-unlock.service";
import {AchievementService} from "../../services/achievement.service";
import {TutorialService} from "../../services/tutorial.service";

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class HeaderComponent implements OnInit, OnDestroy, DoCheck {
  @Output() pageChange: EventEmitter<string> = new EventEmitter<string>();
  @Output() returnToMenu: EventEmitter<void> = new EventEmitter<void>();
  smithingAlert = false;
  relicAlert    = false;
  prestigeAlert = false;
  bestiaryAlert = false;
  currentPage: string = 'home';
  private subs = new Subscription();

  get smithingUnlocked(): boolean {
    return this.playerService.smithingUnlocked;
  }
  get relicsUnlocked(): boolean {
    return this.playerService.relicsUnlocked;
  }
  get skillsUnlocked(): boolean { return this.playerService.skillsUnlocked; }
  get bestiaryUnlocked(): boolean { return this.playerService.bestiaryUnlocked; }
  get researchUnlocked(): boolean { return this.playerService.researchUnlocked; }
  get prestigeUnlocked(): boolean {
    return this.playerService.prestigeUnlocked;
  }

  get level(): number {
    return this.playerService.player?.level ?? 1;
  }
  get gold(): number {
    return this.playerService.gold ?? 0;
  }
  get researchCredits(): number {
    return this.playerService.researchCredits ?? 0;
  }
  /** True when credits cover the cheapest research upgrade (flashes like smithing and relics). */
  get researchAlert(): boolean {
    const svc: any = this.playerService;
    if (typeof svc.getResearchUpgradeCost !== 'function' || !svc.researchUpgrades) return false;
    const costs = Object.keys(svc.researchUpgrades).map(k => svc.getResearchUpgradeCost(k)).filter((c: number) => c > 0);
    return this.researchUnlocked && costs.length > 0 && this.researchCredits >= Math.min(...costs) && this.currentPage !== 'research';
  }

  /** A manual loot decision is pending (shown as a badge on the Combat button). */
  get lootWaiting(): boolean {
    return !!this.combatService._rewardItem;
  }

  /** Unspent skill points that can raise at least one skill. */
  get skillPointsReady(): number {
    const p = this.playerService.player;
    if (!this.skillsUnlocked || !p || p.skillPoints <= 0) return 0;
    const can = abilitiesForClass(p.classId).some(a => this.playerService.canSpendSkillPoint(a.id));
    return can ? p.skillPoints : 0;
  }

  get journalClaimable(): number {
    return this.bountyService.claimableCount;
  }

  get isShowingPercents(): boolean {
    return this.combatService.showPercents;
  }

  get fastModeOn(): boolean {
    return !!this.saveSlotManager.getSettingsValue()?.fastModeOn;
  }

  toggleFast(): void {
    this.saveSlotManager.toggleFastMode();
  }

  settingsOpen = false;
  exportNotice = '';

  // Level at which a page unlocks, read from FeatureUnlockService (never hard-coded here).
  unlockLevel(page: string): number {
    return this.featureUnlock.getUnlockLevel(page as keyof FeatureUnlocks);
  }

  exportSave(): void {
    const slot = this.saveSlotManager.getCurrentSlotValue();
    const ok = slot !== null && this.saveSlotManager.exportSlot(slot);
    this.exportNotice = ok ? 'Save exported.' : 'Nothing valid to export.';
  }

  toggleSettings(): void {
    this.settingsOpen = !this.settingsOpen;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.settingsOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.settingsOpen && !this.host.nativeElement.querySelector('.settings-wrap')?.contains(event.target as Node)) {
      this.settingsOpen = false;
    }
  }

  /** Pages unlocked this session and not yet visited (persistent "new" dot). */
  private newPages = new Set<string>();
  isNew(page: string): boolean { return this.newPages.has(page) && this.currentPage !== page; }

  ngOnInit(): void {
    // flash when player first unlocks smithing or relics
    this.subs.add(
      this.playerService.unlock$.subscribe(page => {
        this.newPages.add(page as string);
        if (page === 'smithing') this.smithingAlert = true;
        if (page === 'relics')   this.relicAlert    = true;
        if (page === 'prestige') this.prestigeAlert = true;
        if (page === 'bestiary') this.bestiaryAlert = true;
        this.cdr.markForCheck();
      })
    );

    // A tutorial navigates through AppComponent.changePage, which never touches the header:
    // follow it here so the active button matches the page on screen.
    this.subs.add(
      this.tutorialService.getPageNavigation().subscribe(page => {
        if (!page) return;
        this.showPage(page);
        this.cdr.markForCheck();
      })
    );

    // also flash relics on ascension as before
    this.subs.add(
      this.relicService.ascended$.subscribe(() => { this.relicAlert = true; this.cdr.markForCheck(); })
    );

    // Everything else is a direct read of service state with no stream: compare a signature (same pattern as
    // PlayerStatsComponent). ngDoCheck covers app frames, the timer covers frames nothing else triggers.
    this.refreshSub = interval(250).subscribe(() => this.refreshIfChanged(true));
  }

  private refreshSub?: Subscription;
  private lastSignature = '';

  ngDoCheck(): void {
    this.refreshIfChanged(false);
  }

  private refreshIfChanged(redrawNow: boolean): void {
    const sig = this.signature();
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;
    if (redrawNow) this.cdr.detectChanges(); else this.cdr.markForCheck();
  }

  /**
   * Everything the template reads from services (no stream behind it), joined; a change in any of it means the view
   * is stale. Alerts, new dots and the page come from the subscriptions and click handlers, which mark the view.
   */
  private signature(): string {
    return [
      this.smithingUnlocked, this.relicsUnlocked, this.skillsUnlocked, this.bestiaryUnlocked, this.researchUnlocked,
      this.prestigeUnlocked, this.level, this.gold, this.researchCredits, this.researchAlert, this.lootWaiting,
      this.skillPointsReady, this.journalClaimable, this.isShowingPercents, this.fastModeOn,
      this.currentPage
    ].join('|');
  }

  ngOnDestroy() {
    this.refreshSub?.unsubscribe();
    this.subs.unsubscribe();
  }

  constructor(
    private relicService: RelicManagerService,
    private combatService: CombatManagerService,
    private itemFilterService: ItemFilterService,
    private playerService: PlayerManagementService,
    private saveSlotManager: SaveSlotManagerService,
    private bountyService: BountyService,
    private featureUnlock: FeatureUnlockService,
    private achievementService: AchievementService,
    private tutorialService: TutorialService,
    public audio: AudioService,
    private host: ElementRef<HTMLElement>,
    private cdr: ChangeDetectorRef
  ) {
  }

  setPage(page: string) {
    this.pageChange.emit(this.showPage(page));
  }

  /** Shared by setPage and tutorial navigation: locked pages fall back to home; clears the new dot and alert. */
  private showPage(page: string): string {
    if (!this.pageAllowed(page)) page = 'home';
    this.currentPage = page;
    this.newPages.delete(page);
    if (page === 'smithing') this.smithingAlert = false;
    if (page === 'relics')   this.relicAlert    = false;
    if (page === 'prestige') this.prestigeAlert = false;
    if (page === 'bestiary') this.bestiaryAlert = false;
    return page;
  }

  /** Locked pages fall back to Combat (links, tutorials and saved pages can name them). */
  private pageAllowed(page: string): boolean {
    switch (page) {
      case 'skills': return this.skillsUnlocked;
      case 'bestiary': return this.bestiaryUnlocked;
      case 'research': return this.researchUnlocked;
      case 'smithing': return this.smithingUnlocked;
      case 'relics': return this.relicsUnlocked;
      case 'prestige': return this.prestigeUnlocked;
      default: return true;
    }
  }

  onReturnToMenu() {
    this.returnToMenu.emit();
  }

  async toggleTooltipPercents() {
    this.combatService.showPercents = !this.combatService.showPercents;
    await this.saveSlotManager.toggleShowPercents();
  }
}
