import { Platform } from 'react-native';
import { nameShareMessage, shareText } from '@/services/share';
import { useToast } from '@/store/toast';
import type { BabyName } from '@/types/name';

const base = { name: 'Felicity', meaning: 'happiness', origin: 'Latin', verification: 'needs_review' } as BabyName;

describe('nameShareMessage', () => {
  it('includes the meaning and origin', () => {
    expect(nameShareMessage(base)).toBe('Felicity — "happiness" (Latin). Found on Nest of Names.');
  });

  it('leaves out a disputed meaning', () => {
    expect(nameShareMessage({ ...base, verification: 'disputed' })).toBe('Felicity (Latin). Found on Nest of Names.');
  });
});

describe('sharing on the web', () => {
  const g = globalThis as unknown as { navigator?: unknown; window?: unknown };
  const originalNavigator = g.navigator;
  const originalWindow = g.window;

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
    g.window = { location: { origin: 'https://nestofnames.com' } };
    useToast.setState({ message: null });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    g.navigator = originalNavigator;
    g.window = originalWindow;
  });

  it('uses the browser share sheet when there is one', async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    g.navigator = { share };
    await expect(shareText('Our shortlist: Ada')).resolves.toBe(true);
    expect(share).toHaveBeenCalledWith({ title: 'Nest of Names', text: 'Our shortlist: Ada', url: 'https://nestofnames.com' });
    expect(useToast.getState().message).toBeNull();
  });

  it('copies the text and link when the browser has no share sheet', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    g.navigator = { clipboard: { writeText } };
    await expect(shareText('Our shortlist: Ada')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('Our shortlist: Ada https://nestofnames.com');
    expect(useToast.getState().message).toMatch(/Copied/);
  });

  it('does not copy when the person closes the share sheet', async () => {
    const abort = Object.assign(new Error('closed'), { name: 'AbortError' });
    const writeText = jest.fn();
    g.navigator = { share: jest.fn().mockRejectedValue(abort), clipboard: { writeText } };
    await expect(shareText('Our shortlist: Ada')).resolves.toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('falls back to copying when the share sheet fails', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    g.navigator = { share: jest.fn().mockRejectedValue(new Error('NotAllowedError')), clipboard: { writeText } };
    await expect(shareText('Hi')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('Hi https://nestofnames.com');
  });
});
