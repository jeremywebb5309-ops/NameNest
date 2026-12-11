import { pageTitle } from '@/hooks/usePageTitle';

describe('pageTitle', () => {
  it('adds the site name after the screen title', () => {
    expect(pageTitle('Explore')).toBe('Explore · Nest of Names');
  });

  it('falls back to the site name', () => {
    expect(pageTitle()).toBe('Nest of Names');
    expect(pageTitle('')).toBe('Nest of Names');
  });
});
