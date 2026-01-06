/**
 * Migration script to populate countryCode for existing teams
 * Extracts country code from location text
 *
 * Usage: npx tsx src/scripts/migrateTeamCountryCodes.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Common country names to ISO 3166-1 alpha-2 codes
const COUNTRY_MAP: Record<string, string> = {
  // French
  'france': 'FR',
  'belgique': 'BE',
  'suisse': 'CH',
  'luxembourg': 'LU',
  'canada': 'CA',
  'allemagne': 'DE',
  'italie': 'IT',
  'espagne': 'ES',
  'portugal': 'PT',
  'pays-bas': 'NL',
  'royaume-uni': 'GB',
  'irlande': 'IE',
  'autriche': 'AT',
  'pologne': 'PL',
  'états-unis': 'US',
  'etats-unis': 'US',
  'japon': 'JP',
  'australie': 'AU',
  'brésil': 'BR',
  'bresil': 'BR',
  'mexique': 'MX',
  'argentine': 'AR',
  'chili': 'CL',
  'maroc': 'MA',
  'tunisie': 'TN',
  'algérie': 'DZ',
  'algerie': 'DZ',
  // English
  'belgium': 'BE',
  'switzerland': 'CH',
  'germany': 'DE',
  'italy': 'IT',
  'spain': 'ES',
  'netherlands': 'NL',
  'united kingdom': 'GB',
  'uk': 'GB',
  'ireland': 'IE',
  'austria': 'AT',
  'poland': 'PL',
  'united states': 'US',
  'usa': 'US',
  'japan': 'JP',
  'australia': 'AU',
  'brazil': 'BR',
  'mexico': 'MX',
  'argentina': 'AR',
  'chile': 'CL',
  'morocco': 'MA',
  'tunisia': 'TN',
  'algeria': 'DZ',
};

// Common cities mapped to their country codes
const CITY_TO_COUNTRY_MAP: Record<string, string> = {
  // France
  'paris': 'FR',
  'lyon': 'FR',
  'marseille': 'FR',
  'toulouse': 'FR',
  'nice': 'FR',
  'nantes': 'FR',
  'strasbourg': 'FR',
  'montpellier': 'FR',
  'bordeaux': 'FR',
  'lille': 'FR',
  'rennes': 'FR',
  'reims': 'FR',
  'le havre': 'FR',
  'saint-étienne': 'FR',
  'saint-etienne': 'FR',
  'toulon': 'FR',
  'grenoble': 'FR',
  'dijon': 'FR',
  'angers': 'FR',
  'nîmes': 'FR',
  'nimes': 'FR',
  'chartres': 'FR',
  'orléans': 'FR',
  'orleans': 'FR',
  'rouen': 'FR',
  'caen': 'FR',
  'nancy': 'FR',
  'metz': 'FR',
  'besançon': 'FR',
  'besancon': 'FR',
  'perpignan': 'FR',
  'clermont-ferrand': 'FR',
  'amiens': 'FR',
  'limoges': 'FR',
  'tours': 'FR',
  'villeurbanne': 'FR',
  'aix-en-provence': 'FR',
  'brest': 'FR',
  'avignon': 'FR',
  'poitiers': 'FR',
  'pau': 'FR',
  'la rochelle': 'FR',
  'dunkerque': 'FR',
  'valence': 'FR',
  'troyes': 'FR',
  'calais': 'FR',
  // Belgium
  'bruxelles': 'BE',
  'brussels': 'BE',
  'anvers': 'BE',
  'antwerp': 'BE',
  'gand': 'BE',
  'ghent': 'BE',
  'charleroi': 'BE',
  'liège': 'BE',
  'liege': 'BE',
  'bruges': 'BE',
  'namur': 'BE',
  'mons': 'BE',
  // Switzerland
  'zurich': 'CH',
  'genève': 'CH',
  'geneve': 'CH',
  'geneva': 'CH',
  'bâle': 'CH',
  'basel': 'CH',
  'berne': 'CH',
  'bern': 'CH',
  'lausanne': 'CH',
  // Germany
  'berlin': 'DE',
  'hamburg': 'DE',
  'munich': 'DE',
  'münchen': 'DE',
  'munchen': 'DE',
  'cologne': 'DE',
  'köln': 'DE',
  'koln': 'DE',
  'frankfurt': 'DE',
  'düsseldorf': 'DE',
  'dusseldorf': 'DE',
  'stuttgart': 'DE',
  'dortmund': 'DE',
  'essen': 'DE',
  'leipzig': 'DE',
  'bremen': 'DE',
  'dresden': 'DE',
  'hanover': 'DE',
  'hannover': 'DE',
  'nuremberg': 'DE',
  'nürnberg': 'DE',
  'nurnberg': 'DE',
  // Italy
  'rome': 'IT',
  'roma': 'IT',
  'milan': 'IT',
  'milano': 'IT',
  'naples': 'IT',
  'napoli': 'IT',
  'turin': 'IT',
  'torino': 'IT',
  'florence': 'IT',
  'firenze': 'IT',
  'venice': 'IT',
  'venezia': 'IT',
  'bologna': 'IT',
  'genoa': 'IT',
  'genova': 'IT',
  // Spain
  'madrid': 'ES',
  'barcelona': 'ES',
  'barcelone': 'ES',
  'valencia': 'ES',
  'seville': 'ES',
  'sevilla': 'ES',
  'bilbao': 'ES',
  'malaga': 'ES',
  // UK
  'london': 'GB',
  'londres': 'GB',
  'manchester': 'GB',
  'birmingham': 'GB',
  'liverpool': 'GB',
  'edinburgh': 'GB',
  'glasgow': 'GB',
  'cardiff': 'GB',
  'belfast': 'GB',
  // Netherlands
  'amsterdam': 'NL',
  'rotterdam': 'NL',
  'la haye': 'NL',
  'the hague': 'NL',
  'utrecht': 'NL',
  'eindhoven': 'NL',
  // USA
  'new york': 'US',
  'los angeles': 'US',
  'chicago': 'US',
  'houston': 'US',
  'phoenix': 'US',
  'philadelphia': 'US',
  'san antonio': 'US',
  'san diego': 'US',
  'dallas': 'US',
  'san jose': 'US',
  'austin': 'US',
  'seattle': 'US',
  'boston': 'US',
  'miami': 'US',
  'denver': 'US',
  'atlanta': 'US',
  'san francisco': 'US',
  'portland': 'US',
  'las vegas': 'US',
  // Canada
  'toronto': 'CA',
  'montreal': 'CA',
  'montréal': 'CA',
  'vancouver': 'CA',
  'calgary': 'CA',
  'ottawa': 'CA',
  'edmonton': 'CA',
  'québec': 'CA',
  'quebec': 'CA',
};

function getCountryCodeFromLocation(location: string): string | null {
  if (!location) return null;

  const locationLower = location.toLowerCase().trim();

  // First, check for country names in the full location string
  for (const [countryName, countryCode] of Object.entries(COUNTRY_MAP)) {
    if (locationLower.includes(countryName)) {
      return countryCode;
    }
  }

  // If no country found, split by "/" or "," and check each part for cities
  const parts = locationLower.split(/[\/,]/).map(p => p.trim()).filter(p => p.length > 0);

  for (const part of parts) {
    // Check if this part matches a city name
    for (const [cityName, countryCode] of Object.entries(CITY_TO_COUNTRY_MAP)) {
      if (part.includes(cityName) || cityName.includes(part)) {
        return countryCode;
      }
    }
  }

  // Also check full location for city names (for single city locations)
  for (const [cityName, countryCode] of Object.entries(CITY_TO_COUNTRY_MAP)) {
    if (locationLower.includes(cityName)) {
      return countryCode;
    }
  }

  return null;
}

async function migrateTeamCountryCodes() {
  console.log('Starting team country code migration...\n');

  // Find all teams with location (re-process all to apply updated mapping)
  const teams = await prisma.team.findMany({
    where: {
      location: { not: null },
    },
    select: {
      id: true,
      name: true,
      location: true,
      countryCode: true,
    },
  });

  console.log(`Found ${teams.length} teams to migrate\n`);

  if (teams.length === 0) {
    console.log('No teams need migration.');
    return;
  }

  let successCount = 0;
  let failCount = 0;
  let skippedCount = 0;

  for (const team of teams) {
    console.log(`Processing: ${team.name} (${team.location})`);

    const countryCode = getCountryCodeFromLocation(team.location || '');

    if (countryCode) {
      if (team.countryCode === countryCode) {
        console.log(`  → Already has correct country code: ${countryCode}\n`);
        skippedCount++;
      } else {
        await prisma.team.update({
          where: { id: team.id },
          data: { countryCode },
        });
        if (team.countryCode) {
          console.log(`  ✓ Updated from ${team.countryCode} to ${countryCode}\n`);
        } else {
          console.log(`  ✓ Set country code: ${countryCode}\n`);
        }
        successCount++;
      }
    } else {
      console.log(`  ✗ Could not determine country code\n`);
      failCount++;
    }
  }

  console.log('Migration complete!');
  console.log(`  Updated: ${successCount}`);
  console.log(`  Skipped (already correct): ${skippedCount}`);
  console.log(`  Failed: ${failCount}`);
}

migrateTeamCountryCodes()
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
