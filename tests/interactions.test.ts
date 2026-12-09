import { useInteractions } from '@/store/interactions';

beforeEach(() => useInteractions.getState().clearAll());

describe('interactions store', () => {
  it('records decisions and undoes them in order', () => {
    const s = useInteractions.getState();
    s.decide('a', 'like');
    s.decide('b', 'pass');
    expect(useInteractions.getState().decisions).toEqual({ a: 'like', b: 'pass' });
    expect(useInteractions.getState().undo()).toBe('b');
    expect(useInteractions.getState().decisions).toEqual({ a: 'like' });
    expect(useInteractions.getState().undo()).toBe('a');
    expect(useInteractions.getState().undo()).toBeNull();
  });

  it('undo restores a previous decision when a name is re-decided', () => {
    const s = useInteractions.getState();
    s.decide('a', 'pass');
    s.decide('a', 'like');
    useInteractions.getState().undo();
    expect(useInteractions.getState().decisions.a).toBe('pass');
  });

  it('toggles and reorders favorites; unsaving removes from shortlist', () => {
    const s = useInteractions.getState();
    expect(s.toggleFavorite('a')).toBe(true);
    s.toggleFavorite('b');
    s.toggleShortlist('a');
    useInteractions.getState().moveFavorite('b', -1);
    expect(useInteractions.getState().favorites).toEqual(['b', 'a']);
    expect(useInteractions.getState().toggleFavorite('a')).toBe(false);
    expect(useInteractions.getState().shortlist).toEqual([]);
  });

  it('deduplicates saved combinations', () => {
    const s = useInteractions.getState();
    const a = s.saveCombination({ first: 'Felicity', middle: 'Grace', last: 'Webb', score: 90 });
    const b = useInteractions.getState().saveCombination({ first: 'felicity', middle: 'grace', last: 'webb', score: 90 });
    expect(a.id).toBe(b.id);
    expect(useInteractions.getState().combinations).toHaveLength(1);
  });

  it('resetPassed keeps likes only', () => {
    const s = useInteractions.getState();
    s.decide('a', 'like');
    s.decide('b', 'pass');
    useInteractions.getState().resetPassed();
    expect(useInteractions.getState().decisions).toEqual({ a: 'like' });
  });
});
