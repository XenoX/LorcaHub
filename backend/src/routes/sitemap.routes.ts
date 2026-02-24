import { Router, Request, Response } from 'express';
import { prisma } from '../config/database';

const router = Router();

const BASE_URL = 'https://lorcahub.com';

/**
 * Slugify a string (convert to URL-friendly format)
 */
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Static pages configuration
 */
const STATIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/cards', changefreq: 'daily', priority: '0.9' },
  { path: '/popular-cards', changefreq: 'daily', priority: '0.8' },
  { path: '/decks', changefreq: 'daily', priority: '0.9' },
  { path: '/decks/compare', changefreq: 'monthly', priority: '0.7' },
  { path: '/creators', changefreq: 'daily', priority: '0.8' },
  { path: '/teams', changefreq: 'daily', priority: '0.8' },
  { path: '/tournaments', changefreq: 'daily', priority: '0.9' },
  { path: '/tournaments/guide', changefreq: 'monthly', priority: '0.7' },
  // Tools
  { path: '/tools/proxy', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/simulator', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/tracker', changefreq: 'monthly', priority: '0.7' },
  { path: '/tools/lore-counter', changefreq: 'monthly', priority: '0.7' },
  { path: '/brand-kit', changefreq: 'monthly', priority: '0.5' },
  // Legal
  { path: '/legal-notice', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms-of-service', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
];

/**
 * Generate XML for a single URL entry
 */
function generateUrlEntry(
  loc: string,
  lastmod: string,
  changefreq: string,
  priority: string
): string {
  return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

/**
 * GET /sitemap.xml - Generate dynamic sitemap
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const urls: string[] = [];

    // Add static pages
    for (const page of STATIC_PAGES) {
      urls.push(generateUrlEntry(
        `${BASE_URL}${page.path}`,
        today,
        page.changefreq,
        page.priority
      ));
    }

    // Fetch all teams
    const teams = await prisma.team.findMany({
      select: {
        id: true,
        name: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add team pages
    for (const team of teams) {
      const slug = slugify(team.name);
      const lastmod = team.updatedAt.toISOString().split('T')[0];
      urls.push(generateUrlEntry(
        `${BASE_URL}/teams/${team.id}/${slug}`,
        lastmod,
        'weekly',
        '0.7'
      ));
    }

    // Fetch active creator profiles
    const creators = await prisma.creatorProfile.findMany({
      where: { isActive: true },
      select: {
        id: true,
        creatorName: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add creator profile pages
    for (const creator of creators) {
      const slug = slugify(creator.creatorName);
      const lastmod = creator.updatedAt.toISOString().split('T')[0];
      urls.push(generateUrlEntry(
        `${BASE_URL}/creators/${creator.id}/${slug}`,
        lastmod,
        'weekly',
        '0.7'
      ));
    }

    // Fetch public tournaments (not draft, not cancelled)
    const tournaments = await prisma.tournament.findMany({
      where: {
        status: {
          notIn: ['DRAFT', 'CANCELLED'],
        },
      },
      select: {
        id: true,
        name: true,
        updatedAt: true,
        status: true,
      },
      orderBy: { startDate: 'desc' },
    });

    // Add tournament pages
    for (const tournament of tournaments) {
      const slug = slugify(tournament.name);
      const lastmod = tournament.updatedAt.toISOString().split('T')[0];
      // Completed tournaments change less frequently
      const changefreq = tournament.status === 'COMPLETED' ? 'monthly' : 'daily';
      urls.push(generateUrlEntry(
        `${BASE_URL}/tournaments/${tournament.id}/${slug}`,
        lastmod,
        changefreq,
        '0.7'
      ));
    }

    // Fetch public decks
    const publicDecks = await prisma.deck.findMany({
      where: {
        isPublic: true,
      },
      select: {
        id: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 1000, // Limit to avoid too large sitemap
    });

    // Add public deck pages
    for (const deck of publicDecks) {
      const lastmod = deck.updatedAt.toISOString().split('T')[0];
      urls.push(generateUrlEntry(
        `${BASE_URL}/decks/${deck.id}`,
        lastmod,
        'weekly',
        '0.6'
      ));
    }

    // Generate final XML
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.header('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
    res.send(xml);
  } catch (error) {
    console.error('[Sitemap] Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

export default router;
