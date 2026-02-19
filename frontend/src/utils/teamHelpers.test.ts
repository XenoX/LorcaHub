import { describe, it, expect } from 'vitest';
import type { Team } from '../types/team.types';

describe('Team Tag Formatting', () => {
  const getTeamTag = (team: Team) => {
    if (team.tagNumber === 1) {
      return `[${team.tag}]`;
    }
    return `[${team.tag}#${team.tagNumber}]`;
  };

  it('should format tag without number for tagNumber 1', () => {
    const team = {
      id: 'team-1',
      tag: 'TEST',
      tagNumber: 1,
      name: 'Test Team',
      isRecruiting: true,
      isPrivate: false,
      creatorId: 'user-1',
      creator: { id: 'user-1', username: 'creator', discordUsername: null, avatar: null },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = getTeamTag(team);
    expect(result).toBe('[TEST]');
  });

  it('should format tag with number for tagNumber > 1', () => {
    const team = {
      id: 'team-2',
      tag: 'TEST',
      tagNumber: 2,
      name: 'Test Team 2',
      isRecruiting: true,
      isPrivate: false,
      creatorId: 'user-2',
      creator: { id: 'user-2', username: 'creator', discordUsername: null, avatar: null },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = getTeamTag(team);
    expect(result).toBe('[TEST#2]');
  });

  it('should handle large tag numbers', () => {
    const team = {
      id: 'team-999',
      tag: 'TEAM',
      tagNumber: 999,
      name: 'Team 999',
      isRecruiting: true,
      isPrivate: false,
      creatorId: 'user-999',
      creator: { id: 'user-999', username: 'creator', discordUsername: null, avatar: null },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = getTeamTag(team);
    expect(result).toBe('[TEAM#999]');
  });
});

describe('Tag Validation', () => {
  const isValidTag = (tag: string): boolean => {
    return tag.length > 0 && tag.length <= 4 && /^[A-Z]+$/.test(tag);
  };

  it('should accept valid uppercase tags', () => {
    expect(isValidTag('TEST')).toBe(true);
    expect(isValidTag('TEAM')).toBe(true);
    expect(isValidTag('ABC')).toBe(true);
    expect(isValidTag('X')).toBe(true);
  });

  it('should reject tags longer than 4 characters', () => {
    expect(isValidTag('TOOLONG')).toBe(false);
    expect(isValidTag('TESTS')).toBe(false);
  });

  it('should reject empty tags', () => {
    expect(isValidTag('')).toBe(false);
  });

  it('should reject lowercase tags', () => {
    expect(isValidTag('test')).toBe(false);
    expect(isValidTag('Test')).toBe(false);
  });

  it('should reject tags with numbers', () => {
    expect(isValidTag('TEST1')).toBe(false);
    expect(isValidTag('T3ST')).toBe(false);
  });

  it('should reject tags with special characters', () => {
    expect(isValidTag('TE$T')).toBe(false);
    expect(isValidTag('TE-T')).toBe(false);
    expect(isValidTag('TE_T')).toBe(false);
  });
});

describe('Team Member Count', () => {
  const formatMemberCount = (count: number, singular: string, plural: string): string => {
    return count === 1 ? `${count} ${singular}` : `${count} ${plural}`;
  };

  it('should use singular for 1 member', () => {
    expect(formatMemberCount(1, 'member', 'members')).toBe('1 member');
  });

  it('should use plural for 0 members', () => {
    expect(formatMemberCount(0, 'member', 'members')).toBe('0 members');
  });

  it('should use plural for multiple members', () => {
    expect(formatMemberCount(5, 'member', 'members')).toBe('5 members');
    expect(formatMemberCount(100, 'member', 'members')).toBe('100 members');
  });
});

describe('Short Description Truncation', () => {
  const truncateDescription = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength);
  };

  it('should not truncate text shorter than max length', () => {
    const text = 'Short description';
    expect(truncateDescription(text, 100)).toBe(text);
  });

  it('should truncate text longer than max length', () => {
    const text = 'a'.repeat(150);
    const result = truncateDescription(text, 100);
    expect(result.length).toBe(100);
  });

  it('should handle empty string', () => {
    expect(truncateDescription('', 100)).toBe('');
  });

  it('should handle exact max length', () => {
    const text = 'a'.repeat(100);
    const result = truncateDescription(text, 100);
    expect(result.length).toBe(100);
    expect(result).toBe(text);
  });
});

describe('Team Status', () => {
  const getTeamStatus = (isRecruiting: boolean): string => {
    return isRecruiting ? 'Recruiting' : 'Not Recruiting';
  };

  it('should return Recruiting when team is recruiting', () => {
    expect(getTeamStatus(true)).toBe('Recruiting');
  });

  it('should return Not Recruiting when team is not recruiting', () => {
    expect(getTeamStatus(false)).toBe('Not Recruiting');
  });
});

describe('Team Tag Normalization', () => {
  const normalizeTag = (tag: string): string => {
    return tag.toUpperCase().substring(0, 4);
  };

  it('should convert to uppercase', () => {
    expect(normalizeTag('test')).toBe('TEST');
    expect(normalizeTag('team')).toBe('TEAM');
  });

  it('should limit to 4 characters', () => {
    expect(normalizeTag('TESTING')).toBe('TEST');
    expect(normalizeTag('TOOLONG')).toBe('TOOL');
  });

  it('should handle mixed case', () => {
    expect(normalizeTag('TeSt')).toBe('TEST');
  });

  it('should handle short tags', () => {
    expect(normalizeTag('AB')).toBe('AB');
    expect(normalizeTag('X')).toBe('X');
  });
});
