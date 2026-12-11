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

  it('creates a folder without leaving the current selection', async () => {
    mockFolderService.create.mockResolvedValue({ id: 'f3', name: 'Control', order: 2, deckCount: 0 });
    const { onSelect } = renderBar();

    fireEvent.click(await screen.findByRole('button', { name: /Nouveau dossier/ }));
    fireEvent.change(screen.getByLabelText('Nom du dossier'), { target: { value: '  Control ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Créer' }));

    await waitFor(() => expect(mockFolderService.create).toHaveBeenCalledWith({ type: 'user' }, 'Control'));
    await waitFor(() => expect(screen.queryByLabelText('Nom du dossier')).toBeNull());
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('selects a folder on first click, without opening the edit popup', async () => {
    const { onSelect } = renderBar();
    fireEvent.click(await screen.findByRole('button', { name: /Aggro/ }));

    expect(onSelect).toHaveBeenCalledWith('f1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the edit popup when the selected folder is clicked again, and renames it', async () => {
    mockFolderService.rename.mockResolvedValue({ id: 'f1', name: 'Aggro v2', order: 0, deckCount: 3 });
    const { onSelect } = renderBar({ selectedFolderId: 'f1' });

    fireEvent.click(await screen.findByRole('button', { name: /Aggro/ }));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Modifier le dossier' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nom du dossier'), { target: { value: 'Aggro v2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));

    await waitFor(() => expect(mockFolderService.rename).toHaveBeenCalledWith({ type: 'user' }, 'f1', 'Aggro v2'));
  });

  it('deletes from the discreet link of the edit popup, after confirmation', async () => {
    renderBar({ selectedFolderId: 'f1' });

    fireEvent.click(await screen.findByRole('button', { name: /Aggro/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer le dossier' }));
    expect(screen.queryByRole('dialog', { name: 'Modifier le dossier' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(mockFolderService.remove).toHaveBeenCalledWith({ type: 'user' }, 'f1'));
  });

  it('hides management controls from members without rights', async () => {
    renderBar({ canManage: false, selectedFolderId: 'f1', scope: { type: 'team', teamId: 't1' } });
    await screen.findByRole('button', { name: /Aggro/ });

    expect(screen.queryByRole('button', { name: /Nouveau dossier/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Aggro/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing for members without rights when the team has no folder', async () => {
    mockFolderService.list.mockResolvedValue([]);
    renderBar({ canManage: false, scope: { type: 'team', teamId: 't1' } });

    await waitFor(() => expect(mockFolderService.list).toHaveBeenCalled());
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
