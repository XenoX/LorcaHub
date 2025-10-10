import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ColorIcon, ColorIcons } from './ColorIcon';
import { LanguageProvider } from '@/i18n/LanguageContext';

const renderWithLanguage = (component: React.ReactElement, language: 'fr' | 'en' | 'de' | 'it' = 'fr') => {
  return render(
    <LanguageProvider defaultLanguage={language}>
      {component}
    </LanguageProvider>
  );
};

describe('ColorIcon', () => {
  describe('ColorIcon component', () => {
    it('should render Amber icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Amber" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Ambre');
      expect(img).toHaveClass('w-8', 'h-8'); // default md size
    });

    it('should render Amethyst icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Amethyst" />);

      const img = screen.getByRole('img', { name: 'Améthyste' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Améthyste');
    });

    it('should render Emerald icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Emerald" />);

      const img = screen.getByRole('img', { name: 'Émeraude' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Émeraude');
    });

    it('should render Ruby icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Ruby" />);

      const img = screen.getByRole('img', { name: 'Rubis' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Rubis');
    });

    it('should render Sapphire icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Sapphire" />);

      const img = screen.getByRole('img', { name: 'Saphir' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Saphir');
    });

    it('should render Steel icon with correct attributes', () => {
      renderWithLanguage(<ColorIcon color="Steel" />);

      const img = screen.getByRole('img', { name: 'Acier' });
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('title', 'Acier');
    });

    it('should render with small size', () => {
      renderWithLanguage(<ColorIcon color="Amber" size="sm" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toHaveClass('w-6', 'h-6');
    });

    it('should render with medium size by default', () => {
      renderWithLanguage(<ColorIcon color="Amber" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toHaveClass('w-8', 'h-8');
    });

    it('should render with large size', () => {
      renderWithLanguage(<ColorIcon color="Amber" size="lg" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toHaveClass('w-10', 'h-10');
    });

    it('should apply custom className', () => {
      renderWithLanguage(<ColorIcon color="Amber" className="custom-class" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toHaveClass('custom-class');
    });

    it('should return null for invalid color', () => {
      const { container } = renderWithLanguage(<ColorIcon color="InvalidColor" />);

      expect(container.firstChild).toBeNull();
    });

    it('should have correct src attribute', () => {
      renderWithLanguage(<ColorIcon color="Amber" />);

      const img = screen.getByRole('img', { name: 'Ambre' });
      expect(img).toHaveAttribute('src');
      expect(img.getAttribute('src')).toBeTruthy();
    });
  });

  describe('ColorIcons component', () => {
    it('should render multiple color icons', () => {
      renderWithLanguage(<ColorIcons colors={['Amber', 'Ruby', 'Sapphire']} />);

      expect(screen.getByRole('img', { name: 'Ambre' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Rubis' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Saphir' })).toBeInTheDocument();
    });

    it('should render with custom size', () => {
      renderWithLanguage(<ColorIcons colors={['Amber', 'Ruby']} size="lg" />);

      const amberImg = screen.getByRole('img', { name: 'Ambre' });
      const rubyImg = screen.getByRole('img', { name: 'Rubis' });

      expect(amberImg).toHaveClass('w-10', 'h-10');
      expect(rubyImg).toHaveClass('w-10', 'h-10');
    });

    it('should apply custom className to container', () => {
      const { container } = renderWithLanguage(
        <ColorIcons colors={['Amber', 'Ruby']} className="custom-container" />
      );

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('custom-container', 'flex', 'gap-1');
    });

    it('should render empty list when no colors provided', () => {
      const { container } = renderWithLanguage(<ColorIcons colors={[]} />);

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toBeInTheDocument();
      expect(wrapper.children).toHaveLength(0);
    });

    it('should handle single color', () => {
      renderWithLanguage(<ColorIcons colors={['Amber']} />);

      expect(screen.getByRole('img', { name: 'Ambre' })).toBeInTheDocument();
    });

    it('should render all six colors', () => {
      renderWithLanguage(
        <ColorIcons
          colors={['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel']}
        />
      );

      expect(screen.getByRole('img', { name: 'Ambre' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Améthyste' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Émeraude' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Rubis' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Saphir' })).toBeInTheDocument();
      expect(screen.getByRole('img', { name: 'Acier' })).toBeInTheDocument();
    });
  });
});
