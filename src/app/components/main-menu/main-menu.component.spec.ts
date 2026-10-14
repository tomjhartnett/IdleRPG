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
});
