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

    let urlObj: URL;
    try {
      urlObj = new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    // Exact host or true subdomain match only (e.g. reject "backblazeb2.com.evil.com")
    const hostname = urlObj.hostname.toLowerCase();
    const isAllowed =
      urlObj.protocol === 'https:' &&
      allowedDomains.some(domain => hostname === domain || hostname.endsWith(`.${domain}`));

    if (!isAllowed) {
      return res.status(403).json({ error: 'URL domain not allowed' });
    }

    // Fetch the image
    const response = await axios.get(urlObj.toString(), {
      responseType: 'arraybuffer',
      maxRedirects: 0, // Never follow redirects to hosts outside the allowlist
      maxContentLength: 10 * 1024 * 1024,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000, // 10 seconds timeout
    });

    const contentType = String(response.headers['content-type'] || 'image/jpeg');
    if (!contentType.startsWith('image/')) {
      return res.status(415).json({ error: 'Upstream resource is not an image' });
    }

    // Set appropriate headers
    res.set({
      'Content-Type': contentType,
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
