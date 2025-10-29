import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Item } from '../../models/item.model';

@Component({
  selector: 'app-combat-display',
  templateUrl: './combat-display.component.html',
  styleUrls: ['./combat-display.component.css']
})
export class CombatDisplayComponent {
  @Input() playerName: string = '';
  @Input() playerCurrentHP: number = 0;
  @Input() playerMaxHP: number = 0;
  @Input() playerCurrentMana: number = 0;
  @Input() playerMaxMana: number = 0;
  @Input() playerHealthPercentage: number = 0;
  @Input() playerManaPercentage: number = 0;

  @Input() monsterName: string = '';
  @Input() monsterCurrentHP: number = 0;
  @Input() monsterMaxHP: number = 0;
  @Input() monsterHealthPercentage: number = 0;
  @Input() monsterLevel: string | number = 0;
  @Input() monsterImage: string = '';
  @Input() monsterBorderColor: string = '#000000';

  @Input() recentAttacksDisplay: any[] = [];

  @Input() rewardItem: Item | null | undefined = null;
  @Input() combatActive: boolean = true;
  @Input() showPercents: boolean = false;

  @Output() equipClicked = new EventEmitter<void>();
  @Output() discardClicked = new EventEmitter<void>();
  @Output() retryClicked = new EventEmitter<void>();

  equip(): void {
    this.equipClicked.emit();
  }

  discardForSkill(): void {
    this.discardClicked.emit();
  }

  retry(): void {
    this.retryClicked.emit();
  }
}

