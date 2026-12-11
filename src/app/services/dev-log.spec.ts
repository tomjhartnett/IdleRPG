import { devLog, devLogState } from './dev-log';

describe('devLog', () => {
  const original = devLogState.enabled;
  afterEach(() => { devLogState.enabled = original; });

  it('prints through console.log in dev mode', () => {
    const spy = spyOn(console, 'log');
    devLogState.enabled = () => true;
    devLog('hello', 1);
    expect(spy).toHaveBeenCalledOnceWith('hello', 1);
  });

  it('is silent in a production build', () => {
    const spy = spyOn(console, 'log');
    devLogState.enabled = () => false;
    devLog('hello');
    expect(spy).not.toHaveBeenCalled();
  });

  it('follows Angular dev mode by default (tests run in dev mode)', () => {
    const spy = spyOn(console, 'log');
    devLog('x');
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
