import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * En local, /api/ai-search ejecuta la misma función que en Vercel (patrón de MyM).
 * Lee las claves de .env.local en el servidor de desarrollo: nunca llegan al navegador
 * (solo las variables VITE_* se exponen al cliente, y ninguna de ellas es secreta salvo la
 * clave de Google Maps, que debe ir restringida por dominio).
 */
const localApi = (): Plugin => ({
  name: 'local-api',
  apply: 'serve',
  configureServer(server) {
    const env = { ...process.env, ...loadEnv(server.config.mode, server.config.root, '') };
    let cached: { module: object; handler: (r: Request) => Promise<Response> } | undefined;
    server.middlewares.use('/api/ai-search', async (req, res) => {
      try {
        const module = await server.ssrLoadModule('/server/ai-search.ts');
        if (cached?.module !== module) cached = { module, handler: module.createHandler(env) };
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        const r = await cached!.handler(
          new Request('http://localhost/api/ai-search', { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }),
        );
        res.writeHead(r.status, Object.fromEntries(r.headers));
        res.end(await r.text());
      } catch (e) {
        server.config.logger.error(`[ai-search] ${e instanceof Error ? e.message : e}`);
        res.writeHead(500).end();
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  server: { port: 5180 },
  preview: { port: 5181 },
  build: {
    target: 'es2022',
    // three (≈136 kB gzip) solo se descarga al acercarse a un bloque 3D: no forma parte de la carga inicial
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Inventario exportado (39 inmuebles): con el CRM pasará a servirse por API
          if (id.includes('/src/data/catalog.json')) return 'catalog';
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/leaflet')) return 'leaflet';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
        },
      },
    },
  },
});
