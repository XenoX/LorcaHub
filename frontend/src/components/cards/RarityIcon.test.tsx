import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RarityIcon } from './RarityIcon';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (component: React.ReactElement, language: 'fr' | 'en' | 'de' | 'it' = 'fr') => {
  return render(
    <LanguageProvider defaultLanguage={language}>
      {component}
    </LanguageProvider>
  );
};

describe('RarityIcon', () => {
  it('should render COMMON icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Commune');
    expect(img).toHaveClass('w-6', 'h-6'); // default md size
  });

  it('should render UNCOMMON icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="UNCOMMON" />);

    const img = screen.getByRole('img', { name: 'Peu commune' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Peu commune');
  });

  it('should render RARE icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="RARE" />);

    const img = screen.getByRole('img', { name: 'Rare' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Rare');
  });

  it('should render SUPER_RARE icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="SUPER_RARE" />);

    const img = screen.getByRole('img', { name: 'Super rare' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Super rare');
  });

  it('should render LEGENDARY icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="LEGENDARY" />);

    const img = screen.getByRole('img', { name: 'Légendaire' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Légendaire');
  });

  it('should render ENCHANTED icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="ENCHANTED" />);

    const img = screen.getByRole('img', { name: 'Enchantée' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Enchantée');
  });

  it('should render ICONIC icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="ICONIC" />);

    const img = screen.getByRole('img', { name: 'Iconique' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Iconique');
  });

  it('should render SPECIAL icon with correct attributes', () => {
    renderWithLanguage(<RarityIcon rarity="SPECIAL" />);

    const img = screen.getByRole('img', { name: 'Spéciale' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('title', 'Spéciale');
  });

  it('should render with small size', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" size="sm" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toHaveClass('w-5', 'h-5');
  });

  it('should render with medium size by default', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toHaveClass('w-6', 'h-6');
  });

  it('should render with large size', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" size="lg" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toHaveClass('w-8', 'h-8');
  });

  it('should apply custom className', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" className="custom-class" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toHaveClass('custom-class');
  });

  it('should return null for invalid rarity', () => {
    const { container } = renderWithLanguage(<RarityIcon rarity="INVALID_RARITY" />);

    expect(container.firstChild).toBeNull();
  });

  it('should have correct src attribute', () => {
    renderWithLanguage(<RarityIcon rarity="COMMON" />);

    const img = screen.getByRole('img', { name: 'Commune' });
    expect(img).toHaveAttribute('src');
    expect(img.getAttribute('src')).toBeTruthy();
  });

  it('should apply both size and custom className', () => {
    renderWithLanguage(<RarityIcon rarity="LEGENDARY" size="lg" className="my-custom-class" />);

    const img = screen.getByRole('img', { name: 'Légendaire' });
    expect(img).toHaveClass('w-8', 'h-8', 'my-custom-class');
  });

  it('should preserve default className when empty string provided', () => {
    renderWithLanguage(<RarityIcon rarity="RARE" className="" />);

    const img = screen.getByRole('img', { name: 'Rare' });
    expect(img).toHaveClass('w-6', 'h-6');
  });
});
