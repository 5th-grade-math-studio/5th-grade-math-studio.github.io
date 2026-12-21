import { useCallback, useEffect, useState } from 'react';

export interface ParsedHashRoute {
  path: string;
  params: Record<string, string>;
}

function parseHash(rawHash: string): ParsedHashRoute {
  const cleaned = rawHash.replace(/^#/, '') || '/';
  const qIdx = cleaned.indexOf('?');
  const pathPart = qIdx === -1 ? cleaned : cleaned.slice(0, qIdx);
  const queryPart = qIdx === -1 ? '' : cleaned.slice(qIdx + 1);
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params: Record<string, string> = {};
  if (queryPart) {
    const sp = new URLSearchParams(queryPart);
    sp.forEach((value, key) => {
      params[key] = value;
    });
  }
  return { path, params };
}

function buildHash(path: string, params?: Record<string, string | undefined>): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!params) return `#${normalizedPath}`;
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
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
