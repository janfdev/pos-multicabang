import { serve } from '@hono/node-server';
import app from './app.js';

const port = Number(process.env.PORT || 3001);

serve(
  {
    port,
    hostname: '0.0.0.0',
    fetch(req: Request) {
      const url = new URL(req.url);
      if (url.pathname === '/' || url.pathname === '/health') {
        return new Response(
          JSON.stringify({
            status: 'healthy',
            service: 'pos-multicabang-backend',
            timestamp: new Date().toISOString(),
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      }
      return app.fetch(req);
    },
  },
  (info) => {
    console.log(`POS Multi-Cabang Backend listening on http://0.0.0.0:${info.port}`);
  }
);
