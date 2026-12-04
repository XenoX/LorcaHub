/**
 * Format Coconut (official beta multiplayer format).
 * Sources: https://disneylorcana.com/en/news/2026/08/format-coconut/
 *          https://disneylorcana.com/en/news/2026/11/update-to-core-constructed-format-and-format-coconut/
 *
 * Keep the keys / inks / names in sync with backend/src/constants/coconut.ts.
 * Ability texts: English is official, French is our own translation.
 */

export type CoconutInk = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';

export interface CoconutDefinition {
  /** Stable slug stored on Deck.coconutKey */
  key: string;
  ink: CoconutInk;
  /** English full name of the associated card ("Name - Version"), allowed up to 4 copies */
  characterFullName: string;
  /** Other English full names this Coconut allows up to 4 copies of */
  extraFourCopyNames?: string[];
  ability: { en: string; fr: string };
}

export const COCONUT_CARDS: CoconutDefinition[] = [
  {
    key: 'ariel-spectacular-singer',
    ink: 'Amber',
    characterFullName: 'Ariel - Spectacular Singer',
    ability: {
      en: 'Whenever a Princess character of yours sings a song, gain lore equal to her ◊.',
      fr: 'Chaque fois qu\'un de vos personnages Princesse chante une chanson, gagnez autant de lore que sa valeur ◊.',
    },
  },
  {
    key: 'pocahontas-peacekeeper',
    ink: 'Amber',
    characterFullName: 'Pocahontas - Peacekeeper',
    ability: {
      en: 'Once during your turn, you may choose a character. Until the start of your next turn, they get +1 ◊ and can\'t challenge and must quest if able.',
      fr: 'Une fois pendant votre tour, vous pouvez choisir un personnage. Jusqu\'au début de votre prochain tour, il gagne +1 ◊, ne peut pas défier et doit partir à l\'aventure si possible.',
    },
  },
  {
    key: 'stitch-rock-star',
    ink: 'Amber',
    characterFullName: 'Stitch - Rock Star',
    ability: {
      en: 'Once during your turn, you may play a character with cost 2 or less from your hand for free. If you have a character named Stitch in play, you may play a character with cost 2 or less from your discard for free instead.',
      fr: 'Une fois pendant votre tour, vous pouvez jouer gratuitement un personnage de coût 2 ou moins depuis votre main. Si vous avez un personnage nommé Stitch en jeu, vous pouvez à la place jouer gratuitement un personnage de coût 2 ou moins depuis votre défausse.',
    },
  },
  {
    key: 'dumbo-ninth-wonder-of-the-universe',
    ink: 'Amethyst',
    characterFullName: 'Dumbo - Ninth Wonder of the Universe',
    ability: {
      en: 'You may use the ⟳ abilities of your characters the turn they\'re played.',
      fr: 'Vous pouvez utiliser les capacités ⟳ de vos personnages le tour où ils sont joués.',
    },
  },
  {
    key: 'snow-white-merry-as-the-morning',
    ink: 'Amethyst',
    characterFullName: 'Snow White - Merry as the Morning',
    ability: {
      en: 'Once per game during your turn, you may reveal your hand. If you have a Snow White and 7 or more Seven Dwarfs character cards with different names among the cards in your hand, in your discard, and in play, your characters get +2 ◊ for the rest of the game.',
      fr: 'Une fois par partie pendant votre tour, vous pouvez révéler votre main. Si vous avez une Blanche-Neige et au moins 7 cartes personnage Sept Nains de noms différents parmi les cartes de votre main, de votre défausse et en jeu, vos personnages gagnent +2 ◊ pour le reste de la partie.',
    },
  },
  {
    key: 'winnie-the-pooh-hunny-wizard',
    ink: 'Amethyst',
    characterFullName: 'Winnie the Pooh - Hunny Wizard',
    ability: {
      en: 'Whenever you play a character without an ability, you may pay 1 ⬡ to draw a card.',
      fr: 'Chaque fois que vous jouez un personnage sans capacité, vous pouvez payer 1 ⬡ pour piocher une carte.',
    },
  },
  {
    key: 'donald-duck-fred-honeywell',
    ink: 'Emerald',
    characterFullName: 'Donald Duck - Fred Honeywell',
    ability: {
      en: 'You pay 1 ⬡ less to use Boost abilities.',
      fr: 'Vous payez 1 ⬡ de moins pour utiliser les capacités Boost.',
    },
  },
  {
    key: 'robin-hood-sneaky-sleuth',
    ink: 'Emerald',
    characterFullName: 'Robin Hood - Sneaky Sleuth',
    ability: {
      en: 'Once per game during your turn, you may deal 1 damage to each opposing character.',
      fr: 'Une fois par partie pendant votre tour, vous pouvez infliger 1 dommage à chaque personnage adverse.',
    },
  },
  {
    key: 'ursula-deceiver-of-all',
    ink: 'Emerald',
    characterFullName: 'Ursula - Deceiver of All',
    ability: {
      en: 'Your characters count as having +1 cost for singing songs. Your characters named Ursula count as having +2 cost instead.',
      fr: 'Vos personnages sont considérés comme ayant +1 en coût pour chanter des chansons. Vos personnages nommés Ursula sont considérés comme ayant +2 à la place.',
    },
  },
  {
    key: 'mickey-mouse-brave-little-tailor',
    ink: 'Ruby',
    characterFullName: 'Mickey Mouse - Brave Little Tailor',
    ability: {
      en: 'Mickey Mouse character cards in your hand, deck, and discard gain Shift 2 ⬡.',
      fr: 'Les cartes personnage Mickey Mouse de votre main, de votre deck et de votre défausse gagnent Alter 2 ⬡.',
    },
  },
  {
    key: 'mr-incredible-super-strong',
    ink: 'Ruby',
    characterFullName: 'Mr. Incredible - Super Strong',
    ability: {
      en: 'Whenever you play a Super character, they gain Rush this turn and you may exert chosen opposing character with less ¤ than them.',
      fr: 'Chaque fois que vous jouez un personnage Super, il gagne Charge ce tour-ci et vous pouvez épuiser un personnage adverse choisi ayant moins de ¤ que lui.',
    },
  },
  {
    key: 'sisu-emboldened-warrior',
    ink: 'Ruby',
    characterFullName: 'Sisu - Emboldened Warrior',
    ability: {
      en: 'All characters with more ¤ than each opposing character can quest the turn they\'re played.',
      fr: 'Tous les personnages ayant plus de ¤ que chaque personnage adverse peuvent partir à l\'aventure le tour où ils sont joués.',
    },
  },
  {
    key: 'moana-curious-explorer',
    ink: 'Sapphire',
    characterFullName: 'Moana - Curious Explorer',
    ability: {
      en: 'During your turn, if you have a Moana, Heihei, or Pua character in play, you may ink an additional card.',
      fr: 'Pendant votre tour, si vous avez un personnage Vaiana, Heihei ou Pua en jeu, vous pouvez mettre une carte supplémentaire dans votre encrier.',
    },
  },
  {
    key: 'mufasa-ruler-of-pride-rock',
    ink: 'Sapphire',
    characterFullName: 'Mufasa - Ruler of Pride Rock',
    ability: {
      en: 'Once per game during your turn, you may pay 5 ⬡ to put the top 3 cards of your deck into your inkwell facedown and exerted.',
      fr: 'Une fois par partie pendant votre tour, vous pouvez payer 5 ⬡ pour placer les 3 premières cartes de votre deck dans votre encrier, face cachée et épuisées.',
    },
  },
  {
    key: 'nick-wilde-wily-fox',
    ink: 'Sapphire',
    characterFullName: 'Nick Wilde - Wily Fox',
    extraFourCopyNames: ['Pawpsicle'],
    ability: {
      en: 'You can have up to 4 copies of an item card named Pawpsicle in your deck. Once during your turn, you may banish 4 of your items. If you do, gain 4 lore.',
      fr: 'Vous pouvez avoir jusqu\'à 4 exemplaires d\'une carte objet nommée Glace à l\'eau (Pawpsicle) dans votre deck. Une fois pendant votre tour, vous pouvez bannir 4 de vos objets. Si vous le faites, gagnez 4 lore.',
    },
  },
  {
    key: 'john-silver-greedy-treasure-seeker',
    ink: 'Steel',
    characterFullName: 'John Silver - Greedy Treasure Seeker',
    ability: {
      en: 'Each of your locations gains Resist +1 for each character there.',
      fr: 'Chacun de vos lieux gagne Résistance +1 pour chaque personnage qui s\'y trouve.',
    },
  },
  {
    key: 'scar-finally-king',
    ink: 'Steel',
    characterFullName: 'Scar - Finally King',
    ability: {
      en: 'During your turn, you pay 1 ⬡ less for the first Ally character you play.',
      fr: 'Pendant votre tour, vous payez 1 ⬡ de moins pour le premier personnage Allié que vous jouez.',
    },
  },
  {
    key: 'tinker-bell-giant-fairy',
    ink: 'Steel',
    characterFullName: 'Tinker Bell - Giant Fairy',
    ability: {
      en: 'Whenever one of your other abilities or actions deals damage to an opposing character, deal 1 damage to that character.',
      fr: 'Chaque fois qu\'une de vos autres capacités ou actions inflige des dommages à un personnage adverse, infligez 1 dommage à ce personnage.',
    },
  },
];

export const COCONUT_INKS: CoconutInk[] = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

/** English full names banned in Format Coconut (since 2026-11-03: Bend to My Will). */
export const COCONUT_BANNED: string[] = ['Bend to My Will'];

export const COCONUT_MIN_CARDS = 60;
export const COCONUT_MAX_INKS = 3;
export const COCONUT_WIN_LORE = 25;

export const COCONUT_NEWS_URLS = {
  announcement: 'https://disneylorcana.com/en/news/2026/08/format-coconut/',
  update: 'https://disneylorcana.com/en/news/2026/11/update-to-core-constructed-format-and-format-coconut/',
};

export function getCoconut(key: string | null | undefined): CoconutDefinition | undefined {
  if (!key) return undefined;
  return COCONUT_CARDS.find((c) => c.key === key);
}

export function getCoconutAbility(coconut: CoconutDefinition, language: string): string {
  return language === 'fr' ? coconut.ability.fr : coconut.ability.en;
}

/** Display name of a Coconut, e.g. `Moana – "Curious Explorer"` (as printed by Ravensburger). */
export function getCoconutTitle(coconut: CoconutDefinition): string {
  const [name, version] = coconut.characterFullName.split(' - ');
  return version ? `${name} – "${version}"` : name;
}
