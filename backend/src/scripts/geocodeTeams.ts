import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

interface PlacesAutocompleteResponse {
  suggestions?: Array<{
    placePrediction: {
      placeId: string;
      text: { text: string };
    };
  }>;
}

interface PlaceDetailsResponse {
  location?: {
    latitude: number;
    longitude: number;
  };
}

// Extract country name from location string
function extractCountry(location: string): string | null {
  // Common patterns: "City, France" or "Toute la France" or just "France"
  const countryPatterns = [
    /,\s*(France|Belgique|Suisse|Canada|Luxembourg)$/i,
    /\b(France|Belgique|Suisse|Canada|Luxembourg)$/i,
  ];

  for (const pattern of countryPatterns) {
    const match = location.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

async function searchPlace(query: string): Promise<string | null> {
  const autocompleteResponse = await fetch(
    'https://places.googleapis.com/v1/places:autocomplete',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY!,
      },
      body: JSON.stringify({
        input: query,
        includedPrimaryTypes: ['locality', 'administrative_area_level_1', 'administrative_area_level_2', 'country'],
        languageCode: 'fr',
      }),
    }
  );

  const autocompleteData = (await autocompleteResponse.json()) as PlacesAutocompleteResponse;

  if (!autocompleteResponse.ok) {
    console.warn(`API error for "${query}":`, JSON.stringify(autocompleteData, null, 2));
    return null;
  }

  return autocompleteData.suggestions?.[0]?.placePrediction?.placeId || null;
}

async function getPlaceCoordinates(placeId: string): Promise<{ lat: number; lng: number } | null> {
  const detailsResponse = await fetch(
    `https://places.googleapis.com/v1/places/${placeId}?fields=location&languageCode=fr`,
    {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY!,
      },
    }
  );

  const detailsData = (await detailsResponse.json()) as PlaceDetailsResponse;

  if (detailsData.location) {
    return {
      lat: detailsData.location.latitude,
      lng: detailsData.location.longitude,
    };
  }

  return null;
}

async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  if (!GOOGLE_MAPS_API_KEY) {
    console.error('GOOGLE_MAPS_API_KEY is not set');
    return null;
  }

  try {
    // Step 1: Try the full address
    let placeId = await searchPlace(address);

    // Step 2: If not found, try to extract and search for the country
    if (!placeId) {
      const country = extractCountry(address);
      if (country) {
        console.log(`  → Fallback to country: ${country}`);
        placeId = await searchPlace(country);
      }
    }

    if (!placeId) {
      console.warn(`No place found for "${address}"`);
      return null;
    }

    // Step 3: Get coordinates
    const coords = await getPlaceCoordinates(placeId);

    if (!coords) {
      console.warn(`No coordinates found for "${address}"`);
      return null;
    }

    return coords;
  } catch (error) {
    console.error(`Error geocoding "${address}":`, error);
    return null;
  }
}

async function geocodeTeams() {
  console.log('Starting team geocoding...\n');

  if (!GOOGLE_MAPS_API_KEY) {
    console.error('Error: GOOGLE_MAPS_API_KEY environment variable is not set');
    console.error('Usage: GOOGLE_MAPS_API_KEY=your_key npx tsx src/scripts/geocodeTeams.ts');
    process.exit(1);
  }

  // Find teams with location but no coordinates
  const teams = await prisma.team.findMany({
    where: {
      location: { not: null },
      locationLat: null,
    },
    select: {
      id: true,
      name: true,
      location: true,
    },
  });

  console.log(`Found ${teams.length} teams to geocode\n`);

  let successCount = 0;
  let failCount = 0;

  for (const team of teams) {
    if (!team.location) continue;

    console.log(`Processing: ${team.name}`);
    console.log(`  Location: ${team.location}`);

    const coords = await geocodeAddress(team.location);

    if (coords) {
      await prisma.team.update({
        where: { id: team.id },
        data: {
          locationLat: coords.lat,
          locationLng: coords.lng,
        },
      });
      console.log(`  ✓ Coordinates: ${coords.lat}, ${coords.lng}`);
      successCount++;
    } else {
      console.log(`  ✗ Failed to geocode`);
      failCount++;
    }

    // Rate limiting: 200ms between requests to stay under Google's limits
    await new Promise((resolve) => setTimeout(resolve, 200));

    console.log('');
  }

  console.log('-------------------');
  console.log(`Geocoding complete!`);
  console.log(`  Success: ${successCount}`);
  console.log(`  Failed: ${failCount}`);
  console.log(`  Total: ${teams.length}`);
}

geocodeTeams()
  .catch((error) => {
    console.error('Script error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
