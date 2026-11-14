import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { CompactNumberPipe } from '../../pipes/compact-number.pipe';
import { SmithingComponent } from './smithing.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemGeneratorService } from '../../services/item-generator.service';
import { RelicManagerService } from '../../services/relic-manager.service';
import { createAudioServiceMock, createPlayerManagementServiceMock } from '../../testing/mock-services';
import { of } from 'rxjs';

describe('SmithingComponent', () => {
  let component: SmithingComponent;
  let fixture: ComponentFixture<SmithingComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;

  beforeEach(async () => {
    mockPlayerService = createPlayerManagementServiceMock(
      ['upgradeWeapon'],
      {
        gold: 100,
        playerSet: { slots: new Map() },
        canUpgradeWeapon: false
      }
    );

    await TestBed.configureTestingModule({
      declarations: [ SmithingComponent, CompactNumberPipe ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SmithingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should get gold from player service', () => {
    expect(component.gold).toBe(100);
  });

  it('should generate slot rows', () => {
    const rows = component.slotRows;
    expect(rows.length).toBe(2);
    expect(rows[0].length).toBe(7);
    expect(rows[1].length).toBe(7);
  });

  it('labels empty slots and items for assistive tech', () => {
    expect(component.slotLabel('Head')).toBe('Head: empty');
  });

  it('purchase cue fires when levels are bought', () => {
    const audio = createAudioServiceMock(['cue']);
    (component as any).audio = audio;
    spyOnProperty(component, 'selectedItem').and.returnValue({ name: 'Sword', reinforceLevel: 1 } as any);
    const up = spyOn(component, 'upgradeSelectedItemBy').and.returnValue(0);
    component.buy(1);
    expect(audio.cue).not.toHaveBeenCalled();
    up.and.returnValue(1);
    component.buy(1);
    expect(audio.cue).toHaveBeenCalledWith('purchase');
  });
});
