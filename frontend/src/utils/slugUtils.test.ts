import { describe, it, expect } from 'vitest';
import { slugify, getTournamentUrl, extractTournamentId } from './slugUtils';

describe('slugUtils', () => {
  describe('slugify', () => {
    it('should convert simple text to lowercase', () => {
      expect(slugify('Hello World')).toBe('hello-world');
    });

    it('should replace spaces with hyphens', () => {
      expect(slugify('Mon Tournoi')).toBe('mon-tournoi');
    });

    it('should remove special characters', () => {
      expect(slugify('Mon Tournoi!')).toBe('mon-tournoi');
      expect(slugify('Tournoi #1')).toBe('tournoi-1');
      expect(slugify('Test@123')).toBe('test123');
    });

    it('should remove accents and diacritics', () => {
      expect(slugify('Été')).toBe('ete');
      expect(slugify('Café')).toBe('cafe');
      expect(slugify('Château')).toBe('chateau');
      expect(slugify('Noël')).toBe('noel');
      expect(slugify('À la française')).toBe('a-la-francaise');
    });

    it('should handle multiple spaces', () => {
      expect(slugify('Hello   World')).toBe('hello-world');
      expect(slugify('Test    Multiple    Spaces')).toBe('test-multiple-spaces');
    });

    it('should handle multiple hyphens', () => {
      expect(slugify('Hello---World')).toBe('hello-world');
      expect(slugify('Test----Multiple----Hyphens')).toBe('test-multiple-hyphens');
    });

    it('should trim leading and trailing spaces', () => {
      expect(slugify('  Hello World  ')).toBe('hello-world');
      expect(slugify('   Test   ')).toBe('test');
    });

    it('should handle complex tournament names', () => {
      expect(slugify('Tournoi #1 - Été 2024')).toBe('tournoi-1-ete-2024');
      expect(slugify('Grand Prix Montréal 2024')).toBe('grand-prix-montreal-2024');
      expect(slugify('Tournoi Local @ Store')).toBe('tournoi-local-store');
    });

    it('should handle numbers', () => {
      expect(slugify('Tournament 123')).toBe('tournament-123');
      expect(slugify('2024 Championship')).toBe('2024-championship');
    });

    it('should handle empty string', () => {
      expect(slugify('')).toBe('');
    });

    it('should handle string with only special characters', () => {
      expect(slugify('!@#$%^&*()')).toBe('');
      expect(slugify('---')).toBe('-'); // Multiple hyphens become a single hyphen
    });

    it('should handle string with only spaces', () => {
      expect(slugify('     ')).toBe('');
    });

    it('should handle mixed case', () => {
      expect(slugify('HeLLo WoRLd')).toBe('hello-world');
      expect(slugify('UPPERCASE TEST')).toBe('uppercase-test');
    });

    it('should handle hyphens in original text', () => {
      expect(slugify('Pre-Release Event')).toBe('pre-release-event');
      expect(slugify('Test-One-Two')).toBe('test-one-two');
    });

    it('should handle unicode characters', () => {
      expect(slugify('Übung')).toBe('ubung');
      expect(slugify('Prüfung')).toBe('prufung');
      expect(slugify('Español')).toBe('espanol');
    });

    it('should handle long tournament names', () => {
      const longName = 'Super Long Tournament Name With Many Words And Characters 2024 Edition Special Event';
      const expected = 'super-long-tournament-name-with-many-words-and-characters-2024-edition-special-event';
      expect(slugify(longName)).toBe(expected);
    });

    it('should be idempotent (applying twice gives same result)', () => {
      const text = 'Mon Tournoi!';
      const slugged = slugify(text);
      expect(slugify(slugged)).toBe(slugged);
    });
  });

  describe('getTournamentUrl', () => {
    it('should generate URL without suffix', () => {
      const url = getTournamentUrl('abc123', 'Mon Tournoi');
      expect(url).toBe('/tournaments/abc123/mon-tournoi');
    });

    it('should generate URL with suffix', () => {
      const url = getTournamentUrl('abc123', 'Mon Tournoi', 'admin');
      expect(url).toBe('/tournaments/abc123/mon-tournoi/admin');
    });

    it('should handle tournament with special characters', () => {
      const url = getTournamentUrl('xyz789', 'Tournoi #1 - Été 2024');
      expect(url).toBe('/tournaments/xyz789/tournoi-1-ete-2024');
    });

    it('should handle tournament with accents', () => {
      const url = getTournamentUrl('def456', 'Château de Versailles');
      expect(url).toBe('/tournaments/def456/chateau-de-versailles');
    });

    it('should generate URL with edit suffix', () => {
      const url = getTournamentUrl('ghi789', 'Test Tournament', 'edit');
      expect(url).toBe('/tournaments/ghi789/test-tournament/edit');
    });

    it('should handle empty title', () => {
      const url = getTournamentUrl('abc123', '');
      expect(url).toBe('/tournaments/abc123/');
    });

    it('should handle title with only special characters', () => {
      const url = getTournamentUrl('abc123', '!@#$%');
      expect(url).toBe('/tournaments/abc123/');
    });

    it('should handle multiple suffixes in practice', () => {
      const baseUrl = getTournamentUrl('abc123', 'Mon Tournoi');
      const adminUrl = getTournamentUrl('abc123', 'Mon Tournoi', 'admin');
      const editUrl = getTournamentUrl('abc123', 'Mon Tournoi', 'edit');

      expect(baseUrl).toBe('/tournaments/abc123/mon-tournoi');
      expect(adminUrl).toBe('/tournaments/abc123/mon-tournoi/admin');
      expect(editUrl).toBe('/tournaments/abc123/mon-tournoi/edit');
    });

    it('should handle long tournament IDs', () => {
      const longId = 'cmhvpuveq0s1q2qxsvfu3b7su';
      const url = getTournamentUrl(longId, 'Test Tournament');
      expect(url).toBe('/tournaments/cmhvpuveq0s1q2qxsvfu3b7su/test-tournament');
    });
  });

  describe('extractTournamentId', () => {
    it('should return the id when provided', () => {
      expect(extractTournamentId('abc123')).toBe('abc123');
    });

    it('should return undefined when id is undefined', () => {
      expect(extractTournamentId(undefined)).toBeUndefined();
    });

    it('should handle long IDs', () => {
      const longId = 'cmhvpuveq0s1q2qxsvfu3b7su';
      expect(extractTournamentId(longId)).toBe(longId);
    });

    it('should handle numeric-like IDs', () => {
      expect(extractTournamentId('12345')).toBe('12345');
    });

    it('should be a simple pass-through function', () => {
      // This function is intentionally simple - it just returns the ID
      // The slug is ignored in routing, only ID matters
      const testIds = ['abc', '123', 'xyz-789', 'test-id-123'];
      testIds.forEach(id => {
        expect(extractTournamentId(id)).toBe(id);
      });
    });
  });

  describe('integration tests', () => {
    it('should handle complete tournament URL workflow', () => {
      const id = 'abc123';
      const title = 'Mon Tournoi - Été 2024';

      // Generate URL
      const url = getTournamentUrl(id, title);
      expect(url).toBe('/tournaments/abc123/mon-tournoi-ete-2024');

      // Extract ID from URL params (simulated)
      const extractedId = extractTournamentId(id);
      expect(extractedId).toBe(id);
    });

    it('should handle admin URL workflow', () => {
      const id = 'xyz789';
      const title = 'Tournoi Local';

      const adminUrl = getTournamentUrl(id, title, 'admin');
      expect(adminUrl).toBe('/tournaments/xyz789/tournoi-local/admin');

      const extractedId = extractTournamentId(id);
      expect(extractedId).toBe(id);
    });

    it('should ensure slug is SEO-friendly', () => {
      const testCases = [
        { title: 'Tournoi Lorcana Paris', expected: 'tournoi-lorcana-paris' },
        { title: 'Magic: The Gathering Tournament', expected: 'magic-the-gathering-tournament' },
        { title: 'Pokémon TCG Championship', expected: 'pokemon-tcg-championship' },
        { title: 'Yu-Gi-Oh! Duel Night', expected: 'yu-gi-oh-duel-night' },
      ];

      testCases.forEach(({ title, expected }) => {
        const slug = slugify(title);
        expect(slug).toBe(expected);

        const url = getTournamentUrl('test-id', title);
        expect(url).toBe(`/tournaments/test-id/${expected}`);
      });
    });

    it('should handle real-world tournament scenarios', () => {
      const scenarios = [
        {
          id: 'cmhvpuveq0s1q2qxsvfu3b7su',
          title: 'Grand Prix Montréal 2024',
          expectedUrl: '/tournaments/cmhvpuveq0s1q2qxsvfu3b7su/grand-prix-montreal-2024',
        },
        {
          id: 'def456',
          title: 'Tournoi Local @ Game Store',
          expectedUrl: '/tournaments/def456/tournoi-local-game-store',
        },
        {
          id: 'ghi789',
          title: 'Championship Finals #1',
          expectedUrl: '/tournaments/ghi789/championship-finals-1',
        },
      ];

      scenarios.forEach(({ id, title, expectedUrl }) => {
        const url = getTournamentUrl(id, title);
        expect(url).toBe(expectedUrl);
      });
    });
  });
});
