import type { NameFilters } from '@/types/name';

export type Collection = {
  slug: string;
  title: string;
  description: string;
  filters: NameFilters;
  /** Requires imported SSA popularity data to be meaningful. */
  needsPopularity?: boolean;
};

/**
 * Curated collections are filter presets, so they automatically grow as the
 * database grows. The slugs double as future SEO URLs (e.g. /biblical-girl-names).
 */
export const COLLECTIONS: Collection[] = [
  {
    slug: 'biblical-girl-names',
    title: 'Biblical girl names',
    description: 'Women of the Old and New Testaments.',
    filters: { gender: 'girl', biblicalOnly: true },
  },
  {
    slug: 'biblical-boy-names',
    title: 'Biblical boy names',
    description: 'Patriarchs, prophets and apostles.',
    filters: { gender: 'boy', biblicalOnly: true },
  },
  {
    slug: 'names-that-mean-joy',
    title: 'Names that mean joy',
    description: 'Happiness, delight and good fortune.',
    filters: { meaningContains: ['joy', 'happ', 'delight', 'pleasant', 'blessed', 'lucky'] },
  },
  {
    slug: 'names-that-mean-strength',
    title: 'Names that mean strength',
    description: 'Strong, steadfast and brave.',
    filters: { meaningContains: ['strength', 'strong', 'brave', 'warrior', 'conquer', 'battle', 'great'] },
  },
  {
    slug: 'elegant-vintage-names',
    title: 'Elegant vintage names',
    description: 'Graceful names from another era.',
    filters: { styles: ['vintage', 'elegant'] },
  },
  {
    slug: 'rare-european-names',
    title: 'Rare European names',
    description: 'Uncommon picks from across Europe.',
    filters: { styles: ['european'] },
  },
  {
    slug: 'traditional-american-names',
    title: 'Traditional American names',
    description: 'Classic, familiar and enduring.',
    filters: { styles: ['traditional'] },
  },
  {
    slug: 'nature-names',
    title: 'Names inspired by nature',
    description: 'Trees, flowers, birds and rivers.',
    filters: { styles: ['nature'] },
  },
  {
    slug: 'one-syllable-middle-names',
    title: 'One-syllable middle names',
    description: 'Short names that balance a longer first name.',
    filters: { syllables: [1] },
  },
  {
    slug: 'timeless-boy-names',
    title: 'Timeless boy names',
    description: 'Names that never go out of style.',
    filters: { gender: 'boy', styles: ['timeless'] },
  },
  {
    slug: 'timeless-girl-names',
    title: 'Timeless girl names',
    description: 'Names that never go out of style.',
    filters: { gender: 'girl', styles: ['timeless'] },
  },
  {
    slug: 'southern-names',
    title: 'Southern charm',
    description: 'Warm names with a Southern feel.',
    filters: { styles: ['southern'] },
  },
  {
    slug: 'names-outside-top-1000',
    title: 'Outside the top 1,000',
    description: 'Names few classmates will share.',
    filters: { popularity: 'rare' },
    needsPopularity: true,
  },
];

export function getCollection(slug: string) {
  return COLLECTIONS.find((c) => c.slug === slug);
}
