import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MainMenuComponent } from './main-menu.component';
import { SaveSlotManagerService } from '../../services/save-slot-manager.service';
import { fixedClock } from '../../testing/fixed-clock';
import { createSaveSlotManagerServiceMock } from '../../testing/mock-services';

describe('MainMenuComponent', () => {
  let component: MainMenuComponent;
  let fixture: ComponentFixture<MainMenuComponent>;
  let saveSlotService: jasmine.SpyObj<SaveSlotManagerService>;

  beforeEach(async () => {
    fixedClock.install();
    const saveSpy = createSaveSlotManagerServiceMock([
      'getAllSlots',
      'deleteSlot',
      'loadSlot',
      'createNewGame',
      'setCurrentSlot',
      'restoreBackup',
      'exportSlot',
      'importSlot',
      'getCurrentSlotValue'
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

  afterEach(() => fixedClock.uninstall());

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
    await component.onImportFile(1, { target: input } as any);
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

  describe('B8 menu fixes', () => {
    const el = () => fixture.nativeElement as HTMLElement;
    const fileInput = () => {
      const input = document.createElement('input');
      Object.defineProperty(input, 'files', { value: [new File(['x'], 'x.json')] });
      return input;
    };

    it('AUD-S4: an invalid file over an existing save shows the error and no replace prompt', async () => {
      await component.onImportFile(0, { target: fileInput() } as any);
      expect(component.pendingImport).toBeNull();
      expect(component.notice?.error).toBeTrue();
      expect(saveSlotService.importSlot).not.toHaveBeenCalled();
    });

    it('AUD-S3: opening delete closes the import prompt and the reverse', async () => {
      component.validateImport = () => null;
      await component.onImportFile(0, { target: fileInput() } as any);
      expect(component.pendingImport).not.toBeNull();
      component.onDeleteSave(0);
      expect(component.pendingImport).toBeNull();
      expect(component.confirmingDelete).toBe(0);
      await component.onImportFile(0, { target: fileInput() } as any);
      expect(component.confirmingDelete).toBeNull();
      expect(component.pendingImport).not.toBeNull();
    });

    it('ONB-3: importing over an existing save waits for a second click', async () => {
      component.validateImport = () => null;
      saveSlotService.importSlot.and.resolveTo({ ok: true });
      await component.onImportFile(0, { target: fileInput() } as any);
      expect(saveSlotService.importSlot).not.toHaveBeenCalled();
      expect(component.pendingImport?.slot).toBe(0);
      fixture.detectChanges();
      expect(el().textContent).toContain('Replace this save');
      await component.confirmImport();
      expect(saveSlotService.importSlot).toHaveBeenCalled();
      expect(component.pendingImport).toBeNull();
    });

    it('ONB-3: cancel keeps the save; empty slot imports straight away', async () => {
      component.validateImport = () => null;
      await component.onImportFile(0, { target: fileInput() } as any);
      component.cancelImport();
      expect(saveSlotService.importSlot).not.toHaveBeenCalled();
      saveSlotService.importSlot.and.resolveTo({ ok: true });
      await component.onImportFile(1, { target: fileInput() } as any);
      expect(saveSlotService.importSlot).toHaveBeenCalled();
    });

    it('ONB-4: shows help text and notices clear themselves', () => {
      expect(el().textContent).toContain('Export downloads a .json file');
      saveSlotService.exportSlot.and.returnValue(true);
      component.onExport(0);
      expect(component.notice).not.toBeNull();
      jasmine.clock().tick(6001);
      expect(component.notice).toBeNull();
    });

    it('ONB-5: only the first empty slot is shown', () => {
      saveSlotService.getAllSlots.and.returnValue([0, 1, 2, 3, 4].map(i => i === 0
        ? { slot: 0, exists: true, metadata: { slot: 0, timestamp: Date.now(), playerLevel: 3, totalKills: 1 } }
        : { slot: i, exists: false, metadata: null }) as any);
      component.loadSlots();
      fixture.detectChanges();
      expect(el().querySelectorAll('.save-slot').length).toBe(2);
      expect(component.hiddenEmptyCount).toBe(3);
    });

    it('ONB-7: verifies saved slots on load', () => {
      expect(saveSlotService.loadSlot).toHaveBeenCalledWith(0);
      expect(saveSlotService.loadSlot).not.toHaveBeenCalledWith(1);
    });

    it('ONB-7: announces when an older backup was used', () => {
      const now = Date.now();
      saveSlotService.getAllSlots.and.returnValue([
        { slot: 0, exists: true, metadata: { slot: 0, timestamp: now, playerLevel: 3, totalKills: 1 } }
      ] as any);
      saveSlotService.loadSlot.and.returnValue({ timestamp: now - 3600_000 } as any);
      component.ngOnInit();
      expect(component.notice?.text).toContain('previous save');
    });

    it('OnPush: the rendered slot list updates after a delete', () => {
      const before = el().textContent;
      saveSlotService.getAllSlots.and.returnValue([
        { slot: 0, exists: false, metadata: null },
        { slot: 1, exists: false, metadata: null },
        { slot: 2, exists: false, metadata: null }
      ] as any);
      component.confirmDelete(0);
      fixture.detectChanges();
      expect(component.visibleSlots.length).toBe(1);
      expect(el().textContent).not.toBe(before);
    });

    it('OnPush: an export notice renders without a manual nudge', () => {
      saveSlotService.exportSlot.and.returnValue(true);
      component.onExport(0);
      fixture.detectChanges();
      expect(el().textContent).toContain('Save exported');
    });

    it('ONB-6: Dev Tools is a corner link, not inline under the tagline', () => {
      const btn = el().querySelector('.btn-dev') as HTMLElement;
      expect(btn).toBeTruthy();
      expect(getComputedStyle(btn).position).toBe('absolute');
    });
  });
});
