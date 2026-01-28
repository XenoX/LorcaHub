export interface Playmat {
  id: string;
  name: string;
  filename: string;
}

export type PlaymatSelection =
  | { type: 'default' }
  | { type: 'random' }
  | { type: 'playmat'; id: string };

export const PLAYMAT_STORAGE_KEY = 'lorcahub_duel_playmat';

export const PLAYMATS: Playmat[] = [
  // Season 7 playmats
  { id: 'beast', name: 'Beast', filename: 'beast.jpg' },
  { id: 'belle', name: 'Belle', filename: 'belle.jpg' },
  { id: 'bolt', name: 'Bolt', filename: 'bolt.jpg' },
  { id: 'iago', name: 'Iago', filename: 'iago.jpg' },
  { id: 'jafar-s7', name: 'Jafar (S7)', filename: 'jafar-s7.jpg' },
  { id: 'mad-hatter', name: 'Mad Hatter', filename: 'mad-hatter.jpg' },
  { id: 'mirabel-s7', name: 'Mirabel (S7)', filename: 'mirabel-s7.jpg' },

  // Season 8 playmats
  { id: 'bruno-s8', name: 'Bruno (S8)', filename: 'bruno-s8.jpg' },
  { id: 'mulan-s8', name: 'Mulan (S8)', filename: 'mulan-s8.jpg' },
  { id: 'rapunzel', name: 'Rapunzel', filename: 'rapunzel.jpg' },
  { id: 'stitch-s8', name: 'Stitch (S8)', filename: 'stitch-s8.jpg' },
  { id: 'tiana', name: 'Tiana', filename: 'tiana.jpg' },
  { id: 'jafar-s8', name: 'Jafar (S8)', filename: 'jafar-s8.jpg' },

  // WebP playmats
  { id: 'maui', name: 'Maui', filename: 'maui.webp' },
  { id: 'ursula', name: 'Ursula', filename: 'ursula.webp' },
  { id: 'ursula-giant', name: 'Ursula (Giant)', filename: 'ursula_2.webp' },
  { id: 'bruno', name: 'Bruno', filename: 'bruno.webp' },
  { id: 'mirabel', name: 'Mirabel', filename: 'mirabelle.webp' },
  { id: 'hercules', name: 'Hercules', filename: 'hercule.webp' },
  { id: 'vanellope', name: 'Vanellope', filename: 'vanellope.webp' },
  { id: 'anna', name: 'Anna', filename: 'anna.webp' },
  { id: 'ariel', name: 'Ariel', filename: 'ariel.webp' },
  { id: 'elsa', name: 'Elsa', filename: 'elsa.webp' },
  { id: 'donald', name: 'Donald', filename: 'donald.webp' },
  { id: 'kronk', name: 'Kronk', filename: 'kronk.webp' },
  { id: 'scar', name: 'Scar', filename: 'scar.webp' },
  { id: 'ralph', name: 'Ralph', filename: 'ralph.webp' },
  { id: 'sisu', name: 'Sisu', filename: 'sisu.webp' },
  { id: 'mulan', name: 'Mulan', filename: 'mulan.webp' },
];

export function getPlaymatUrl(playmat: Playmat): string {
  return `/playmats/official/${playmat.filename}`;
}

export function getPlaymatById(id: string): Playmat | undefined {
  return PLAYMATS.find((p) => p.id === id);
}

export function getRandomPlaymat(): Playmat {
  return PLAYMATS[Math.floor(Math.random() * PLAYMATS.length)];
}
