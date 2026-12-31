import { BOTTOM_LINKS, ICONS, NAV_LINKS } from './nav';

describe('nav', () => {
  it('has a path and icon for every main link', () => {
    for (const link of NAV_LINKS) {
      expect(link.path.startsWith('/')).toBe(true);
      expect(link.icon.length).toBeGreaterThan(0);
    }
  });

  it('has a bottom bar of four links', () => {
    expect(BOTTOM_LINKS.length).toBe(4);
  });

  it('exposes the logout icon', () => {
    expect(ICONS.logout).toBeTruthy();
  });
});
