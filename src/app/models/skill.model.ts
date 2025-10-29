/**
 * Skill - Player stat upgrade system
 * Note: This is different from combat-skill.model.ts which handles active/passive combat abilities
 * This Skill system is for permanent stat upgrades using skill points
 */

export class Skill {
  name: string;
  image: string;
  level: number;
  tooltipLines: string[];
  isEnabled: boolean;

  constructor(name: string, image: string, maxLevel: number, tooltip: string, isEnabled: boolean = false) {
    this.name = name;
    this.image = image;
    this.level = 1;
    this.tooltipLines = [tooltip];
    this.isEnabled = isEnabled;
  }
}

