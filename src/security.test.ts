/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import viteConfig from '../vite.config.ts?raw';
import cloudflareHeaders from '../public/_headers?raw';
import notFoundHtml from '../public/404.html?raw';
import { buildHash, parseHash } from './hooks/useHashRoute.ts';
import { resolveConnectSrc, validateApiOrigin } from './services/cspPolicy.ts';

const sourceFiles = import.meta.glob<string>(
  ['./**/*.ts', './**/*.tsx', './**/*.css', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true }
);

const ALLOWED_SVG_NS = /http:\/\/www\.w3\.org\/2000\/svg/g;
const CANONICAL_URL = 'https://elementarymath.org/';

describe('security and privacy guardrails', () => {
  it('scans all non-test source files', () => {
    expect(Object.keys(sourceFiles).length).toBeGreaterThan(20);
  });

  it('contains zero mixed-content or external http(s) URLs in source files', () => {
    const offenders: string[] = [];
    for (const [file, content] of Object.entries(sourceFiles)) {
      const cleaned = content.replace(ALLOWED_SVG_NS, '');
      if (/https?:\/\//i.test(cleaned)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('sets no-referrer and canonical HTTPS link in index.html without external resources', () => {
    expect(indexHtml).toContain('<meta name="referrer" content="no-referrer"');
    expect(indexHtml).toContain(`<link rel="canonical" href="${CANONICAL_URL}"`);
    const cleanedHtml = indexHtml
      .replace(ALLOWED_SVG_NS, '')
      .replaceAll(CANONICAL_URL, '');
    expect(cleanedHtml).not.toMatch(/https?:\/\//i);
  });

  it('uses zero persistent client storage or cookie APIs', () => {
    const offenders: string[] = [];
    const storagePattern =
      /\b(?:window\.)?(?:localStorage|sessionStorage|indexedDB)\s*(?:\.|\[)|\bdocument\.cookie\b|\bcaches\b|navigator\.serviceWorker|\bBroadcastChannel\b|\bSharedWorker\b/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (storagePattern.test(content)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('contains zero unsafe dynamic code or DOM HTML injection sinks', () => {
    const offenders: string[] = [];
    const sinkPattern =
      /\beval\s*\(|new\s+Function\s*\(|dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML|document\.write/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (sinkPattern.test(content)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('contains zero runtime network exfiltration APIs (except fetch in cloudApi.ts)', () => {
    const offenders: string[] = [];
    const fetchPattern = /\bfetch\s*\(/;
    const forbiddenNetworkPattern = /\bXMLHttpRequest\b|\bWebSocket\b|navigator\.sendBeacon|\bEventSource\b/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      if (forbiddenNetworkPattern.test(content)) {
        offenders.push(file);
        continue;
      }
      if (fetchPattern.test(content) && file !== './services/cloudApi.ts') {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('contains zero inline style attributes so CSP can enforce style-src self', () => {
    const offenders: string[] = [];
    const inlineStylePattern = /\bstyle\s*=\s*(?:\{\{|["'])/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      if (inlineStylePattern.test(content)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('enforces dynamic single-origin CSP without unsafe-inline, generates SHA-384 SRI, and patches _headers in vite.config.ts', () => {
    expect(viteConfig).toContain("default-src 'none'");
    expect(viteConfig).toContain("style-src 'self'");
    expect(viteConfig).toContain('resolveConnectSrc');
    expect(viteConfig).toContain('existsSync');
    expect(viteConfig).toContain('_headers');
    expect(viteConfig).toContain("entryFileNames: 'assets/[name]-v2-[hash].js'");
    expect(viteConfig).toContain("chunkFileNames: 'assets/[name]-v2-[hash].js'");
    expect(viteConfig).toContain("assetFileNames: 'assets/[name]-v2-[hash][extname]'");
    expect(viteConfig).not.toContain('unsafe-inline');
    expect(viteConfig).toContain('sha384');

    expect(resolveConnectSrc()).toBe("connect-src 'none'");
    expect(resolveConnectSrc('   ')).toBe("connect-src 'none'");
    expect(resolveConnectSrc('https://api.elementarymath.org/v1/stories')).toBe(
      "connect-src 'self' https://api.elementarymath.org"
    );
    expect(resolveConnectSrc('http://localhost:8080')).toBe("connect-src 'self' http://localhost:8080");
    expect(resolveConnectSrc('http://127.0.0.1:8080/api')).toBe("connect-src 'self' http://127.0.0.1:8080");

    expect(() => resolveConnectSrc('http://localhost:8080', { enforceHttps: true })).toThrow();
    expect(() => resolveConnectSrc('https://*.example.com')).toThrow();
    expect(() => resolveConnectSrc('https://api.example.com/%2a')).toThrow();
    expect(() => resolveConnectSrc('https://user:pass@api.example.com')).toThrow();
    expect(() => resolveConnectSrc('http://api.example.com')).toThrow();
    expect(() => resolveConnectSrc('not-a-url')).toThrow();
    expect(() => resolveConnectSrc('javascript:alert(1)')).toThrow();
    expect(() => resolveConnectSrc("https://api.example.com'unsafe-inline'")).toThrow();
    expect(() => resolveConnectSrc('https://api.example.com%27unsafe-inline%27')).toThrow();
    expect(() => resolveConnectSrc('https://api.example.com;script-src')).toThrow();
    expect(() => resolveConnectSrc('https://api.example.com"foo')).toThrow();

    expect(validateApiOrigin()).toBeNull();
    expect(validateApiOrigin('https://*.example.com')).toBeNull();
    expect(validateApiOrigin('http://api.example.com')).toBeNull();
    expect(validateApiOrigin("https://api.example.com'unsafe-inline'")).toBeNull();
    expect(validateApiOrigin('https://api.example.com;script-src')).toBeNull();
    expect(validateApiOrigin('https://api.example.com"foo')).toBeNull();
    expect(validateApiOrigin('https://api.elementarymath.org/path?x=1')).toBe('https://api.elementarymath.org');
  });

  it('configures Tier 2 HTTP security headers in public/_headers for Cloudflare Pages', () => {
    expect(cloudflareHeaders).toContain("frame-ancestors 'none'");
    expect(cloudflareHeaders).toContain('X-Frame-Options: DENY');
    expect(cloudflareHeaders).toContain('X-Content-Type-Options: nosniff');
    expect(cloudflareHeaders).toContain('Referrer-Policy: no-referrer');
    expect(cloudflareHeaders).toContain('Permissions-Policy:');
    expect(cloudflareHeaders).toContain('camera=()');
    expect(cloudflareHeaders).toContain('microphone=()');
    expect(cloudflareHeaders).toContain('geolocation=()');
    expect(cloudflareHeaders).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(cloudflareHeaders).toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(cloudflareHeaders).toContain('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
    expect(cloudflareHeaders).toContain("connect-src 'none'");
    expect(cloudflareHeaders).toContain("style-src 'self'");
    expect(cloudflareHeaders).not.toContain('unsafe-inline');
    expect(cloudflareHeaders).toMatch(/^\/\r?\n\s+Cache-Control:\s*no-cache/m);
    expect(cloudflareHeaders).toMatch(/^\/index\.html\r?\n\s+Cache-Control:\s*no-cache/m);
    expect(cloudflareHeaders).toMatch(/^\/404\.html\r?\n\s+Cache-Control:\s*no-store/m);
    // Prevent Cloudflare CDN from caching transient missing-asset responses under /assets/* for 1 year.
    expect(cloudflareHeaders).not.toMatch(/\/assets\/\*[\s\S]*immutable/i);
  });

  it('ships a strict-CSP-compliant public/404.html so missing JS chunks return HTTP 404 instead of SPA HTML', () => {
    expect(notFoundHtml).toContain('http-equiv="Content-Security-Policy"');
    expect(notFoundHtml).toContain("default-src 'none'");
    expect(notFoundHtml).toContain('<meta name="referrer" content="no-referrer"');
    expect(notFoundHtml).toContain('href="/"');
    expect(notFoundHtml).not.toMatch(/<style\b|\sstyle\s*=/i);
    expect(notFoundHtml).not.toMatch(/<script\b/i);
    expect(notFoundHtml).not.toMatch(/https?:\/\//i);
  });

  it('hardens URL hash parsing against prototype pollution, oversized hashes, and malformed encodings', () => {
    const polluted = parseHash('#/?__proto__=polluted&constructor=bad&prototype=1&mode=guided');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(polluted.params)).toBeNull();
    expect(polluted.params['__proto__']).toBeUndefined();
    expect(polluted.params['constructor']).toBeUndefined();
    expect(polluted.params['prototype']).toBeUndefined();
    expect(polluted.params.mode).toBe('guided');

    const oversized = parseHash(`#/division?a=${'1'.repeat(5000)}`);
    expect(oversized.path).toBe('/');
    expect(Object.keys(oversized.params)).toEqual([]);

    const malformed = parseHash('#/division?a=%E0%A4%A&b=<script>alert(1)</script>');
    expect(malformed.path).toBe('/division');
    expect(malformed.params.b).toBe('<script>alert(1)</script>');

    const tooMany = parseHash(`#/?${Array.from({ length: 40 }, (_, i) => `k${i}=${i}`).join('&')}`);
    expect(Object.keys(tooMany.params).length).toBe(24);

    const longVal = parseHash(`#/division?a=${'9'.repeat(100)}&b=12`);
    expect(longVal.params.a).toBeUndefined();
    expect(longVal.params.b).toBe('12');

    const built = buildHash('/division', { __proto__: 'bad', constructor: 'nope', a: '768', b: '24' });
    expect(built).toBe('#/division?a=768&b=24');
  });
});
