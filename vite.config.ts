import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function productionSecurityCspPlugin(): Plugin {
  return {
    name: 'production-security-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const directives = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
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
