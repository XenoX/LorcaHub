/**
 * Slugify a string (convert to URL-friendly format)
 * Examples:
 * "Mon Tournoi!" -> "mon-tournoi"
 * "Tournoi #1 - Été 2024" -> "tournoi-1-ete-2024"
 */
export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD') // Normalize to NFD Unicode form
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[^a-z0-9\s-]/g, '') // Remove non-alphanumeric chars (except spaces and hyphens)
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
}

/**
 * Generate tournament URL with slug
 * @param id - Tournament ID
 * @param title - Tournament title
 * @param suffix - Optional suffix (e.g., 'edit', 'admin')
 */
export function getTournamentUrl(id: string, title: string, suffix?: string): string {
  const slug = slugify(title);
  const base = `/tournaments/${id}/${slug}`;
  return suffix ? `${base}/${suffix}` : base;
}

/**
 * Extract tournament ID from URL params
 * The URL format is /tournaments/:id/:slug or /tournaments/:id/:slug/:suffix
 * We only care about the ID, not the slug
 */
export function extractTournamentId(id: string | undefined): string | undefined {
  return id;
}
