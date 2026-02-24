import { api } from './api';

export interface PublicUserProfile {
  id: string;
  displayName: string;
  avatar: string | null;
  isPublicCollection: boolean;
  isPublicWishlist: boolean;
  isPublicForTrade: boolean;
  createdAt: string;
  authProvider: 'discord' | 'email';
  creatorProfile: {
    id: string;
    creatorName: string;
  } | null;
}

export interface UserSearchResult {
  id: string;
  displayName: string;
  username: string | null;
  discordUsername: string | null;
  avatar: string | null;
}

export interface PersonalDataExport {
  account: {
    id: string;
    username: string | null;
    discordId: string | null;
    discordUsername: string | null;
    email: string | null;
    avatar: string | null;
    preferredLanguage: string;
    isPublicCollection: boolean;
    createdAt: string;
    updatedAt: string;
  };
  decks: Array<{
    id: string;
    name: string;
    description: string | null;
    colors: string[];
    format: string;
    isPublic: boolean;
    createdAt: string;
    updatedAt: string;
    cards: Array<{
      cardId: string;
      cardName: string;
      quantity: number;
    }>;
  }>;
  collection: Array<{
    cardId: string;
    cardName: string;
    quantity: number;
    foilQuantity: number;
    addedAt: string;
    updatedAt: string;
  }>;
  wishlist: Array<{
    cardId: string;
    cardName: string;
    quantity: number;
    foilQuantity: number;
    addedAt: string;
    updatedAt: string;
  }>;
  tradelist: Array<{
    cardId: string;
    cardName: string;
    quantity: number;
    foilQuantity: number;
    addedAt: string;
    updatedAt: string;
  }>;
  likedDecks: Array<{
    deckId: string;
    deckName: string;
    likedAt: string;
  }>;
  teams: Array<{
    id: string;
    name: string;
    tag: string;
    tagNumber: number;
    description: string | null;
    location: string | null;
    isRecruiting: boolean;
    isCreator: boolean;
    joinedAt: string;
    teamCreatedAt: string;
  }>;
  tournaments: {
    asCreator: Array<{
      id: string;
      name: string;
      description: string | null;
      format: string;
      status: string;
      startDate: string | null;
      endDate: string | null;
      role: string;
      createdAt: string;
    }>;
    asTO: Array<{
      id: string;
      name: string;
      description: string | null;
      format: string;
      status: string;
      startDate: string | null;
      endDate: string | null;
      role: string;
      createdAt: string;
    }>;
    asHeadJudge: Array<{
      id: string;
      name: string;
      description: string | null;
      format: string;
      status: string;
      startDate: string | null;
      endDate: string | null;
      role: string;
      createdAt: string;
    }>;
    asParticipant: Array<{
      id: string;
      name: string;
      description: string | null;
      format: string;
      status: string;
      startDate: string | null;
      endDate: string | null;
      role: string;
      participantStatus: string;
      createdAt: string;
    }>;
  };
  exportedAt: string;
  exportVersion: string;
}

class UserService {
  async searchUsers(query: string): Promise<UserSearchResult[]> {
    if (!query || query.length < 2) {
      return [];
    }
    const response = await api.get<UserSearchResult[]>('/users/search', {
      params: { query },
    });
    return response.data;
  }

  async getPublicProfile(userId: string): Promise<PublicUserProfile> {
    const response = await api.get<PublicUserProfile>(`/users/${userId}/public-profile`);
    return response.data;
  }

  async getUserById(userId: string): Promise<UserSearchResult> {
    const response = await api.get<UserSearchResult>(`/users/${userId}`);
    return response.data;
  }

  async getPersonalData(): Promise<PersonalDataExport> {
    const response = await api.get<PersonalDataExport>('/users/me/personal-data');
    return response.data;
  }

  // Download personal data as JSON
  async downloadPersonalDataJSON(): Promise<void> {
    const data = await this.getPersonalData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lorcahub-personal-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  // Download personal data as CSV
  async downloadPersonalDataCSV(): Promise<void> {
    const data = await this.getPersonalData();

    // Create CSV content
    let csv = '';

    // Account section
    csv += '=== ACCOUNT INFORMATION ===\n';
    csv += 'Field,Value\n';
    csv += `User ID,${data.account.id}\n`;
    csv += `Username,${data.account.username || 'N/A'}\n`;
    csv += `Discord Username,${data.account.discordUsername || 'N/A'}\n`;
    csv += `Email,${data.account.email || 'N/A'}\n`;
    csv += `Preferred Language,${data.account.preferredLanguage}\n`;
    csv += `Public Collection,${data.account.isPublicCollection ? 'Yes' : 'No'}\n`;
    csv += `Member Since,${new Date(data.account.createdAt).toLocaleDateString()}\n`;
    csv += '\n';

    // Decks section
    csv += '=== DECKS ===\n';
    csv += 'Deck Name,Colors,Format,Public,Cards Count,Created At\n';
    data.decks.forEach((deck) => {
      csv += `"${deck.name}","${deck.colors.join(', ')}",${deck.format},${deck.isPublic ? 'Yes' : 'No'},${deck.cards.length},${new Date(deck.createdAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Collection section
    csv += '=== COLLECTION ===\n';
    csv += 'Card ID,Card Name,Normal Quantity,Foil Quantity,Added At\n';
    data.collection.forEach((item) => {
      csv += `${item.cardId},"${item.cardName}",${item.quantity},${item.foilQuantity},${new Date(item.addedAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Wishlist section
    csv += '=== WISHLIST ===\n';
    csv += 'Card ID,Card Name,Normal Quantity,Foil Quantity,Added At\n';
    data.wishlist.forEach((item) => {
      csv += `${item.cardId},"${item.cardName}",${item.quantity},${item.foilQuantity},${new Date(item.addedAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Tradelist section
    csv += '=== TRADELIST ===\n';
    csv += 'Card ID,Card Name,Normal Quantity,Foil Quantity,Added At\n';
    data.tradelist.forEach((item) => {
      csv += `${item.cardId},"${item.cardName}",${item.quantity},${item.foilQuantity},${new Date(item.addedAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Liked decks section
    csv += '=== LIKED DECKS ===\n';
    csv += 'Deck ID,Deck Name,Liked At\n';
    data.likedDecks.forEach((like) => {
      csv += `${like.deckId},"${like.deckName}",${new Date(like.likedAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Teams section
    csv += '=== TEAMS ===\n';
    csv += 'Team ID,Tag,Name,Description,Location,Recruiting,Role,Joined At,Team Created At\n';
    data.teams.forEach((team) => {
      const teamTag = team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
      const role = team.isCreator ? 'Creator' : 'Member';
      const description = team.description ? `"${team.description.replace(/"/g, '""')}"` : 'N/A';
      const location = team.location || 'N/A';
      csv += `${team.id},${teamTag},"${team.name}",${description},${location},${team.isRecruiting ? 'Yes' : 'No'},${role},${new Date(team.joinedAt).toLocaleDateString()},${new Date(team.teamCreatedAt).toLocaleDateString()}\n`;
    });
    csv += '\n';

    // Tournaments section
    csv += '=== TOURNAMENTS ===\n';
    csv += 'Tournament ID,Name,Description,Format,Status,Role,Participant Status,Start Date,End Date,Created At\n';

    // As Creator
    data.tournaments.asCreator.forEach((tournament) => {
      const description = tournament.description ? `"${tournament.description.replace(/"/g, '""')}"` : 'N/A';
      const startDate = tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : 'N/A';
      const endDate = tournament.endDate ? new Date(tournament.endDate).toLocaleDateString() : 'N/A';
      csv += `${tournament.id},"${tournament.name}",${description},${tournament.format},${tournament.status},${tournament.role},N/A,${startDate},${endDate},${new Date(tournament.createdAt).toLocaleDateString()}\n`;
    });

    // As Tournament Organizer
    data.tournaments.asTO.forEach((tournament) => {
      const description = tournament.description ? `"${tournament.description.replace(/"/g, '""')}"` : 'N/A';
      const startDate = tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : 'N/A';
      const endDate = tournament.endDate ? new Date(tournament.endDate).toLocaleDateString() : 'N/A';
      csv += `${tournament.id},"${tournament.name}",${description},${tournament.format},${tournament.status},${tournament.role},N/A,${startDate},${endDate},${new Date(tournament.createdAt).toLocaleDateString()}\n`;
    });

    // As Head Judge
    data.tournaments.asHeadJudge.forEach((tournament) => {
      const description = tournament.description ? `"${tournament.description.replace(/"/g, '""')}"` : 'N/A';
      const startDate = tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : 'N/A';
      const endDate = tournament.endDate ? new Date(tournament.endDate).toLocaleDateString() : 'N/A';
      csv += `${tournament.id},"${tournament.name}",${description},${tournament.format},${tournament.status},${tournament.role},N/A,${startDate},${endDate},${new Date(tournament.createdAt).toLocaleDateString()}\n`;
    });

    // As Participant
    data.tournaments.asParticipant.forEach((tournament) => {
      const description = tournament.description ? `"${tournament.description.replace(/"/g, '""')}"` : 'N/A';
      const startDate = tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : 'N/A';
      const endDate = tournament.endDate ? new Date(tournament.endDate).toLocaleDateString() : 'N/A';
      csv += `${tournament.id},"${tournament.name}",${description},${tournament.format},${tournament.status},${tournament.role},${tournament.participantStatus},${startDate},${endDate},${new Date(tournament.createdAt).toLocaleDateString()}\n`;
    });

    // Create and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lorcahub-personal-data-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}

export const userService = new UserService();
