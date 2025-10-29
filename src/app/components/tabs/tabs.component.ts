import { Component, OnInit, Output, EventEmitter, Input } from '@angular/core';

export interface Tab {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.component.html',
  styleUrls: ['./tabs.component.css']
})
export class TabsComponent implements OnInit {
  @Input() tabs: Tab[] = [];
  @Input() activeTabId: string = '';
  @Output() tabChange = new EventEmitter<string>();

  constructor() { }

  ngOnInit(): void {
    // Set first tab as active if none specified
    if (!this.activeTabId && this.tabs.length > 0) {
      this.activeTabId = this.tabs[0].id;
    }
  }

  selectTab(tabId: string): void {
    const tab = this.tabs.find(t => t.id === tabId);
    if (tab && !tab.disabled) {
      this.activeTabId = tabId;
      this.tabChange.emit(tabId);
    }
  }

  isActive(tabId: string): boolean {
    return this.activeTabId === tabId;
  }

  getActiveTab(): Tab | undefined {
    return this.tabs.find(t => t.id === this.activeTabId);
  }

  getTabIndex(tabId: string): number {
    return this.tabs.findIndex(t => t.id === tabId);
  }

  canSelectTab(tabId: string): boolean {
    const tab = this.tabs.find(t => t.id === tabId);
    return tab !== undefined && !tab.disabled;
  }
}

