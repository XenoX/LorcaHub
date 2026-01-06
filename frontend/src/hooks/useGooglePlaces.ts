import { useState } from 'react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// New Places API (REST) - No need to load any script
export function useGooglePlaces() {
  const [loadError] = useState<Error | null>(null);

  // With the new Places API (REST), we don't need to load any script
  // The API is always "loaded" as we'll use fetch requests
  const isLoaded = true;
  const isAvailable = !!GOOGLE_MAPS_API_KEY;

  return { isLoaded, loadError, isAvailable };
}

// Helper function to call the new Places API Autocomplete
export async function fetchPlaceAutocomplete(
  input: string,
  sessionToken: string
): Promise<Array<{ placeId: string; description: string }>> {
  if (!GOOGLE_MAPS_API_KEY || !input) {
    return [];
  }

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places:autocomplete',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        },
        body: JSON.stringify({
          input,
          sessionToken,
          includedPrimaryTypes: [
            'country',                      // Pays
            'administrative_area_level_1',  // Régions / États
            'administrative_area_level_2',  // Départements / Comtés
            'administrative_area_level_3',  // Petites zones administratives
            'locality',                     // Villes
          ],
          languageCode: 'fr',
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    return (
      data.suggestions?.map((suggestion: any) => ({
        placeId: suggestion.placePrediction.placeId,
        description: suggestion.placePrediction.text.text,
      })) || []
    );
  } catch (error) {
    console.error('Error fetching place autocomplete:', error);
    return [];
  }
}

// Helper function for full address autocomplete (including establishments)
export async function fetchAddressAutocomplete(
  input: string,
  sessionToken: string
): Promise<Array<{ placeId: string; description: string }>> {
  if (!GOOGLE_MAPS_API_KEY || !input) {
    return [];
  }

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places:autocomplete',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        },
        body: JSON.stringify({
          input,
          sessionToken,
          languageCode: 'fr',
          // Ne pas spécifier includedPrimaryTypes pour obtenir tous les types
          // (adresses, établissements, boutiques, etc.)
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    return (
      data.suggestions?.map((suggestion: any) => ({
        placeId: suggestion.placePrediction.placeId,
        description: suggestion.placePrediction.text.text,
      })) || []
    );
  } catch (error) {
    console.error('Error fetching address autocomplete:', error);
    return [];
  }
}

// Helper to generate a session token (UUID v4)
export function generateSessionToken(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export interface PlaceDetails {
  lat: number;
  lng: number;
  formattedAddress: string;
  viewport?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  placeType?: string;
  countryCode?: string; // ISO 3166-1 alpha-2 country code (e.g., "FR")
}

// Helper function to get place details (coordinates + viewport) from a placeId
export async function fetchPlaceDetails(
  placeId: string
): Promise<PlaceDetails | null> {
  if (!GOOGLE_MAPS_API_KEY || !placeId) {
    return null;
  }

  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${placeId}?fields=location,formattedAddress,viewport,types,addressComponents&languageCode=fr`,
      {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    if (data.location) {
      const result: PlaceDetails = {
        lat: data.location.latitude,
        lng: data.location.longitude,
        formattedAddress: data.formattedAddress || '',
      };

      // Add viewport if available (bounds of the area)
      if (data.viewport) {
        result.viewport = {
          northeast: {
            lat: data.viewport.high.latitude,
            lng: data.viewport.high.longitude,
          },
          southwest: {
            lat: data.viewport.low.latitude,
            lng: data.viewport.low.longitude,
          },
        };
      }

      // Get the primary place type
      if (data.types && data.types.length > 0) {
        result.placeType = data.types[0];
      }

      // Extract country code from address components
      if (data.addressComponents) {
        const countryComponent = data.addressComponents.find(
          (component: any) => component.types?.includes('country')
        );
        if (countryComponent?.shortText) {
          result.countryCode = countryComponent.shortText;
        }
      }

      return result;
    }
    return null;
  } catch (error) {
    console.error('Error fetching place details:', error);
    return null;
  }
}
