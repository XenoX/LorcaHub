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

**For Production**: When deploying, you'll need to add your production callback URL:
```
https://yourdomain.com/api/auth/discord/callback
```

### 4. Configure OAuth2 URL Generator (Optional - for testing)

1. Click **"OAuth2"** > **"URL Generator"** in the left sidebar
2. Under **"Scopes"**, select:
   - ✅ `identify` - Access to user's ID, username, avatar
   - ✅ `email` - Access to user's email address
3. Copy the generated URL to test the OAuth2 flow manually

### 5. Update Your .env File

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

### 6. Verify Setup

1. Start your backend server:
   ```bash
   cd backend
   npm run dev
   ```

2. Start your frontend server:
   ```bash
   cd frontend
   npm run dev
   ```

3. Navigate to http://localhost:5173
4. Click the **"Connexion"** button
5. You should be redirected to Discord's authorization page
6. After authorizing, you should be redirected back to your app and logged in

## What Data Does Discord Provide?

With the `identify` and `email` scopes, you'll receive:

- **id** - Discord user ID (snowflake)
- **username** - Discord username
- **discriminator** - Discord discriminator (e.g., "0001")
- **avatar** - Avatar hash (we construct the full URL)
- **email** - User's email address
- **verified** - Whether email is verified

## Troubleshooting

### Error: "Invalid OAuth2 redirect_uri"

**Cause**: The redirect URI in your .env doesn't match the one configured in Discord.

**Solution**:
- Check that `DISCORD_REDIRECT_URI` in `.env` exactly matches the URI in Discord settings
- Make sure there are no trailing slashes
- Verify the port number is correct (3000 for backend)

### Error: "Invalid client credentials"

**Cause**: Client ID or Secret is incorrect.

**Solution**:
- Double-check your Client ID and Secret in Discord Developer Portal
- Ensure there are no extra spaces or quotes in your .env file
- Try regenerating your Client Secret

### Error: "Cannot reach Discord API"

**Cause**: Network issues or Discord API is down.

**Solution**:
- Check your internet connection
- Verify Discord API status at https://discordstatus.com
- Check if your firewall is blocking requests to Discord

### User redirected but not logged in

**Cause**: Token exchange or user info fetch failed.

**Solution**:
- Check backend logs for error messages
- Verify your database is running
- Check that JWT_SECRET is set in .env

## Security Best Practices

1. **Never commit secrets**: Make sure `.env` is in your `.gitignore`
2. **Use different apps for dev/prod**: Create separate Discord applications for development and production
3. **Rotate secrets regularly**: Regenerate your Client Secret periodically
4. **Use HTTPS in production**: Discord OAuth2 should always use HTTPS in production
5. **Validate state parameter**: Our implementation includes CSRF protection via state parameter

## Production Deployment Checklist

When deploying to production:

- [ ] Create a new Discord application for production
- [ ] Update `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` with production values
- [ ] Add production callback URL to Discord: `https://yourdomain.com/api/auth/discord/callback`
- [ ] Update `DISCORD_REDIRECT_URI` in production .env
- [ ] Update `FRONTEND_URL` to your production frontend URL
- [ ] Ensure all URLs use HTTPS
- [ ] Use strong, randomly generated `JWT_SECRET`
- [ ] Set `NODE_ENV=production`

## Additional Resources

- [Discord OAuth2 Documentation](https://discord.com/developers/docs/topics/oauth2)
- [Discord Developer Portal](https://discord.com/developers/applications)
- [Discord API Documentation](https://discord.com/developers/docs/intro)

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

## Support

If you encounter issues not covered in this guide, check:
1. Backend console logs for error messages
2. Browser console for frontend errors
3. Discord Developer Portal audit logs
4. Network tab in browser DevTools
