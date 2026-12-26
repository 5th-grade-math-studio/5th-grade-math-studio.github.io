import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolveConnectSrc } from './src/services/cspPolicy';

function getCspEnv(resolvedEnv?: Record<string, unknown>): { enforceHttps: boolean; connectSrc: string } {
  const procEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const rawEnforceHttps =
    typeof resolvedEnv?.VITE_ENFORCE_HTTPS === 'string'
      ? resolvedEnv.VITE_ENFORCE_HTTPS
      : procEnv?.VITE_ENFORCE_HTTPS;
  const rawApiBaseUrl =
    typeof resolvedEnv?.VITE_API_BASE_URL === 'string'
      ? resolvedEnv.VITE_API_BASE_URL
      : procEnv?.VITE_API_BASE_URL;
  const enforceHttps = rawEnforceHttps === 'true';
  const connectSrc = resolveConnectSrc(rawApiBaseUrl, { enforceHttps });
  return { enforceHttps, connectSrc };
}

function computeSri(content: string | Uint8Array): string {
  return `sha384-${createHash('sha384').update(content).digest('base64')}`;
}

function productionSecurityCspPlugin(): Plugin {
  let outDir = 'dist';
  let resolvedEnv: Record<string, unknown> | undefined;
  return {
    name: 'production-security-csp',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
      resolvedEnv = config.env;
    },
    transformIndexHtml(html) {
      const { enforceHttps, connectSrc } = getCspEnv(resolvedEnv);
      const directives = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        connectSrc,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ];
      if (enforceHttps) {
        directives.push('upgrade-insecure-requests');
      }
      const metaTag = `    <meta http-equiv="Content-Security-Policy" content="${directives.join('; ')}" />`;
      return html.replace(/<head>/i, `<head>\n${metaTag}`);
    },
    closeBundle() {
      const indexPath = resolve(outDir, 'index.html');
      let html = readFileSync(indexPath, 'utf8');

      const injectIntegrity = (tag: string, rawPath: string): string => {
        const relPath = rawPath.replace(/^\.?\//, '');
        const assetPath = resolve(outDir, relPath);
        const bytes = readFileSync(assetPath);
        const integrity = computeSri(bytes);
        return tag
          .replace(/\s+integrity=["'][^"']*["']/gi, '')
          .replace(/\s+crossorigin(?:=["'][^"']*["'])?/gi, '')
          .replace(/\s*(\/?)>$/, ` crossorigin="anonymous" integrity="${integrity}"$1>`);
      };

      html = html.replace(/<script\b[^>]*\bsrc=["'](\.?\/assets\/[^"']+)["'][^>]*>/gi, (match, src: string) =>
        injectIntegrity(match, src)
      );
      html = html.replace(/<link\b[^>]*\bhref=["'](\.?\/assets\/[^"']+)["'][^>]*>/gi, (match, href: string) =>
        injectIntegrity(match, href)
      );

      writeFileSync(indexPath, html, 'utf8');

      const headersPath = resolve(outDir, '_headers');
      if (existsSync(headersPath)) {
        const { connectSrc } = getCspEnv(resolvedEnv);
        const headersContent = readFileSync(headersPath, 'utf8');
        const updatedHeaders = headersContent.replace(/connect-src 'none'/g, connectSrc);
        writeFileSync(headersPath, updatedHeaders, 'utf8');
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), productionSecurityCspPlugin()],
  build: {
    rollupOptions: {
      output: {
        // Versioned asset filenames under assets/ guarantee zero collision with
        // any pre-fix URLs previously pinned as immutable in browser/CDN caches.
        entryFileNames: 'assets/[name]-v2-[hash].js',
        chunkFileNames: 'assets/[name]-v2-[hash].js',
        assetFileNames: 'assets/[name]-v2-[hash][extname]',
        manualChunks(id: string) {
          const normId = id.replace(/\\/g, '/');
          if (/\/node_modules\/(?:react|react-dom|scheduler)\//.test(normId)) {
            return 'react-vendor';
          }
          if (/\/src\/math\/warmUp\/grade(?:K|1|2)\.ts$/.test(normId)) {
            return 'warm-up-prompts-k2';
          }
          if (/\/src\/math\/warmUp\/grade(?:3|4|5)\.ts$/.test(normId)) {
            return 'warm-up-prompts-35';
          }
          if (/\/src\/math\/warmUpGenerator\/grade(?:K|1|2)\.ts$/.test(normId)) {
            return 'warm-up-gen-k2';
          }
          if (/\/src\/math\/warmUpGenerator\/grade(?:3|4|5)\.ts$/.test(normId)) {
            return 'warm-up-gen-35';
          }
          if (/\/src\/math\/exitTicket\/grade(?:K|1|2)\.ts$/.test(normId)) {
            return 'exit-ticket-k2';
          }
          if (/\/src\/math\/exitTicket\/grade(?:3|4|5)\.ts$/.test(normId)) {
            return 'exit-ticket-35';
          }
          if (/\/src\/math\/printWorkspace\//.test(normId)) {
            return 'print-workspace';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as never);
