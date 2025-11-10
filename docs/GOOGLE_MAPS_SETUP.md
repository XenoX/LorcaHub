# Google Maps API Setup Guide

This guide will help you set up Google Maps API for LorcaHub's location autocomplete feature.

## Prerequisites

- A Google account
- Access to Google Cloud Console

## Step-by-Step Setup

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click on the project dropdown at the top of the page
3. Click **"New Project"**
4. Give your project a name (e.g., "LorcaHub" or "LorcaHub Development")
5. Click **"Create"**
6. Wait for the project to be created and select it

### 2. Enable Google Maps APIs

1. In the Google Cloud Console, go to **"APIs & Services"** > **"Library"**
2. Search for **"Places API (New)"**
3. Click on **"Places API (New)"**
4. Click **"Enable"**

   ℹ️ **Note**: LorcaHub uses the new Places API for location autocomplete in team management.

### 3. Create API Credentials

1. Go to **"APIs & Services"** > **"Credentials"**
2. Click **"Create Credentials"** at the top
3. Select **"API Key"**
4. A new API key will be generated - Copy this value

   ⚠️ **IMPORTANT**: Keep your API Key secure! While it's used client-side, you should still restrict it.

### 4. Restrict Your API Key (Recommended)

To prevent unauthorized use of your API key:

1. Click on your newly created API key to edit it
2. Under **"Application restrictions"**:
   - For **development**: Choose "HTTP referrers" and add `http://localhost:5173/*`
   - For **production**: Add your production domain (e.g., `https://lorcahub.com/*`)
3. Under **"API restrictions"**:
   - Select **"Restrict key"**
   - Check **"Places API (New)"**
4. Click **"Save"**

### 5. Update Your .env File

#### Frontend Environment

Create or update `/frontend/.env`:

```env
VITE_GOOGLE_MAPS_API_KEY=your_actual_api_key_here
```

Replace `your_actual_api_key_here` with your **API Key** from step 3.

⚠️ **IMPORTANT**:
- This file should be in `.gitignore` to avoid committing your API key
- The `VITE_` prefix is required for Vite to expose the variable to the frontend
- After updating `.env`, restart your development server

## Features Using Google Maps API

The following features use the Google Maps API:

- **Team Location Autocomplete**: When creating or editing a team, the location field uses Google Places autocomplete to suggest:
  - Countries
  - Regions / States (administrative_area_level_1)
  - Departments / Counties (administrative_area_level_2)
  - Cities / Localities

## Testing the Setup

1. Start your frontend development server:
   ```bash
   cd frontend
   npm run dev
   ```

2. Navigate to the teams page and try creating a new team
3. Click on the location field - you should see autocomplete suggestions as you type

## Troubleshooting

### No autocomplete suggestions appear

- Check that your API key is correctly set in `/frontend/.env`
- Verify that the Places API (New) is enabled in Google Cloud Console
- Check browser console for any error messages
- Ensure your development server was restarted after adding the API key

### "This API key is not authorized to use this service" error

- Go to Google Cloud Console > APIs & Services > Credentials
- Edit your API key and ensure "Places API (New)" is selected under API restrictions
- If using HTTP referrer restrictions, make sure `http://localhost:5173/*` is added

### Billing / Quota Issues

- Google Maps APIs require a billing account to be enabled (even for free tier usage)
- The free tier includes $200 of free usage per month
- Places API autocomplete costs approximately $2.83 per 1000 requests (check current pricing)
- Monitor your usage in the Google Cloud Console

## Production Setup

For production deployment:

1. Add your production domain to the HTTP referrer restrictions
2. Set the `VITE_GOOGLE_MAPS_API_KEY` environment variable in your hosting platform
3. Consider setting up budget alerts in Google Cloud Console to monitor usage

## API Documentation

For more information about the Places API:
- [Places API (New) Documentation](https://developers.google.com/maps/documentation/places/web-service/op-overview)
- [Place Autocomplete Documentation](https://developers.google.com/maps/documentation/places/web-service/place-autocomplete)
