import { APP_INITIALIZER, NgModule } from '@angular/core';
import { AudioService } from './services/audio.service';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import {FormsModule} from "@angular/forms";
import { AppRoutingModule } from './app-routing.module';
import { HttpClientModule } from '@angular/common/http';

import { AppComponent } from './app.component';
import { InventoryComponent } from './components/inventory/inventory.component';
import { TooltipComponent } from './components/tooltip/tooltip.component';
import { InventorySlotComponent } from './components/inventory-slot/inventory-slot.component';
import {PlayerStatsComponent} from "./components/player-stats/player-stats.component";
import {RebirthPreviewComponent} from "./components/rebirth-preview/rebirth-preview.component";
import {EncounterPanelComponent} from "./components/encounter-panel/encounter-panel.component";
import {CombatPageComponent} from "./components/combat-page/combat-page.component";
import { ItemFilterComponent } from './components/item-filter/item-filter.component';
import {SkillsComponent} from "./components/skills/skills.component";
import {SkillTooltipComponent} from "./components/skill-tooltip/skill-tooltip.component";
import {PlayerBestiaryComponent} from "./components/player-bestiary/player-bestiary.component";
import {HeaderComponent} from "./components/header/header.component";
import {JournalComponent} from "./components/journal/journal.component";
import {NextGoalComponent} from "./components/next-goal/next-goal.component";
import {AchievementToastComponent} from "./components/journal/achievement-toast.component";
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import {MatIconModule} from "@angular/material/icon";
import {SmithingComponent} from "./components/smithing/smithing.component";
import {RelicPageComponent} from "./components/relic-page/relic-page.component";
import {PrestigePageComponent} from "./components/prestige-page/prestige-page.component";
import {MainMenuComponent} from "./components/main-menu/main-menu.component";
import {DevPageComponent} from "./components/dev-page/dev-page.component";
import { FloatingTextComponent } from './components/combat-fx/floating-text/floating-text.component';
import { FxBannerComponent } from './components/combat-fx/fx-banner/fx-banner.component';
import { CompactNumberPipe } from './pipes/compact-number.pipe';
import { LootFeedComponent } from './components/loot-feed/loot-feed.component';
import { WallAdvisorComponent } from './components/wall-advisor/wall-advisor.component';
import { LootFeedService } from './services/loot-feed.service';
import { WallAdvisorService } from './services/wall-advisor.service';
import { RecordsService } from './services/records.service';
import { RarityColorPipe, RarityLabelPipe } from './pipes/rarity.pipes';
import { SetConversionComponent } from './components/set-conversion/set-conversion.component';
import { ResearchBankComponent } from './components/research-bank/research-bank.component';
import { LoadoutManagerComponent } from './components/loadout-manager/loadout-manager.component';
import { CombatDisplayComponent } from './components/combat-display/combat-display.component';
import { SkillBarComponent } from './components/skill-bar/skill-bar.component';
import { PlayerInfoPanelComponent } from './components/player-info-panel/player-info-panel.component';
import { TutorialOverlayComponent } from './components/tutorial-overlay/tutorial-overlay.component';
import { FeatureUnlockNotificationComponent } from './components/feature-unlock-notification/feature-unlock-notification.component';

@NgModule({
  declarations: [
    AppComponent,
    InventoryComponent,
    TooltipComponent,
    InventorySlotComponent,
    PlayerStatsComponent,
    RebirthPreviewComponent,
    EncounterPanelComponent,
    CombatPageComponent,
    ItemFilterComponent,
    SkillsComponent,
    SkillsComponent,
    SkillTooltipComponent,
    PlayerBestiaryComponent,
    HeaderComponent,
    SmithingComponent,
    RelicPageComponent,
    PrestigePageComponent,
    MainMenuComponent,
    DevPageComponent,
    FloatingTextComponent,
    FxBannerComponent,
    LootFeedComponent,
    WallAdvisorComponent,
    CompactNumberPipe,
    RarityColorPipe,
    RarityLabelPipe,
    SetConversionComponent,
    ResearchBankComponent,
    LoadoutManagerComponent,
    CombatDisplayComponent,
    SkillBarComponent,
    PlayerInfoPanelComponent,
    TutorialOverlayComponent,
    FeatureUnlockNotificationComponent,
    JournalComponent,
    NextGoalComponent,
    AchievementToastComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    FormsModule,
    BrowserAnimationsModule,
    MatIconModule,
    AppRoutingModule,
    HttpClientModule
  ],
  providers: [
    // Eagerly construct AudioService so it listens from startup.
    { provide: APP_INITIALIZER, multi: true, deps: [AudioService], useFactory: () => () => undefined }
  ],
  exports: [
    InventorySlotComponent
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
  /** Injected eagerly so they subscribe to game events from the start. */
  constructor(_lootFeed: LootFeedService, _wallAdvisor: WallAdvisorService, _records: RecordsService) {}
}
