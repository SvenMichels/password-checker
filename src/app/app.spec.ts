import { App } from './app';

describe('App', () => {
  let app: App;

  beforeEach(() => {
    app = new App();
  });

  it('should expose the default title signal value', () => {
    const titleGetter = (app as any).title as () => string;
    expect(titleGetter()).toBe('password-checker');
  });
});
