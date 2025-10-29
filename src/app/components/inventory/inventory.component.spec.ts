import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { InventoryComponent } from './inventory.component';
import { PlayerManagementService } from '../../services/player-management.service';
import { ItemFilterService } from '../../services/item-filter.service';
import { BehaviorSubject } from 'rxjs';

describe('InventoryComponent', () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;
  let mockPlayerService: jasmine.SpyObj<PlayerManagementService>;
  let mockItemFilterService: jasmine.SpyObj<ItemFilterService>;

  beforeEach(async () => {
    mockPlayerService = jasmine.createSpyObj('PlayerManagementService',
      ['undoEquip'],
      {
        currentItems: new Map(),
        lastReplacedItem: null,
        playerSet: {
          slots: new Map(),
          updateObservable: new BehaviorSubject<boolean>(false)
        }
      }
    );

    mockItemFilterService = jasmine.createSpyObj('ItemFilterService',
      ['setFiltering', 'setAutoEquip'],
      {
        isFiltering: false,
        isAutoEquiping: false
      }
    );

    await TestBed.configureTestingModule({
      imports: [FormsModule],
      declarations: [ InventoryComponent ],
      providers: [
        { provide: PlayerManagementService, useValue: mockPlayerService },
        { provide: ItemFilterService, useValue: mockItemFilterService }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
