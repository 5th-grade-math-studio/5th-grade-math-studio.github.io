/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import viteConfig from '../vite.config.ts?raw';
import cloudflareHeaders from '../public/_headers?raw';
import { buildHash, parseHash } from './hooks/useHashRoute.ts';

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
    const storagePattern = /\b(?:window\.)?(?:localStorage|sessionStorage|indexedDB)\s*(?:\.|\[)|\bdocument\.cookie\b/;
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

  it('contains zero runtime network exfiltration APIs', () => {
    const offenders: string[] = [];
    const networkPattern = /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|navigator\.sendBeacon|\bEventSource\b/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (!file.endsWith('.ts') && !file.endsWith('.tsx')) continue;
      if (networkPattern.test(content)) {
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

  it('enforces strict offline CSP without unsafe-inline and generates SHA-384 SRI in vite.config.ts', () => {
    expect(viteConfig).toContain("default-src 'none'");
    expect(viteConfig).toContain("connect-src 'none'");
    expect(viteConfig).toContain("style-src 'self'");
    expect(viteConfig).not.toContain('unsafe-inline');
    expect(viteConfig).toContain('sha384');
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
