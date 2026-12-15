export interface Playmat {
  id: string;
  name: string;
  filename: string;
}

export type PlaymatSelection =
  | { type: 'default' }
  | { type: 'random' }
  | { type: 'playmat'; id: string };

export const PLAYMAT_STORAGE_KEY = 'lorcahub_simulator_playmat';
/** Key used before the duel feature was removed, read once to keep the user's choice */
export const LEGACY_PLAYMAT_STORAGE_KEY = 'lorcahub_duel_playmat';

export const PLAYMATS: Playmat[] = [
  // Root playmats
  { id: 'aurora', name: 'Aurora', filename: 'aurore.webp' },
  { id: 'beast-alt', name: 'Beast', filename: 'beast.webp' },
  { id: 'hades-s10', name: 'Hades (S10)', filename: 'hades_s10.jpg' },
  { id: 'maleficent-s1', name: 'Maleficent (S1)', filename: 'maleficent_s1.jpg' },
  { id: 'mickey-s1', name: 'Mickey (S1)', filename: 'mickey_s1.webp' },
  { id: 'mulan-alt', name: 'Mulan', filename: 'mulan.webp' },
  { id: 'vision', name: 'Vision', filename: 'vision.webp' },

  // Season 7 playmats
  { id: 'beast', name: 'Beast (S7)', filename: 'official/beast.jpg' },
  { id: 'belle', name: 'Belle', filename: 'official/belle.jpg' },
  { id: 'bolt', name: 'Bolt', filename: 'official/bolt.jpg' },
  { id: 'iago', name: 'Iago', filename: 'official/iago.jpg' },
  { id: 'jafar-s7', name: 'Jafar (S7)', filename: 'official/jafar-s7.jpg' },
  { id: 'mad-hatter', name: 'Mad Hatter', filename: 'official/mad-hatter.jpg' },
  { id: 'mirabel-s7', name: 'Mirabel (S7)', filename: 'official/mirabel-s7.jpg' },

  // Season 8 playmats
  { id: 'bruno-s8', name: 'Bruno (S8)', filename: 'official/bruno-s8.jpg' },
  { id: 'mulan-s8', name: 'Mulan (S8)', filename: 'official/mulan-s8.jpg' },
  { id: 'rapunzel', name: 'Rapunzel', filename: 'official/rapunzel.jpg' },
  { id: 'stitch-s8', name: 'Stitch (S8)', filename: 'official/stitch-s8.jpg' },
  { id: 'tiana', name: 'Tiana', filename: 'official/tiana.jpg' },
  { id: 'jafar-s8', name: 'Jafar (S8)', filename: 'official/jafar-s8.jpg' },

  // Other official playmats
  { id: 'maui', name: 'Maui', filename: 'official/maui.webp' },
  { id: 'ursula', name: 'Ursula', filename: 'official/ursula.webp' },
  { id: 'ursula-giant', name: 'Ursula (Giant)', filename: 'official/ursula_2.webp' },
  { id: 'bruno', name: 'Bruno', filename: 'official/bruno.webp' },
  { id: 'mirabel', name: 'Mirabel', filename: 'official/mirabelle.webp' },
  { id: 'hercules', name: 'Hercules', filename: 'official/hercule.webp' },
  { id: 'vanellope', name: 'Vanellope', filename: 'official/vanellope.webp' },
  { id: 'anna', name: 'Anna', filename: 'official/anna.webp' },
  { id: 'ariel', name: 'Ariel', filename: 'official/ariel.webp' },
  { id: 'elsa', name: 'Elsa', filename: 'official/elsa.webp' },
  { id: 'donald', name: 'Donald', filename: 'official/donald.webp' },
  { id: 'kronk', name: 'Kronk', filename: 'official/kronk.webp' },
  { id: 'scar', name: 'Scar', filename: 'official/scar.webp' },
  { id: 'ralph', name: 'Ralph', filename: 'official/ralph.webp' },
  { id: 'sisu', name: 'Sisu', filename: 'official/sisu.webp' },
];

export function getPlaymatUrl(playmat: Playmat): string {
  return `/playmats/${playmat.filename}`;
}

export function getPlaymatById(id: string): Playmat | undefined {
  return PLAYMATS.find((p) => p.id === id);
}

export function getRandomPlaymat(): Playmat {
  return PLAYMATS[Math.floor(Math.random() * PLAYMATS.length)];
}
