import { View } from 'react-native';
import { AppText, Chip } from '@/components';
import { useOrigins } from '@/hooks/useNames';
import { nameRepository } from '@/services';
import { useTheme } from '@/theme';
import { NAMING_STYLES, STYLE_LABELS, type NameFilters, type PopularityLevel } from '@/types/name';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <AppText variant="overline" muted>
        {title}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

function toggle<T>(list: T[] | undefined, v: T): T[] {
  const l = list ?? [];
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
}

export function FilterPanel({ filters, onChange }: { filters: NameFilters; onChange: (f: NameFilters) => void }) {
  const theme = useTheme();
  const origins = useOrigins();
  const hasPop = nameRepository.hasPopularityData();
  const set = (patch: Partial<NameFilters>) => onChange({ ...filters, ...patch });
  return (
    <View style={{ gap: theme.spacing.lg }}>
      <Section title="Style">
        {NAMING_STYLES.map((s) => (
          <Chip
            key={s}
            small
            label={STYLE_LABELS[s]}
            selected={filters.styles?.includes(s)}
            onPress={() => set({ styles: toggle(filters.styles, s) })}
          />
        ))}
      </Section>
      <Section title="Syllables">
        {[1, 2, 3, 4].map((n) => (
          <Chip
            key={n}
            small
            label={n === 4 ? '4+' : String(n)}
            selected={filters.syllables?.includes(n)}
            onPress={() => set({ syllables: toggle(filters.syllables, n) })}
          />
        ))}
      </Section>
      <Section title="Length">
        {(['short', 'medium', 'long'] as const).map((l) => (
          <Chip
            key={l}
            small
            label={l === 'short' ? 'Short (≤4)' : l === 'medium' ? 'Medium (5–7)' : 'Long (8+)'}
            selected={filters.length === l}
            onPress={() => set({ length: filters.length === l ? 'any' : l })}
          />
        ))}
      </Section>
      <Section title="Other">
        <Chip
          small
          label="Biblical only"
          selected={filters.biblicalOnly}
          onPress={() => set({ biblicalOnly: !filters.biblicalOnly })}
        />
      </Section>
      <Section title={hasPop ? 'Popularity (US)' : 'Popularity (available after SSA data import)'}>
        {(['popular', 'familiar', 'uncommon', 'rare'] as PopularityLevel[]).map((p) => (
          <Chip
            key={p}
            small
            label={{ popular: 'Top 100', familiar: '101–500', uncommon: '501–1,000', rare: 'Outside top 1,000', any: 'Any' }[p]}
            selected={filters.popularity === p}
            onPress={hasPop ? () => set({ popularity: filters.popularity === p ? 'any' : p }) : undefined}
          />
        ))}
      </Section>
      <Section title="Origin">
        {(origins.data ?? []).map((o) => (
          <Chip
            key={o}
            small
            label={o}
            selected={filters.origins?.includes(o)}
            onPress={() => set({ origins: toggle(filters.origins, o) })}
          />
        ))}
      </Section>
      <Section title="Starts with">
        {LETTERS.map((l) => (
          <Chip
            key={l}
            small
            label={l}
            selected={filters.firstLetter === l}
            onPress={() => set({ firstLetter: filters.firstLetter === l ? undefined : l })}
          />
        ))}
      </Section>
      <Section title="Ends with">
        {['a', 'e', 'h', 'n', 'y', 'l', 's', 'r'].map((l) => (
          <Chip
            key={l}
            small
            label={`-${l}`}
            selected={filters.lastLetter === l}
            onPress={() => set({ lastLetter: filters.lastLetter === l ? undefined : l })}
          />
        ))}
      </Section>
    </View>
  );
}

export function activeFilterCount(f: NameFilters): number {
  return (
    (f.styles?.length ?? 0) +
    (f.syllables?.length ?? 0) +
    (f.origins?.length ?? 0) +
    (f.length && f.length !== 'any' ? 1 : 0) +
    (f.biblicalOnly ? 1 : 0) +
    (f.popularity && f.popularity !== 'any' ? 1 : 0) +
    (f.firstLetter ? 1 : 0) +
    (f.lastLetter ? 1 : 0)
  );
}
