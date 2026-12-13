/**
 * Popular US gender-neutral names (added December 2026 to grow the starter set).
 *
 * Same provenance rules as names.seed.ts: meanings and origins are written
 * in-house from widely documented etymologies, never copied from proprietary
 * sites, and every record starts as `needs_review`. Names whose origin is
 * genuinely unsettled carry a `dispute` note. Where an etymology is unclear we
 * describe what the name is named for instead of guessing a meaning.
 * Names were chosen from common recent US usage; their ranks come only from
 * the SSA import (`npm run data:import-ssa`), never from this file.
 */
import type { Row } from './nameRows';

export const POPULAR_NEUTRAL_ROWS: Row[] = [
  ['Alex', 'neutral', 'Greek', 'Defender (a short form of Alexander and Alexandra)', 'neutral short', 2, '', 'Alix'],
  ['Angel', 'neutral', 'Greek (via Latin)', 'Messenger, angel', 'neutral', 2, '', 'Angelo'],
  ['Bailey', 'neutral', 'English (occupational)', 'Bailiff, steward', 'neutral modern', 2, '', 'Baylee'],
  ['Bellamy', 'neutral', 'Old French', 'Handsome friend', 'neutral rare', 3, 'Bell', ''],
  ['Briar', 'neutral', 'English', 'Thorny shrub; also the wild rose', 'nature neutral', 2, '', 'Brier'],
  ['Charlie', 'neutral', 'English (from Germanic)', 'Free one (a pet form of Charles and Charlotte)', 'neutral modern', 2, '', 'Charley'],
  ['Dakota', 'neutral', 'Dakota (Sioux)', 'Named for the Dakota people (often translated "friend, ally")', 'neutral modern', 3, 'Kody', ''],
  ['Darcy', 'neutral', 'Norman French', 'From Arcy (a place in France)', 'neutral', 2, '', 'Darcey'],
  ['Devon', 'neutral', 'English', 'Named for the English county of Devon', 'neutral', 2, '', 'Devin', { dispute: 'Usually linked to the English county, though it may come from a surname with the same spelling.' }],
  ['Drew', 'neutral', 'English (from Greek)', 'Manly, brave (a short form of Andrew)', 'neutral short', 1, '', '', { dispute: 'Often a short form of Andrew, but it may also come from the French town of Dreux or an Irish surname meaning "descendant of the druid".' }],
  [
    'Emery',
    'neutral',
    'Germanic (via Norman French)',
    'Uncertain',
    'neutral modern',
    3,
    'Em',
    'Emory',
    { dispute: 'From the medieval Emmerich; its Germanic roots are often read as "work" and "power", but sources differ.' },
  ],
  ['Finley', 'neutral', 'Scottish', 'Fair warrior', 'neutral modern', 2, 'Finn', 'Finlay'],
  ['Gray', 'neutral', 'English', 'Grey, grey-haired', 'neutral short', 1, '', 'Grey'],
  ['Harley', 'neutral', 'Old English', 'Hare clearing', 'neutral modern', 2, '', ''],
  ['Harlow', 'neutral', 'Old English', 'Rock hill; or army hill', 'neutral modern', 2, '', ''],
  ['Indigo', 'neutral', 'English (word name)', 'Named for the deep blue dye', 'nature neutral', 3, 'Indie', ''],
  ['Jamie', 'neutral', 'Scottish (from Hebrew)', 'Supplanter (a pet form of James)', 'neutral', 2, '', 'Jaime'],
  ['Jules', 'neutral', 'French (from Latin)', 'From the Roman family name Julius', 'neutral short european', 1, '', ''],
  ['Justice', 'neutral', 'English', 'Justice, fairness', 'neutral modern', 2, '', ''],
  ['Kendall', 'neutral', 'English', 'Valley of the River Kent', 'neutral', 2, 'Kenny', 'Kendal'],
  ['Kerry', 'neutral', 'Irish', 'From County Kerry', 'neutral', 2, '', ''],
  ['Kit', 'neutral', 'English', 'A short form of Christopher and Katherine', 'neutral short', 1, '', ''],
  ['Leighton', 'neutral', 'Old English', 'Herb garden', 'neutral', 2, '', 'Layton'],
  [
    'Lennon',
    'neutral',
    'Irish (surname)',
    'Uncertain',
    'neutral modern',
    2,
    '',
    '',
    { dispute: 'From the Irish surname O Leannain; "lover" is a common reading, but the meaning is debated.' },
  ],
  ['Lennox', 'neutral', 'Scottish', 'From the Scottish district of Lennox', 'neutral modern', 2, '', 'Lenox'],
  ['Leslie', 'neutral', 'Scottish', 'From a Scottish place name', 'neutral vintage', 2, 'Les', 'Lesley'],
  ['Lyric', 'neutral', 'Greek', 'Of the lyre; the words of a song', 'neutral modern', 2, '', ''],
  ['Marley', 'neutral', 'English', 'From an English place name', 'neutral modern', 2, '', 'Marlee'],
  ['Milan', 'neutral', 'Slavic', 'Gracious, dear; also the Italian city', 'neutral european', 2, '', ''],
  ['Monroe', 'neutral', 'Scottish', 'Mouth of the River Roe', 'neutral', 2, '', 'Munro'],
  ['Oakley', 'neutral', 'Old English', 'Oak clearing', 'nature neutral', 2, '', ''],
  ['Ocean', 'neutral', 'Greek (via English)', 'Ocean', 'nature neutral', 2, '', ''],
  ['Palmer', 'neutral', 'English', 'Pilgrim who carried a palm branch', 'neutral', 2, '', ''],
  ['Peyton', 'neutral', 'Old English', 'Town of Paega', 'neutral modern', 2, '', 'Payton'],
  ['Phoenix', 'neutral', 'Greek', 'The mythical bird reborn from fire', 'neutral modern', 2, '', ''],
  ['Presley', 'neutral', 'English (surname)', 'Priest meadow', 'neutral southern', 2, '', ''],
  ['Quinn', 'neutral', 'Irish', 'Descendant of Conn (chief)', 'neutral short', 1, '', ''],
  ['Reese', 'neutral', 'Welsh', 'Ardor, enthusiasm (a form of Rhys)', 'neutral short', 1, '', 'Rhys', { dispute: 'A form of Rhys; some sources read it as "ardour", others as "wreath".' }],
  ['Riley', 'neutral', 'English / Irish', 'Rye clearing (English); also an Irish surname', 'neutral modern', 2, '', 'Rylee'],
  ['Robin', 'neutral', 'English (from Germanic)', 'Bright fame (a pet form of Robert); also the bird', 'neutral nature', 2, '', ''],
  ['Rory', 'neutral', 'Irish', 'Red king', 'neutral', 2, '', 'Ruairi'],
  [
    'Salem',
    'neutral',
    'Hebrew',
    'Peace',
    'biblical neutral',
    2,
    '',
    '',
    { bible: 'Genesis 14:18', sig: 'The city of the priest-king Melchizedek.' },
  ],
  ['Scout', 'neutral', 'English', 'Scout, lookout', 'neutral short', 1, '', ''],
  ['Skyler', 'neutral', 'Dutch', 'Scholar', 'neutral modern', 2, 'Sky', 'Schuyler'],
  ['Sydney', 'neutral', 'Old English', 'Wide island', 'neutral', 2, 'Syd', 'Sidney'],
  ['Tatum', 'neutral', 'Old English', 'Homestead of Tata', 'neutral modern', 2, '', ''],
  ['Taylor', 'neutral', 'English (occupational)', 'Tailor', 'neutral modern', 2, '', ''],
  ['Wynn', 'neutral', 'Welsh', 'White, fair, blessed', 'neutral short', 1, '', 'Wynne'],
];
