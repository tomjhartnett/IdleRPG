/**
 * Shared jasmine spy-object factories for services that many specs stub by hand.
 * Each takes the method names to spy on and optional property values, exactly like
 * jasmine.createSpyObj, but fixes the mock's name so failure messages stay consistent.
 */
type Props = { [key: string]: any };

function make(name: string, methods: string[], props?: Props): any {
  return props ? jasmine.createSpyObj(name, methods, props) : jasmine.createSpyObj(name, methods);
}

export const createPlayerManagementServiceMock = (methods: string[] = [], props?: Props) =>
  make('PlayerManagementService', methods, props);
export const createCombatManagerServiceMock = (methods: string[] = [], props?: Props) =>
  make('CombatManagerService', methods, props);
export const createSaveSlotManagerServiceMock = (methods: string[] = [], props?: Props) =>
  make('SaveSlotManagerService', methods, props);
export const createRelicManagerServiceMock = (methods: string[] = [], props?: Props) =>
  make('RelicManagerService', methods, props);
export const createItemFilterServiceMock = (methods: string[] = [], props?: Props) =>
  make('ItemFilterService', methods, props);
export const createAudioServiceMock = (methods: string[] = ['cue'], props?: Props) =>
  make('AudioService', methods, props);
