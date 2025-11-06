interface Pairing {
    player1Id: string;
    player2Id: string | null;
}
export declare class SwissPairingService {
    /**
     * Génère les pairages pour une ronde Swiss
     * @param tournamentId ID du tournoi
     * @param roundNumber Numéro de la ronde à générer
     * @returns Liste des pairages
     */
    static generatePairings(tournamentId: string, roundNumber: number): Promise<Pairing[]>;
    /**
     * Algorithme de pairage Swiss
     * Groupe les joueurs par brackets (même nombre de points) et appaire dans chaque bracket
     */
    private static pairPlayers;
    /**
     * Appaire les joueurs dans un bracket (même nombre de points)
     * Utilise un algorithme greedy pour éviter les rematches
     */
    private static pairBracket;
    /**
     * Calcule le nombre de rondes recommandé en fonction du nombre de joueurs
     * Basé sur les standards des tournois Lorcana/Magic
     */
    static calculateNumberOfRounds(playerCount: number): number;
    /**
     * Assigne des numéros de tables aux pairages
     * Tables assignées par ordre de classement (meilleurs joueurs = table 1)
     */
    static assignTableNumbers(pairings: Pairing[]): Map<Pairing, number>;
}
export {};
//# sourceMappingURL=SwissPairingService.d.ts.map