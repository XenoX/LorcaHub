# Discord OAuth2 Setup Guide

This guide will help you set up Discord OAuth2 authentication for LorcaHub.

## Prerequisites

- A Discord account
- Access to Discord Developer Portal

## Step-by-Step Setup

### 1. Create a Discord Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **"New Application"** button in the top right
3. Give your application a name (e.g., "LorcaHub" or "LorcaHub Development")
4. Accept Discord's Terms of Service
5. Click **"Create"**

### 2. Configure OAuth2 Settings

1. In your application dashboard, click **"OAuth2"** in the left sidebar
2. Under **"OAuth2 General"**, you'll see your:
   - **Client ID** - Copy this value
   - **Client Secret** - Click "Reset Secret" to generate one, then copy it

   ⚠️ **IMPORTANT**: Keep your Client Secret secure! Never commit it to version control or share it publicly.

### 3. Add Redirect URIs

Still in the OAuth2 section:

1. Scroll down to **"Redirects"**
2. Click **"Add Redirect"**
3. Add the following URL:
   ```
   http://localhost:3000/api/auth/discord/callback
   ```
4. Click **"Save Changes"**

### 4. Update Your .env File

Open `/backend/.env` and update the Discord credentials:

```env
DISCORD_CLIENT_ID=your_actual_client_id_here
DISCORD_CLIENT_SECRET=your_actual_client_secret_here
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/discord/callback
FRONTEND_URL=http://localhost:5173
```

Replace:
- `your_actual_client_id_here` with your **Client ID**
- `your_actual_client_secret_here` with your **Client Secret**

## API Endpoints

The following authentication endpoints are available:

### Backend Endpoints

- `GET /api/auth/discord` - Initiates Discord OAuth2 flow
- `GET /api/auth/discord/callback` - Handles Discord callback
- `GET /api/auth/me` - Get current user info (requires authentication)
- `PATCH /api/auth/username` - Update custom username (requires authentication)
- `POST /api/auth/logout` - Logout user (requires authentication)

### Frontend Routes

- `/login` - Login page with Discord button
- `/auth/callback` - Handles OAuth2 callback from backend
- `/profile` - User profile settings (protected)
