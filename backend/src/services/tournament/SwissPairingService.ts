import { prisma } from '../../config/database';
import { ParticipantRole, ParticipantStatus } from '@prisma/client';
import { maxCardinalityMatching } from './maxCardinalityMatching';

/** Code d'erreur levé quand aucun pairage sans rematch n'existe pour la ronde */
export const NO_PAIRING_WITHOUT_REMATCH = 'NO_PAIRING_WITHOUT_REMATCH';

/** Garde-fou de la recherche avec retour arrière (largement suffisant en pratique) */
const SEARCH_STEP_LIMIT = 5000;

export interface Player {
  id: string; // participantId - used as unique identifier
  participantId: string;
  matchPoints: number;
  omwPercent: number; // Opponent Match Win percentage for tie-breaking
  gwPercent: number; // Game Win percentage for tie-breaking
  ogwPercent: number; // Opponent Game Win percentage for tie-breaking
  previousOpponentIds: Set<string>; // Track opponents (participantIds) to avoid rematches
  hasHadBye: boolean;
  teamId: string | null; // Team ID for inter-team tournaments
}

export interface Pairing {
  player1Id: string;
  player2Id: string | null; // null = bye
}

export interface PairingOptions {
  isFirstRound: boolean;
  isLastRound: boolean;
  isInterTeam?: boolean;
  /** Autoriser les rematchs (en nombre minimal) quand aucun pairage sans rematch n'existe */
  allowRematches?: boolean;
}

export class SwissPairingService {
  /**
   * Shuffle Fisher-Yates pour mélanger un tableau
   */
  private static shuffle<T>(array: T[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  /**
   * Génère les pairages pour une ronde Swiss
   * @param tournamentId ID du tournoi
   * @param roundNumber Numéro de la ronde à générer
   * @param totalRounds Nombre total de rondes prévues (pour savoir si c'est la dernière)
   * @param isInterTeam Si true, éviter de pairer des joueurs de la même équipe
   * @param allowRematches Si true, autoriser des rematchs (en nombre minimal) quand c'est inévitable
   * @returns Liste des pairages
   */
  static async generatePairings(
    tournamentId: string,
    roundNumber: number,
    totalRounds?: number,
    isInterTeam: boolean = false,
    allowRematches: boolean = false
  ): Promise<Pairing[]> {
    // 1. Récupérer tous les participants joueurs actifs (approuvés et non droppés)
    const participants = await prisma.tournamentParticipant.findMany({
      where: {
        tournamentId,
        role: ParticipantRole.PLAYER,
        status: ParticipantStatus.APPROVED,
      },
      include: {
        standing: true,
      },
    });

    // Filtrer les joueurs non droppés (inclure les participants manuels)
    const activePlayers = participants.filter(
      (p) => !p.standing?.isDropped
    );

    if (activePlayers.length === 0) {
      throw new Error('No active players in tournament');
    }

    // 1b. Si tournoi inter-équipes, récupérer les appartenances aux équipes
    // Map participantId -> teamId (via userId pour ceux qui ont un compte)
    const teamMembershipMap = new Map<string, string>();
    if (isInterTeam) {
      const userIds = activePlayers
        .map(p => p.userId)
        .filter((id): id is string => id !== null);
      if (userIds.length > 0) {
        const teamMemberships = await prisma.teamMember.findMany({
          where: {
            userId: { in: userIds },
          },
          select: {
            userId: true,
            teamId: true,
          },
        });
        // Map userId -> teamId d'abord
        const userTeamMap = new Map<string, string>();
        teamMemberships.forEach(tm => userTeamMap.set(tm.userId, tm.teamId));
        // Puis convertir en participantId -> teamId
        activePlayers.forEach(p => {
          if (p.userId && userTeamMap.has(p.userId)) {
            teamMembershipMap.set(p.id, userTeamMap.get(p.userId)!);
          }
        });
      }
    }

    // 2. Récupérer l'historique des matchs pour éviter les rematches
    // Note: player1Id/player2Id stockent maintenant des participantId
    const previousMatches = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        isBye: false,
      },
      select: {
        player1Id: true,
        player2Id: true,
      },
    });

    // 2b. Récupérer l'historique des BYE séparément
    const previousByes = await prisma.tournamentMatch.findMany({
      where: {
        tournamentId,
        isBye: true,
      },
      select: {
        player1Id: true,
        player2Id: true,
      },
    });

    // 3. Construire les données des joueurs en utilisant participantId comme identifiant
    const players: Player[] = activePlayers.map((participant) => {
      const standing = participant.standing;
      const previousOpponentIds = new Set<string>();
      const participantId = participant.id;

      // Ajouter les opposants précédents (player1Id/player2Id sont des participantId)
      previousMatches.forEach((match) => {
        if (match.player1Id === participantId && match.player2Id) {
          previousOpponentIds.add(match.player2Id);
        } else if (match.player2Id === participantId && match.player1Id) {
          previousOpponentIds.add(match.player1Id);
        }
      });

      // Vérifier si le joueur a déjà eu un bye
      const hasHadBye = previousByes.some(
        (match) =>
          match.player1Id === participantId ||
          match.player2Id === participantId
      );

      return {
        id: participantId,
        participantId,
        matchPoints: standing?.matchPoints || 0,
        omwPercent: standing?.omwPercent || 0,
        gwPercent: standing?.gwPercent || 0,
        ogwPercent: standing?.ogwPercent || 0,
        previousOpponentIds,
        hasHadBye,
        teamId: teamMembershipMap.get(participantId) || null,
      };
    });

    // 4. Générer les pairages selon le type de ronde
    const isFirstRound = roundNumber === 1;
    const isLastRound = totalRounds !== undefined && roundNumber === totalRounds;

    return this.pairPlayers(players, { isFirstRound, isLastRound, isInterTeam, allowRematches });
  }

  /**
   * Algorithme de pairage Swiss
   * - Aucun rematch : contrainte stricte. Si aucun pairage sans rematch n'existe,
   *   lève NO_PAIRING_WITHOUT_REMATCH (sauf si allowRematches, auquel cas le nombre de rematchs est minimisé)
   * - BYE : choisi comme avant (pas de BYE précédent > moins de points > aléatoire). Si ce choix rend
   *   un pairage sans rematch impossible, on essaie le candidat éligible suivant
   * - Ordre de préférence des adversaires :
   *   - R1 : ordre aléatoire
   *   - Rondes intermédiaires : groupes de points (du plus haut au plus bas), mélangés dans chaque groupe
   *   - Dernière ronde : classement strict, 1v2, 3v4...
   * - Priorités : pas de rematch > pas de joueurs de la même équipe (inter-équipes) > proximité au classement
   */
  static pairPlayers(players: Player[], options: PairingOptions): Pairing[] {
    const { isFirstRound, isLastRound, isInterTeam = false, allowRematches = false } = options;

    const byeCandidates: (Player | null)[] =
      players.length % 2 === 1 ? this.orderByeCandidates(players) : [null];

    let best: { byePlayer: Player | null; order: Player[]; minRematches: number } | null = null;

    for (const byePlayer of byeCandidates) {
      const order = players.filter((p) => p.id !== byePlayer?.id);
      if (isFirstRound) {
        this.shuffle(order);
      } else if (isLastRound) {
        this.sortByRanking(order);
      } else {
        this.orderByBrackets(order);
      }

      const minRematches = this.countMinimumRematches(order);
      if (best === null || minRematches < best.minRematches) {
        best = { byePlayer, order, minRematches };
      }
      if (minRematches === 0) break;
    }

    if (best === null) {
      return [];
    }

    if (best.minRematches > 0 && !allowRematches) {
      throw new Error(NO_PAIRING_WITHOUT_REMATCH);
    }

    const pairings: Pairing[] = [];
    if (best.byePlayer) {
      pairings.push({ player1Id: best.byePlayer.id, player2Id: null });
    }
    pairings.push(...this.buildPairings(best.order, best.minRematches, isInterTeam));
    return pairings;
  }

  /**
   * Ordonne les candidats au BYE
   * Même règle qu'avant : joueurs sans BYE précédent (ou tous si tout le monde en a eu un),
   * moins de points d'abord, aléatoire entre égalités. Le premier est le choix normal,
   * les suivants ne servent que si le premier rend un pairage sans rematch impossible.
   */
  private static orderByeCandidates(players: Player[]): Player[] {
    const eligiblePlayers = players.filter((p) => !p.hasHadBye);
    const pool = eligiblePlayers.length > 0 ? [...eligiblePlayers] : [...players];
    this.shuffle(pool);
    // Tri stable : le mélange départage les égalités de points
    pool.sort((a, b) => a.matchPoints - b.matchPoints);
    return pool;
  }

  /**
   * Groupe par points (du plus haut au plus bas) en mélangeant chaque groupe
   */
  private static orderByBrackets(players: Player[]): void {
    this.shuffle(players);
    players.sort((a, b) => b.matchPoints - a.matchPoints);
  }

  /**
   * Tri par classement strict (points > OMW% > GW% > OGW%)
   */
  private static sortByRanking(players: Player[]): void {
    players.sort((a, b) => {
      if (b.matchPoints !== a.matchPoints) {
        return b.matchPoints - a.matchPoints;
      }
      if (b.omwPercent !== a.omwPercent) {
        return b.omwPercent - a.omwPercent;
      }
      if (b.gwPercent !== a.gwPercent) {
        return b.gwPercent - a.gwPercent;
      }
      return b.ogwPercent - a.ogwPercent;
    });
  }

  /**
   * Helper pour vérifier si deux joueurs sont de la même équipe
   */
  private static isSameTeam(player1: Player, player2: Player): boolean {
    return player1.teamId !== null && player2.teamId !== null && player1.teamId === player2.teamId;
  }

  private static havePlayed(player1: Player, player2: Player): boolean {
    return player1.previousOpponentIds.has(player2.id) || player2.previousOpponentIds.has(player1.id);
  }

  /**
   * Couplage maximum sur le graphe "n'ont jamais joué ensemble"
   */
  private static matchWithoutRematches(players: Player[]): number[] {
    const adjacency = players.map((p1, i) =>
      players.flatMap((p2, j) => (i !== j && !this.havePlayed(p1, p2) ? [j] : []))
    );
    return maxCardinalityMatching(players.length, adjacency);
  }

  /**
   * Nombre minimum de rematchs inévitables pour pairer ces joueurs (0 = un pairage sans rematch existe)
   */
  private static countMinimumRematches(players: Player[]): number {
    const match = this.matchWithoutRematches(players);
    const unmatched = match.filter((m) => m === -1).length;
    return Math.floor(unmatched / 2);
  }

  /**
   * Construit les pairages en suivant l'ordre de préférence, avec au plus `maxRematches` rematchs.
   * Recherche avec retour arrière : le premier joueur non pairé prend le premier adversaire valide
   * (comme l'ancien algorithme glouton), mais on revient en arrière au lieu de forcer un rematch.
   */
  private static buildPairings(order: Player[], maxRematches: number, isInterTeam: boolean): Pairing[] {
    const pairs = this.searchPairs(order, maxRematches, isInterTeam) ?? this.fallbackPairs(order);
    return pairs
      .sort((a, b) => a[0] - b[0])
      .map(([i, j]) => ({ player1Id: order[i].id, player2Id: order[j].id }));
  }

  private static searchPairs(
    order: Player[],
    maxRematches: number,
    isInterTeam: boolean
  ): [number, number][] | null {
    const n = order.length;
    const paired = new Array<boolean>(n).fill(false);
    const pairs: [number, number][] = [];
    let steps = 0;
    let budgetExceeded = false;

    const canPlay = (a: number, b: number) => !this.havePlayed(order[a], order[b]);

    // Vérification anticipée : chaque joueur qui pouvait affronter i ou j doit garder un adversaire possible
    const othersStillPairable = (i: number, j: number): boolean => {
      for (let k = 0; k < n; k++) {
        if (paired[k] || !(canPlay(k, i) || canPlay(k, j))) continue;
        let hasOpponent = false;
        for (let m = 0; m < n; m++) {
          if (m !== k && !paired[m] && canPlay(k, m)) {
            hasOpponent = true;
            break;
          }
        }
        if (!hasOpponent) return false;
      }
      return true;
    };

    const search = (from: number, rematchesLeft: number): boolean => {
      let i = from;
      while (i < n && paired[i]) i++;
      if (i === n) return true;

      if (++steps > SEARCH_STEP_LIMIT) {
        budgetExceeded = true;
        return false;
      }

      // Candidats par priorité : sans rematch & autre équipe, sans rematch & même équipe,
      // puis (si autorisé) rematch & autre équipe, rematch & même équipe
      const tiers: number[][] = [[], [], [], []];
      for (let j = i + 1; j < n; j++) {
        if (paired[j]) continue;
        const isRematch = !canPlay(i, j);
        if (isRematch && rematchesLeft === 0) continue;
        const sameTeam = isInterTeam && this.isSameTeam(order[i], order[j]);
        tiers[(isRematch ? 2 : 0) + (sameTeam ? 1 : 0)].push(j);
      }

      paired[i] = true;
      for (const tier of tiers) {
        for (const j of tier) {
          const left = canPlay(i, j) ? rematchesLeft : rematchesLeft - 1;
          paired[j] = true;
          if (left > 0 || othersStillPairable(i, j)) {
            pairs.push([i, j]);
            if (search(i + 1, left)) return true;
            pairs.pop();
          }
          paired[j] = false;
          if (budgetExceeded) {
            paired[i] = false;
            return false;
          }
        }
      }
      paired[i] = false;
      return false;
    };

    return search(0, maxRematches) ? pairs : null;
  }

  /**
   * Filet de sécurité si la recherche dépasse son budget : couplage maximum sans rematch
   * (le nombre de rematchs reste minimal, mais l'ordre de préférence n'est plus garanti)
   */
  private static fallbackPairs(order: Player[]): [number, number][] {
    const match = this.matchWithoutRematches(order);
    const pairs: [number, number][] = [];
    const unmatched: number[] = [];
    match.forEach((partner, i) => {
      if (partner === -1) unmatched.push(i);
      else if (i < partner) pairs.push([i, partner]);
    });
    for (let k = 0; k + 1 < unmatched.length; k += 2) {
      pairs.push([unmatched[k], unmatched[k + 1]]);
    }
    return pairs;
  }

  /**
   * Calcule le nombre de rondes recommandé en fonction du nombre de joueurs
   * Basé sur les standards des tournois Lorcana/Magic
   */
  static calculateNumberOfRounds(playerCount: number): number {
    if (playerCount <= 8) return 3;
    if (playerCount <= 16) return 4;
    if (playerCount <= 32) return 5;
    if (playerCount <= 64) return 6;
    if (playerCount <= 128) return 7;
    if (playerCount <= 226) return 8;
    return 9;
  }

  /**
   * Assigne des numéros de tables aux pairages
   * Tables assignées par ordre de classement (meilleurs joueurs = table 1)
   */
  static assignTableNumbers(pairings: Pairing[]): Map<Pairing, number> {
    const tableNumbers = new Map<Pairing, number>();
    let tableNumber = 1;

    pairings.forEach((pairing) => {
      tableNumbers.set(pairing, tableNumber++);
    });

    return tableNumbers;
  }
}
