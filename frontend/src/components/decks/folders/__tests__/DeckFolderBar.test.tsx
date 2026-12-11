import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeckFolderBar, NO_FOLDER } from '../DeckFolderBar';
import type { DeckFolderScope } from '../../../../types/deck.types';

vi.mock('../../../../i18n/LanguageContext', async () => {
  const { translations } = await vi.importActual<typeof import('../../../../i18n/translations')>('../../../../i18n/translations');
  return {
    useLanguage: () => ({ t: translations.fr, language: 'fr', setLanguage: vi.fn() }),
    useTranslation: () => translations.fr,
  };
});

vi.mock('../../../../contexts/ToastContext', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const { mockFolderService } = vi.hoisted(() => ({
  mockFolderService: {
    list: vi.fn(),
    create: vi.fn(),
    rename: vi.fn(),
    remove: vi.fn(),
    setDeckFolders: vi.fn(),
  },
}));

vi.mock('../../../../services/deckFolderService', async () => {
  const actual = await vi.importActual<typeof import('../../../../services/deckFolderService')>(
    '../../../../services/deckFolderService'
  );
  return { ...actual, deckFolderService: mockFolderService };
});

const folders = [
  { id: 'f1', name: 'Aggro', order: 0, deckCount: 3 },
  { id: 'f2', name: 'Tournoi', order: 1, deckCount: 0 },
];

function renderBar(props: Partial<React.ComponentProps<typeof DeckFolderBar>> = {}) {
  const onSelect = vi.fn();
  const scope: DeckFolderScope = { type: 'user' };
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DeckFolderBar scope={scope} selectedFolderId={undefined} onSelect={onSelect} canManage {...props} />
    </QueryClientProvider>
  );
  return { onSelect };
}

describe('DeckFolderBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFolderService.list.mockResolvedValue(folders);
  });

  it('lists folders with their deck count and filters on click', async () => {
    const { onSelect } = renderBar({ showNoFolder: true });

    const aggro = await screen.findByRole('button', { name: /Aggro/ });
    expect(aggro).toHaveTextContent('3');

    fireEvent.click(aggro);
    expect(onSelect).toHaveBeenCalledWith('f1');

    fireEvent.click(screen.getByRole('button', { name: 'Sans dossier' }));
    expect(onSelect).toHaveBeenCalledWith(NO_FOLDER);

    fireEvent.click(screen.getByRole('button', { name: 'Tous' }));
    expect(onSelect).toHaveBeenCalledWith(undefined);
  });

  it('creates a folder and selects it', async () => {
    mockFolderService.create.mockResolvedValue({ id: 'f3', name: 'Control', order: 2, deckCount: 0 });
    const { onSelect } = renderBar();

    fireEvent.click(await screen.findByRole('button', { name: /Nouveau dossier/ }));
    fireEvent.change(screen.getByLabelText('Nom du dossier'), { target: { value: '  Control ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Créer' }));

    await waitFor(() => expect(mockFolderService.create).toHaveBeenCalledWith({ type: 'user' }, 'Control'));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith('f3'));
  });

  it('offers rename and delete on the selected folder only', async () => {
    renderBar({ selectedFolderId: 'f1' });
    await screen.findByRole('button', { name: /Aggro/ });

    expect(screen.getAllByRole('button', { name: 'Renommer le dossier' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer le dossier' }));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => expect(mockFolderService.remove).toHaveBeenCalledWith({ type: 'user' }, 'f1'));
  });

  it('hides management controls from members without rights', async () => {
    renderBar({ canManage: false, selectedFolderId: 'f1', scope: { type: 'team', teamId: 't1' } });
    await screen.findByRole('button', { name: /Aggro/ });

    expect(screen.queryByRole('button', { name: /Nouveau dossier/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Renommer le dossier' })).toBeNull();
  });

  it('renders nothing for members without rights when the team has no folder', async () => {
    mockFolderService.list.mockResolvedValue([]);
    renderBar({ canManage: false, scope: { type: 'team', teamId: 't1' } });

    await waitFor(() => expect(mockFolderService.list).toHaveBeenCalled());
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
