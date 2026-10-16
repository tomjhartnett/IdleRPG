import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MainMenuComponent } from './main-menu.component';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';

describe('MainMenuComponent', () => {
  let component: MainMenuComponent;
  let fixture: ComponentFixture<MainMenuComponent>;
  let saveSlotService: jasmine.SpyObj<SaveSlotManagerService>;

  beforeEach(async () => {
    const saveSpy = jasmine.createSpyObj('SaveSlotManagerService', [
      'getAllSlots',
      'deleteSlot',
      'loadSlot',
      'createNewGame',
      'setCurrentSlot',
      'restoreBackup',
      'exportSlot',
      'importSlot'
    ]);

    saveSpy.getAllSlots.and.returnValue([
      { slot: 0, exists: true, metadata: { slot: 0, timestamp: Date.now(), playerLevel: 10, totalKills: 4 } },
      { slot: 1, exists: false, metadata: null },
      { slot: 2, exists: true, metadata: { slot: 2, timestamp: Date.now(), playerLevel: 5, totalKills: 1 } }
    ]);

    await TestBed.configureTestingModule({
      declarations: [ MainMenuComponent ],
      imports: [ RouterTestingModule ],
      providers: [
        { provide: SaveSlotManagerService, useValue: saveSpy }
      ]
    })
    .compileComponents();

    saveSlotService = TestBed.inject(SaveSlotManagerService) as jasmine.SpyObj<SaveSlotManagerService>;
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(MainMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load save slots on init', () => {
    expect(saveSlotService.getAllSlots).toHaveBeenCalled();
    expect(component.saveSlots.length).toBe(3);
  });

  it('renders each slot as a real button', () => {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button.slot-main');
    expect(buttons.length).toBe(3);
  });

  it('shows the damaged message with restore and delete options', () => {
    saveSlotService.getAllSlots.and.returnValue([
      { slot: 0, metadata: null, exists: true, corrupt: true, hasBackup: true }
    ] as any);
    component.loadSlots();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('This save is damaged');
    expect(text).toContain('Restore backup');
    expect(text).toContain('Delete');
  });

  it('asks for confirmation in the UI before deleting', () => {
    component.onDeleteSave(1);
    expect(saveSlotService.deleteSlot).not.toHaveBeenCalled();
    expect(component.confirmingDelete).toBe(1);
    component.confirmDelete(1);
    expect(saveSlotService.deleteSlot).toHaveBeenCalledWith(1);
    expect(component.confirmingDelete).toBeNull();
  });

  it('reports an import failure', async () => {
    saveSlotService.importSlot.and.resolveTo({ ok: false, error: 'bad file' });
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'x.json')] });
    await component.onImportFile(0, { target: input } as any);
    expect(component.notice?.error).toBeTrue();
    expect(component.notice?.text).toContain('bad file');
  });

  it('shows Dev Tools only outside production', () => {
    expect(component.showDevTools).toBeTrue();
  });

  describe('slot cards and class cards', () => {
    const el = () => fixture.nativeElement as HTMLElement;

    it('renders old metadata without class, zone details crash', () => {
      const card = el().querySelectorAll('.save-slot')[0];
      expect(card.querySelector('.slot-portrait')).toBeNull();
      expect(card.textContent).toContain('Level 10');
    });

    it('renders class, gear, zone and time for new metadata', () => {
      saveSlotService.getAllSlots.and.returnValue([
        { slot: 0, exists: true, metadata: { slot: 0, timestamp: Date.now() - 2 * 3600 * 1000 - 5000, playerLevel: 30,
          totalKills: 9, classId: 'rogue', reforgeRank: 2 } }
      ] as any);
      component.loadSlots();
      fixture.detectChanges();
      const text = el().querySelector('.save-slot')!.textContent!;
      expect(el().querySelector('.slot-portrait')).not.toBeNull();
      expect(text).toContain('Rogue');
      expect(text).toContain('Reforge +2');
      expect(text).toContain('2h ago');
      expect(text).toContain(component.slotZone(component.saveSlots[0]));
      expect(component.slotZone(component.saveSlots[0])).not.toBe('');
    });

    it('falls back to weapon tier when never reforged', () => {
      const slot: any = { metadata: { reforgeRank: 0, weaponTier: 'Rare' } };
      expect(component.slotGear(slot)).toBe('Rare weapon');
    });

    it('shows three class cards with five skills, and Choose/Back work', () => {
      component.onNewGame(1);
      fixture.detectChanges();
      const cards = el().querySelectorAll('.class-card');
      expect(cards.length).toBe(3);
      cards.forEach(c => {
        expect(c.querySelectorAll('.class-skill').length).toBe(5);
        expect(c.querySelector('.class-passive')).not.toBeNull();
      });
      const emitted: string[] = [];
      component.classSelected.subscribe((c: string) => emitted.push(c));
      (cards[2].querySelector('.select-class-btn') as HTMLButtonElement).click();
      expect(emitted.length).toBe(1);
      expect(saveSlotService.createNewGame).toHaveBeenCalledWith(1);
      component.showClassSelection = true;
      fixture.detectChanges();
      (el().querySelector('.cancel-btn') as HTMLButtonElement).click();
      expect(component.showClassSelection).toBeFalse();
    });
  });

  // fu-4: html/body are overflow:hidden, so a class-select screen taller than the window left Choose unreachable (looked frozen).
  it('class select scrolls on its own so Choose is reachable in a short window', () => {
    component.onNewGame(1);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.class-selection') as HTMLElement;
    expect(el).toBeTruthy();
    expect(['auto', 'scroll']).toContain(getComputedStyle(el).overflowY);
    expect(getComputedStyle(el).alignItems).not.toBe('center');
  });

  it('main menu scrolls on its own too', () => {
    const el = fixture.nativeElement.querySelector('.main-menu') as HTMLElement;
    expect(['auto', 'scroll']).toContain(getComputedStyle(el).overflowY);
  });
});
