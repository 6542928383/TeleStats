import express from 'express';
import { createServer as createViteServer } from 'vite';
import axios from 'axios';
import * as cheerio from 'cheerio';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route to fetch channel statistics
  app.get('/api/channel/:username', async (req, res) => {
    try {
      const { username } = req.params;
      // Strip @ if provided
      const cleanUsername = username.replace(/^@/, '');
      
      const url = `https://t.me/s/${cleanUsername}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000
      });

      const html = response.data;
      const $ = cheerio.load(html);

      // Check if channel exists (if it's a valid channel, it will have tgme_channel_info_header_title)
      const titleElement = $('.tgme_channel_info_header_title span[dir="auto"]');
      if (!titleElement.length) {
        return res.status(404).json({ error: 'Channel not found or is private.' });
      }

      const title = titleElement.text().trim();
      
      // Extract photo
      const photoUrl = $('.tgme_page_photo_image img').attr('src') || '';

      // Extract description
      const description = $('.tgme_channel_info_description').text().trim();

      // Extract counters (subscribers, photos, videos, etc.)
      const counters: Record<string, string> = {};
      $('.tgme_channel_info_counters .tgme_channel_info_counter').each((_, el) => {
        const value = $(el).find('.counter_value').text().trim();
        const type = $(el).find('.counter_type').text().trim();
        if (type) {
          counters[type.toLowerCase()] = value;
        }
      });

      // Extract recent posts
      const posts: any[] = [];
      $('.tgme_widget_message_wrap').each((_, el) => {
        const $el = $(el);
        const text = $el.find('.tgme_widget_message_text').text().trim();
        const viewsStr = $el.find('.tgme_widget_message_views').text().trim();
        const dateStr = $el.find('.tgme_widget_message_date time').attr('datetime');
        const link = $el.find('.tgme_widget_message_date').attr('href');
        
        // Parse views (e.g., "1.2K", "1.5M")
        let views = 0;
        if (viewsStr) {
          if (viewsStr.includes('K')) {
            views = parseFloat(viewsStr.replace('K', '')) * 1000;
          } else if (viewsStr.includes('M')) {
            views = parseFloat(viewsStr.replace('M', '')) * 1000000;
          } else {
            views = parseInt(viewsStr.replace(/,/g, ''), 10);
          }
        }

        if (dateStr) {
          posts.push({
            text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
            views: Math.round(views),
            date: dateStr,
            link
          });
        }
      });

      // Calculate analytics
      const totalViews = posts.reduce((sum, post) => sum + post.views, 0);
      const avgViews = posts.length > 0 ? Math.round(totalViews / posts.length) : 0;
      
      // Calculate Engagement Rate (ER) if subscribers are known
      let er = 0;
      const subsStr = counters['subscribers'];
      if (subsStr) {
        let subs = 0;
        if (subsStr.includes('K')) {
          subs = parseFloat(subsStr.replace('K', '')) * 1000;
        } else if (subsStr.includes('M')) {
          subs = parseFloat(subsStr.replace('M', '')) * 1000000;
        } else {
          subs = parseInt(subsStr.replace(/ /g, ''), 10);
        }
        
        if (subs > 0) {
          er = (avgViews / subs) * 100;
        }
      }

      res.json({
        username: cleanUsername,
        title,
        description,
        photoUrl,
        counters,
        analytics: {
          postsAnalyzed: posts.length,
          totalViews,
          avgViews,
          engagementRate: er.toFixed(2)
        },
        recentPosts: posts.reverse() // Newest first (usually they are top-to-bottom oldest-to-newest in HTML)
      });

    } catch (error: any) {
      console.error('Error fetching channel:', error.message);
      res.status(500).json({ error: 'Failed to fetch channel data. It might be private or invalid.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { overlay: false }
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
