/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import viteConfig from '../vite.config.ts?raw';

const sourceFiles = import.meta.glob<string>(
  ['./**/*.ts', './**/*.tsx', './**/*.css', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true }
);

const ALLOWED_SVG_NS = /http:\/\/www\.w3\.org\/2000\/svg/g;
const CANONICAL_URL = 'https://5th-grade-math-studio.github.io/';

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

  it('contains zero unsafe dynamic code or HTML injection sinks', () => {
    const offenders: string[] = [];
    const sinkPattern = /\beval\s*\(|new\s+Function\s*\(|dangerouslySetInnerHTML/;
    for (const [file, content] of Object.entries(sourceFiles)) {
      if (sinkPattern.test(content)) {
        offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('enforces strict offline CSP in vite.config.ts', () => {
    expect(viteConfig).toContain("default-src 'none'");
    expect(viteConfig).toContain("connect-src 'none'");
  });
});
