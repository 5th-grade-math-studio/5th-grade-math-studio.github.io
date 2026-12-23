const DNS_HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i;
const BRACKETED_IPV6_REGEX = /^\[[0-9a-f:]+\]$/i;

function isValidHostname(hostname: string): boolean {
  return DNS_HOSTNAME_REGEX.test(hostname) || BRACKETED_IPV6_REGEX.test(hostname);
}

export interface CspOriginOptions {
  enforceHttps?: boolean;
}

interface OriginValidationResult {
  origin: string | null;
  reason?: string;
}

function parseAndValidateApiOrigin(
  rawApiBaseUrl?: string,
  opts?: CspOriginOptions
): OriginValidationResult {
  if (typeof rawApiBaseUrl !== 'string') {
    return { origin: null };
  }

  const trimmed = rawApiBaseUrl.trim();
  if (trimmed.length === 0) {
    return { origin: null };
  }

  if (trimmed.includes('*') || /%2a/i.test(trimmed)) {
    return {
      origin: null,
      reason: 'VITE_API_BASE_URL must not contain wildcards.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      origin: null,
      reason: 'VITE_API_BASE_URL must be a valid absolute URL.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      origin: null,
      reason: 'VITE_API_BASE_URL must not include credentials.',
    };
  }

  if (!parsed.hostname || parsed.hostname.includes('*') || !isValidHostname(parsed.hostname)) {
    return {
      origin: null,
      reason: 'VITE_API_BASE_URL must specify a valid single hostname without special characters.',
    };
  }

  const enforceHttps = Boolean(opts?.enforceHttps);
  const isHttps = parsed.protocol === 'https:';
  const isLocalHttp =
    parsed.protocol === 'http:' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');

  if (!isHttps && !(isLocalHttp && !enforceHttps)) {
    return {
      origin: null,
      reason: enforceHttps
        ? 'VITE_API_BASE_URL must use the HTTPS protocol when VITE_ENFORCE_HTTPS is enabled.'
        : 'VITE_API_BASE_URL must use HTTPS (except localhost or 127.0.0.1 for local development).',
    };
  }

  if (!parsed.origin || parsed.origin === 'null') {
    return {
      origin: null,
      reason: 'VITE_API_BASE_URL must resolve to a concrete origin.',
    };
  }

  return { origin: parsed.origin };
}

export function validateApiOrigin(
  rawApiBaseUrl?: string,
  opts?: CspOriginOptions
): string | null {
  return parseAndValidateApiOrigin(rawApiBaseUrl, opts).origin;
}

export function resolveConnectSrc(
  rawApiBaseUrl?: string,
  opts?: CspOriginOptions
): string {
  const { origin, reason } = parseAndValidateApiOrigin(rawApiBaseUrl, opts);
  if (reason) {
    throw new Error(`Invalid CSP API origin: ${reason}`);
  }
  return origin ? `connect-src 'self' ${origin}` : "connect-src 'none'";
}
