import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function computeSri(content: string | Uint8Array): string {
  return `sha384-${createHash('sha384').update(content).digest('base64')}`;
}

function productionSecurityCspPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'production-security-csp',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      const directives = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ];
      const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
      if (env?.VITE_ENFORCE_HTTPS === 'true') {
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
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), productionSecurityCspPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as never);
