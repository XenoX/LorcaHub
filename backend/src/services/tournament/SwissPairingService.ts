import { prisma } from '../../config/database';
import { TournamentParticipant, TournamentStanding, ParticipantRole, ParticipantStatus } from '@prisma/client';

interface Player {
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

interface Pairing {
  player1Id: string;
  player2Id: string | null; // null = bye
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
   * @returns Liste des pairages
   */
  static async generatePairings(
    tournamentId: string,
    roundNumber: number,
    totalRounds?: number,
    isInterTeam: boolean = false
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

    const pairings = this.pairPlayers(players, isFirstRound, isLastRound, isInterTeam);

    return pairings;
  }

  /**
   * Algorithme de pairage Swiss
   * - R1 : Shuffle complet puis pairing simple (ou avec évitement d'équipe si inter-équipes)
   * - Rondes intermédiaires : Grouper par points, shuffle dans chaque groupe, floating pour éviter rematches
   * - Dernière ronde : Tri strict par classement, pairing 1v2, 3v4...
   */
  private static pairPlayers(players: Player[], isFirstRound: boolean, isLastRound: boolean, isInterTeam: boolean = false): Pairing[] {
    const pairings: Pairing[] = [];

    // Gérer le BYE si nombre impair
    let byePlayer: Player | null = null;
    if (players.length % 2 === 1) {
      byePlayer = this.selectByePlayer(players);
      pairings.push({
        player1Id: byePlayer.id,
        player2Id: null,
      });
    }

    // Filtrer les joueurs actifs (sans le joueur qui a le BYE)
    const activePlayers = byePlayer
      ? players.filter((p) => p.id !== byePlayer!.id)
      : [...players];

    if (isFirstRound) {
      // RONDE 1 : Shuffle complet puis pairing
      this.shuffle(activePlayers);
      if (isInterTeam) {
        // Avec évitement d'équipe pour les tournois inter-équipes
        this.pairWithTeamAvoidance(activePlayers, pairings);
      } else {
        this.pairInOrder(activePlayers, pairings);
      }
    } else if (isLastRound) {
      // DERNIÈRE RONDE : Tri strict par classement, pairing 1v2, 3v4...
      this.sortByRanking(activePlayers);
      this.pairByRanking(activePlayers, pairings, isInterTeam);
    } else {
      // RONDES INTERMÉDIAIRES : Grouper par points, shuffle dans chaque groupe, floating
      this.pairWithFloating(activePlayers, pairings, isInterTeam);
    }

    return pairings;
  }

  /**
   * Sélectionne le joueur qui recevra le BYE
   * Prioriser : joueurs sans BYE précédent > joueurs avec moins de points > aléatoire
   */
  private static selectByePlayer(players: Player[]): Player {
    // Trouver le score minimum parmi les joueurs sans BYE précédent
    const eligiblePlayers = players.filter(p => !p.hasHadBye);
    const pool = eligiblePlayers.length > 0 ? eligiblePlayers : players;

    // Trouver le score minimum
    const minPoints = Math.min(...pool.map(p => p.matchPoints));

    // Filtrer les joueurs avec le score minimum
    const candidates = pool.filter(p => p.matchPoints === minPoints);

    // Sélectionner aléatoirement parmi les candidats
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }

  /**
   * Pairing simple dans l'ordre (pour R1 après shuffle)
   */
  private static pairInOrder(players: Player[], pairings: Pairing[]): void {
    for (let i = 0; i < players.length - 1; i += 2) {
      pairings.push({
        player1Id: players[i].id,
        player2Id: players[i + 1].id,
      });
    }
  }

  /**
   * Pairing avec évitement d'équipe (pour R1 des tournois inter-équipes)
   * Essaie de ne pas pairer des joueurs de la même équipe
   */
  private static pairWithTeamAvoidance(players: Player[], pairings: Pairing[]): void {
    const unpaired = [...players];

    while (unpaired.length >= 2) {
      const player1 = unpaired.shift()!;

      // Chercher un adversaire d'une équipe différente
      let validIndex = unpaired.findIndex(p =>
        player1.teamId === null || p.teamId === null || player1.teamId !== p.teamId
      );

      // Si aucun adversaire d'équipe différente, prendre le premier disponible
      if (validIndex === -1) {
        validIndex = 0;
      }

      const player2 = unpaired.splice(validIndex, 1)[0];
      pairings.push({
        player1Id: player1.id,
        player2Id: player2.id,
      });
    }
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

  /**
   * Pairing par classement pour la dernière ronde (1v2, 3v4...)
   * Évite les rematches (et les matchs intra-équipe si isInterTeam)
   */
  private static pairByRanking(players: Player[], pairings: Pairing[], isInterTeam: boolean = false): void {
    this.pairAvoidingRematches(players, pairings, isInterTeam);
  }

  /**
   * Pairing pour rondes intermédiaires
   * - Groupe par points (du plus haut au plus bas)
   * - Shuffle dans chaque groupe
   * - Un joueur sans adversaire valide dans son groupe descend (float down) vers le groupe suivant
   * - Si isInterTeam, évite aussi les matchs intra-équipe
   */
  private static pairWithFloating(players: Player[], pairings: Pairing[], isInterTeam: boolean = false): void {
    const brackets = new Map<number, Player[]>();
    players.forEach((player) => {
      if (!brackets.has(player.matchPoints)) {
        brackets.set(player.matchPoints, []);
      }
      brackets.get(player.matchPoints)!.push(player);
    });

    const ordered: Player[] = [];
    for (const key of Array.from(brackets.keys()).sort((a, b) => b - a)) {
      const bracket = brackets.get(key)!;
      this.shuffle(bracket);
      ordered.push(...bracket);
    }

    this.pairAvoidingRematches(ordered, pairings, isInterTeam);
  }

  /**
   * Appaire une liste ordonnée de joueurs (ordre = préférence : chaque joueur est apparié
   * au plus proche joueur suivant valide), avec retour arrière quand la fin de liste
   * ne peut plus être appariée sans rematch. Un appariement glouton forçait des rematches
   * alors qu'une solution sans rematch existait.
   *
   * Contraintes essayées dans l'ordre :
   * 1. pas de rematch + équipes différentes (si isInterTeam)
   * 2. pas de rematch
   * 3. dernier recours : glouton, rematch forcé si nécessaire
   */
  private static pairAvoidingRematches(players: Player[], pairings: Pairing[], isInterTeam: boolean): void {
    const noRematch = (a: Player, b: Player) => !a.previousOpponentIds.has(b.id);
    const constraints: Array<(a: Player, b: Player) => boolean> = [];
    if (isInterTeam) {
      constraints.push((a, b) => noRematch(a, b) && !this.isSameTeam(a, b));
    }
    constraints.push(noRematch);

    for (const isValid of constraints) {
      const result = this.findPairing(players, isValid);
      if (result) {
        result.forEach(([a, b]) => pairings.push({ player1Id: a.id, player2Id: b.id }));
        return;
      }
    }

    // Aucune solution sans rematch trouvée : glouton en minimisant les rematches au fil de l'eau
    const pool = [...players];
    while (pool.length >= 2) {
      const player1 = pool.shift()!;
      let index = pool.findIndex((p) => noRematch(player1, p));
      if (index === -1) index = 0;
      const player2 = pool.splice(index, 1)[0];
      pairings.push({ player1Id: player1.id, player2Id: player2.id });
    }

    if (pool.length === 1) {
      console.warn('Un joueur reste sans adversaire après pairing:', pool[0].id);
    }
  }

  /**
   * Recherche en profondeur d'un appariement complet respectant isValid.
   * Retourne null si aucun n'existe (ou si le budget de recherche est épuisé).
   */
  private static findPairing(
    players: Player[],
    isValid: (a: Player, b: Player) => boolean,
    maxSteps: number = 200_000
  ): Array<[Player, Player]> | null {
    const n = players.length;
    if (n % 2 !== 0) return null;

    const compatible: boolean[][] = players.map((a, i) =>
      players.map((b, j) => i !== j && isValid(a, b) && isValid(b, a))
    );
    const used = new Array<boolean>(n).fill(false);
    const result: Array<[Player, Player]> = [];
    let steps = 0;

    // Élagage : chaque joueur restant doit avoir au moins un adversaire valide restant
    const everyoneHasAnOption = (): boolean => {
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        let ok = false;
        for (let j = 0; j < n; j++) {
          if (!used[j] && compatible[i][j]) {
            ok = true;
            break;
          }
        }
        if (!ok) return false;
      }
      return true;
    };

    const search = (from: number): boolean => {
      let i = from;
      while (i < n && used[i]) i++;
      if (i >= n) return true;
      if (++steps > maxSteps) return false;

      used[i] = true;
      for (let j = i + 1; j < n; j++) {
        if (used[j] || !compatible[i][j]) continue;
        used[j] = true;
        if (everyoneHasAnOption()) {
          result.push([players[i], players[j]]);
          if (search(i + 1)) return true;
          result.pop();
        }
        used[j] = false;
        if (steps > maxSteps) break;
      }
      used[i] = false;
      return false;
    };

    return search(0) ? result : null;
  }

  /**
   * Appaire les joueurs dans un bracket (même nombre de points)
   * Utilise un algorithme greedy pour éviter les rematches
   */
  private static pairBracket(
    bracketPlayers: Player[],
    unpaired: Set<string>,
    pairings: Pairing[]
  ): void {
    const bracket = bracketPlayers.filter((p) => unpaired.has(p.id));

    while (bracket.length >= 2) {
      const player1 = bracket[0];
      let paired = false;

      // Essayer de trouver un adversaire qui n'a pas encore joué contre player1
      for (let i = 1; i < bracket.length; i++) {
        const player2 = bracket[i];

        if (!player1.previousOpponentIds.has(player2.id)) {
          // Pairage trouvé !
          pairings.push({
            player1Id: player1.id,
            player2Id: player2.id,
          });
          unpaired.delete(player1.id);
          unpaired.delete(player2.id);
          bracket.splice(i, 1); // Retirer player2
          bracket.shift(); // Retirer player1
          paired = true;
          break;
        }
      }

      // Si on n'a pas trouvé d'adversaire sans rematch, pairer avec le premier disponible
      if (!paired && bracket.length >= 2) {
        const player2 = bracket[1];
        pairings.push({
          player1Id: player1.id,
          player2Id: player2.id,
        });
        unpaired.delete(player1.id);
        unpaired.delete(player2.id);
        bracket.splice(1, 1); // Retirer player2
        bracket.shift(); // Retirer player1
      } else if (!paired) {
        // Un seul joueur reste dans ce bracket, on le laisse pour un bracket inférieur
        break;
      }
    }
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
