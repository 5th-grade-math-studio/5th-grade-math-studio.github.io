import { useCallback, useEffect, useState } from 'react';

export interface ParsedHashRoute {
  path: string;
  params: Record<string, string>;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_HASH_LENGTH = 2048;
const MAX_PARAMS = 24;
const MAX_KEY_LENGTH = 32;
const MAX_VALUE_LENGTH = 64;

export function parseHash(rawHash: string): ParsedHashRoute {
  if (rawHash.length > MAX_HASH_LENGTH) {
    return { path: '/', params: Object.create(null) as Record<string, string> };
  }
  const cleaned = rawHash.replace(/^#/, '') || '/';
  const qIdx = cleaned.indexOf('?');
  const pathPart = qIdx === -1 ? cleaned : cleaned.slice(0, qIdx);
  const queryPart = qIdx === -1 ? '' : cleaned.slice(qIdx + 1);
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = Object.create(null) as Record<string, string>;
  if (queryPart) {
    const sp = new URLSearchParams(queryPart);
    let count = 0;
    for (const [key, value] of sp.entries()) {
      if (count >= MAX_PARAMS) break;
      if (!key || FORBIDDEN_KEYS.has(key) || key.length > MAX_KEY_LENGTH) continue;
      if (value.length > MAX_VALUE_LENGTH) continue;
      if (!(key in params)) count++;
      params[key] = value;
    }
  }
  return { path, params };
}

export function buildHash(path: string, params?: Record<string, string | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!params) return `#${normalizedPath}`;
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (FORBIDDEN_KEYS.has(key)) return;
    if (value !== undefined && value !== '') {
      sp.set(key, value);
    }
  });
  const qs = sp.toString();
  return qs ? `#${normalizedPath}?${qs}` : `#${normalizedPath}`;
}

export function useHashRoute() {
  const [route, setRoute] = useState<ParsedHashRoute>(() =>
    typeof window !== 'undefined' ? parseHash(window.location.hash) : { path: '/', params: {} }
  );

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((path: string, params?: Record<string, string | undefined>) => {
    const nextHash = buildHash(path, params);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(parseHash(nextHash));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateParams = useCallback(
    (patch: Record<string, string | undefined>) => {
      const current = parseHash(window.location.hash);
      const merged: Record<string, string | undefined> = { ...current.params, ...patch };
      const nextHash = buildHash(current.path, merged);
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
        setRoute(parseHash(nextHash));
      }
    },
    []
  );

  const getShareUrl = useCallback(() => {
    if (typeof window === 'undefined') return '';
    const base = window.location.href.split('#')[0];
    const hash = window.location.hash || '#/';
    return `${base}${hash}`;
  }, []);

  return {
    path: route.path,
    params: route.params,
    navigate,
    updateParams,
    getShareUrl,
  };
}
