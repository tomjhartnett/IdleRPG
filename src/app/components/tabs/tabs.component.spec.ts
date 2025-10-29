import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TabsComponent, Tab } from './tabs.component';

describe('TabsComponent', () => {
  let component: TabsComponent;
  let fixture: ComponentFixture<TabsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TabsComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TabsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with first tab selected', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2' }
    ];
    component.ngOnInit();
    expect(component.activeTabId).toBe('tab1');
  });

  it('should change selected tab', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2' }
    ];
    component.selectTab('tab2');
    expect(component.activeTabId).toBe('tab2');
  });

  it('should emit tab change event', (done) => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2' }
    ];
    component.tabChange.subscribe((tabId: string) => {
      expect(tabId).toBe('tab2');
      done();
    });
    component.selectTab('tab2');
  });

  it('should not select disabled tab', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2', disabled: true }
    ];
    component.activeTabId = 'tab1';
    component.selectTab('tab2');
    expect(component.activeTabId).toBe('tab1');
  });

  it('should check if tab is active', () => {
    component.activeTabId = 'tab1';
    expect(component.isActive('tab1')).toBe(true);
    expect(component.isActive('tab2')).toBe(false);
  });

  it('should get active tab object', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2' }
    ];
    component.activeTabId = 'tab2';
    const activeTab = component.getActiveTab();
    expect(activeTab?.id).toBe('tab2');
    expect(activeTab?.label).toBe('Tab 2');
  });

  it('should get tab index', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2' },
      { id: 'tab3', label: 'Tab 3' }
    ];
    expect(component.getTabIndex('tab2')).toBe(1);
    expect(component.getTabIndex('tab3')).toBe(2);
  });

  it('should check if tab can be selected', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1' },
      { id: 'tab2', label: 'Tab 2', disabled: true }
    ];
    expect(component.canSelectTab('tab1')).toBe(true);
    expect(component.canSelectTab('tab2')).toBe(false);
  });

  it('should handle empty tabs array', () => {
    component.tabs = [];
    component.ngOnInit();
    expect(component.activeTabId).toBe('');
  });

  it('should support tab icons', () => {
    component.tabs = [
      { id: 'tab1', label: 'Tab 1', icon: 'icon1.png' }
    ];
    expect(component.tabs[0].icon).toBe('icon1.png');
  });
});

