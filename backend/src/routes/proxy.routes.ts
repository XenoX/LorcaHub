import { Router, Request, Response } from 'express';
import axios from 'axios';

const router = Router();

// Proxy endpoint for card images
router.get('/image', async (req: Request, res: Response) => {
  try {
    const { url } = req.query;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL parameter is required' });
    }

    // Validate URL is from allowed domains
    const allowedDomains = [
      'api.lorcana.ravensburger.com',
      'cdn.ravensburger.com',
      'www.disneylorcana.com',
      'backblazeb2.com', // Backblaze B2 storage
      'images.lorcahub.com', // Cloudflare CDN for card images
    ];

    const urlObj = new URL(url);
    // Exact host or a subdomain of it; a substring match would also accept e.g. backblazeb2.com.evil.tld
    const isAllowed = allowedDomains.some(
      domain => urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`)
    );

    if (!isAllowed) {
      return res.status(403).json({ error: 'URL domain not allowed' });
    }

    // Fetch the image
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000, // 10 seconds timeout
    });

    // Set appropriate headers
    res.set({
      'Content-Type': response.headers['content-type'] || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
      'Access-Control-Allow-Origin': '*',
    });

    res.send(response.data);
  } catch (error: any) {
    console.error('Image proxy error:', error.message);

    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      return res.status(error.response.status).json({
        error: 'Failed to fetch image',
        details: error.message
      });
    } else if (error.request) {
      // The request was made but no response was received
      return res.status(504).json({ error: 'Gateway timeout' });
    } else {
      // Something happened in setting up the request that triggered an Error
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
});

export default router;
