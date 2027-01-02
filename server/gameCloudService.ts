import crypto from 'crypto';
import type { GameCloudConfigPublic, GameItem } from '../src/types';
import { isPlaceholderImageUrl } from '../src/utils/catalogMerge';
import {
  doesRowSupportCurrency,
  isKnownNonBdtProvider,
} from '../src/utils/gameCloudCatalogMapper';

export interface GameCloudServerConfig {
  enabled: boolean;
  strictLiveMode?: boolean;
  launchUrl: string;
  resellerId: number;
  prefixSegment?: string;
  apiToken?: string;
  secretKey?: string;
  mode: 'seamless' | 'transfer';
  currencyCode: 'BDT' | 'INR' | 'USD';
  homeUrl: string;
  webhookSecret: string;
  lastLaunchAt?: string;
  lastError?: string;
  lastErrorAt?: string;
  lastCallbackAt?: string;
  lastCallbackAction?: string;
  lastCallbackPlayer?: string;
  lastCallbackError?: string;
  lastSyncRowKeys?: string[];
  lastSyncImagesFound?: number;
  lastSyncSampleImage?: string;
}

export const DEFAULT_GAMECLOUD_CONFIG: GameCloudServerConfig = {
  enabled: false,
  strictLiveMode: false,
  launchUrl: 'https://api.gamecloudapi.com/api/v1/game/launch',
  resellerId: 0,
  prefixSegment: '',
  apiToken: '',
  secretKey: '',
  mode: 'seamless',
  currencyCode: 'BDT',
  homeUrl: '',
  webhookSecret: '',
};

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

function maskSecret(val?: string): string {
  const clean = (val || '').trim();
  if (!clean) return '';
  return clean.length >= 4 ? `••••${clean.slice(-4)}` : '••••';
}

export function validateHttpsApiUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:') {
    throw new Error('GameCloud Launch API URL must use HTTPS');
  }
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOST_PATTERNS.some((rx) => rx.test(host))) {
    throw new Error('Restricted or private API host is not allowed');
  }
  return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`;
}

export function validateOptionalHomeUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Home redirect URL must use HTTP or HTTPS');
  }
  return parsed.toString();
}

export function timingSafeSecretMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function sanitizePrefixSegment(raw?: string): string {
  return String(raw || '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

export function formatPrefixedPlayerId(playerId: string, prefixSegment?: string): string {
  const cleanId = String(playerId || '').trim();
  const prefix = sanitizePrefixSegment(prefixSegment);
  if (!prefix) return cleanId;
  if (cleanId.toUpperCase().startsWith(`${prefix}_`)) return cleanId;
  return `${prefix}_${cleanId}`;
}

export function stripPlayerPrefix(rawPlayerId: string, prefixSegment?: string): string {
  const cleanId = String(rawPlayerId || '').trim();
  const prefix = sanitizePrefixSegment(prefixSegment);
  if (!prefix) return cleanId;
  const fullPrefix = `${prefix}_`;
  const upperId = cleanId.toUpperCase();
  const upperPrefix = fullPrefix.toUpperCase();
  let baseId = cleanId;
  if (upperId.startsWith(upperPrefix)) {
    baseId = cleanId.slice(fullPrefix.length);
  } else {
    const nestedToken = `_${upperPrefix}`;
    const nestedIdx = upperId.indexOf(nestedToken);
    if (nestedIdx > 0) {
      baseId = cleanId.slice(nestedIdx + nestedToken.length);
    }
  }
  const underscoreIdx = baseId.lastIndexOf('_');
  if (underscoreIdx > 0 && /^t\d+$/i.test(baseId.slice(underscoreIdx + 1))) {
    baseId = baseId.slice(0, underscoreIdx);
  }
  return baseId;
}

export function resolveEffectiveGameCloudCreds(stored: GameCloudServerConfig) {
  const envUrl = process.env.GAMECLOUD_LAUNCH_URL?.trim();
  const envReseller = process.env.GAMECLOUD_RESELLER_ID?.trim();
  const envPrefix = process.env.GAMECLOUD_PREFIX?.trim();
  const envApiToken = process.env.GAMECLOUD_API_TOKEN?.trim();
  const envSecretKey = process.env.GAMECLOUD_SECRET_KEY?.trim();
  const envCurrency = process.env.GAMECLOUD_CURRENCY_CODE?.trim().toUpperCase();
  const envWebhookSecret = process.env.GAMECLOUD_WEBHOOK_SECRET?.trim();

  const launchUrl = envUrl || stored.launchUrl || DEFAULT_GAMECLOUD_CONFIG.launchUrl;
  const parsedEnvReseller = envReseller ? parseInt(envReseller, 10) : 0;
  const resellerId =
    Number.isFinite(parsedEnvReseller) && parsedEnvReseller > 0
      ? parsedEnvReseller
      : Number(stored.resellerId) || 0;
  const prefixSegment = sanitizePrefixSegment(envPrefix || stored.prefixSegment);
  const apiToken = envApiToken || stored.apiToken?.trim() || '';
  const secretKey = envSecretKey || stored.secretKey?.trim() || '';
  const currencyCode: 'BDT' | 'INR' | 'USD' =
    envCurrency === 'INR' || envCurrency === 'USD' || envCurrency === 'BDT'
      ? envCurrency
      : stored.currencyCode || 'BDT';
  const webhookSecret = envWebhookSecret || stored.webhookSecret?.trim() || '';
  const usingEnvSecrets = Boolean(envReseller || envApiToken || envSecretKey || envWebhookSecret);

  return {
    launchUrl,
    resellerId,
    prefixSegment,
    apiToken,
    secretKey,
    mode: stored.mode || 'seamless',
    currencyCode,
    homeUrl: stored.homeUrl || '',
    webhookSecret,
    usingEnvSecrets,
    isConfigured: resellerId > 0 && Boolean(apiToken || secretKey),
  };
}

export function toPublicGameCloudConfig(stored: GameCloudServerConfig): GameCloudConfigPublic {
  const effective = resolveEffectiveGameCloudCreds(stored);
  return {
    enabled: stored.enabled,
    strictLiveMode: Boolean(stored.strictLiveMode),
    launchUrl: effective.launchUrl,
    resellerId: effective.resellerId,
    prefixSegment: effective.prefixSegment,
    mode: effective.mode,
    currencyCode: effective.currencyCode,
    homeUrl: effective.homeUrl,
    hasApiToken: Boolean(effective.apiToken),
    tokenPreview: maskSecret(effective.apiToken),
    hasSecretKey: Boolean(effective.secretKey),
    secretKeyPreview: maskSecret(effective.secretKey),
    hasWebhookSecret: Boolean(effective.webhookSecret || effective.secretKey || effective.apiToken),
    secretPreview: maskSecret(effective.webhookSecret || effective.secretKey || effective.apiToken),
    usingEnvSecrets: effective.usingEnvSecrets,
    lastLaunchAt: stored.lastLaunchAt,
    lastError: stored.lastError,
    lastErrorAt: stored.lastErrorAt,
    lastCallbackAt: stored.lastCallbackAt,
    lastCallbackAction: stored.lastCallbackAction,
    lastCallbackPlayer: stored.lastCallbackPlayer,
    lastCallbackError: stored.lastCallbackError,
    lastSyncRowKeys: stored.lastSyncRowKeys,
    lastSyncImagesFound: stored.lastSyncImagesFound,
    lastSyncSampleImage: stored.lastSyncSampleImage,
  };
}

export function resolveGameCloudUid(
  game?: GameItem,
  bodyProvider?: string,
  bodyGameCode?: string
): string {
  const rawCode = (bodyGameCode || game?.gameCode || game?.id || '').trim().replace(/^\/+|\/+$/g, '');
  const rawProvider = (bodyProvider || game?.providerCode || game?.provider || '').trim();

  // Preserve real 32-char MD5 GameCloud game_uid verbatim
  if (/^[a-f0-9]{32}$/i.test(rawCode)) {
    return rawCode.toLowerCase();
  }

  // Preserve explicit provider_game formatted UID (like "spribe_aviator" or "jili_super_ace")
  if (/^[a-z0-9]+_[a-z0-9_-]+$/i.test(rawCode)) {
    return rawCode.toLowerCase();
  }

  const provSlug = rawProvider
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/^pp$/, 'pragmatic')
    .replace(/^pragmaticplay$/, 'pragmatic')
    .replace(/^pgsoft$/, 'pg');
  const codeSlug = rawCode
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  if (provSlug && codeSlug) {
    return `${provSlug}_${codeSlug}`;
  }
  return codeSlug || 'a04d1f3eb8ccec8a4823bdf18e3f0e84';
}

const uidLookupCache = new Map<string, string>();

export async function lookupGameCloudUidCandidatesByTitle(
  stored: GameCloudServerConfig,
  title: string,
  providerHint?: string,
  excludeUid?: string,
  limit = 4
): Promise<string[]> {
  const cleanTitle = String(title || '').replace(/\(.*?\)/g, '').trim();
  if (!cleanTitle) return [];

  const effective = resolveEffectiveGameCloudCreds(stored);
  if (!effective.isConfigured) return [];

  try {
    const baseOrigin = new URL(validateHttpsApiUrl(effective.launchUrl)).origin;
    const listUrl = `${baseOrigin}/api/v1/game/games?limit=40&search=${encodeURIComponent(cleanTitle)}`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Reseller-ID': String(effective.resellerId),
    };
    if (effective.apiToken) {
      headers['Authorization'] = `Bearer ${effective.apiToken}`;
      headers['X-API-Token'] = effective.apiToken;
    }
    if (effective.secretKey) {
      headers['X-Secret-Key'] = effective.secretKey;
    }
    const res = await fetch(listUrl, { headers });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        game_name?: string;
        game_uid?: string;
        provider_name?: string;
        currency?: string | string[];
        currencies?: string | string[];
        status?: number;
      }>;
    };
    const arr = Array.isArray(json.data) ? json.data : [];
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const nTitle = norm(cleanTitle);
    const nProv = norm(providerHint || '');
    const ex = String(excludeUid || '').trim().toLowerCase();
    const targetCurrency = String(effective.currencyCode || 'BDT').toUpperCase();
    const BDT_PREFERRED_PROVS = new Set([
      'jili', 'pp', 'pgsoft', 'spribe', 'ka', 'qt', 'rubyplay',
      'hacksawasia', 'habanero', 'evoplayasia', 'evolutionliveasia', 'playtechasia',
      'bng', 'boominggames', 'creedroomz', 'onlyplay', 'ezugi', 'smartsoft',
      'fachai', 'inout', 'vivo', 'sexy', 'sa', 'dream', 'bti', 'jdb', 'cq9',
      'betsoft', 'sbo', 'bgaming', 'mg', 'amigo', 'turbo', 'galaxsys', 'avatarux',
    ]);

    const scored = arr
      .filter((x) => {
        const uid = String(x.game_uid || '').trim().toLowerCase();
        if (!/^[a-f0-9]{32}$/.test(uid)) return false;
        if (ex && uid === ex) return false;
        if (x.status !== undefined && x.status !== 1) return false;
        if (String(x.provider_name || '').toLowerCase().includes('sweep')) return false;
        if (targetCurrency === 'BDT' && isKnownNonBdtProvider(x.provider_name)) return false;
        if (!doesRowSupportCurrency(x, targetCurrency)) return false;
        return norm(x.game_name || '').includes(nTitle);
      })
      .map((x) => {
        const nameNorm = norm(x.game_name || '');
        const provNorm = norm(x.provider_name || '');
        let score = 0;
        if (nameNorm === nTitle) score += 100;
        if (BDT_PREFERRED_PROVS.has(provNorm)) score += 30;
        if (nProv && provNorm.includes(nProv)) score += 20;
        return { uid: String(x.game_uid).trim().toLowerCase(), score };
      })
      .sort((a, b) => b.score - a.score);

    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of scored) {
      if (seen.has(item.uid)) continue;
      seen.add(item.uid);
      out.push(item.uid);
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

export async function lookupGameCloudUidByTitle(
  stored: GameCloudServerConfig,
  title: string,
  providerHint?: string
): Promise<string | null> {
  const cleanTitle = String(title || '').replace(/\(.*?\)/g, '').trim();
  if (!cleanTitle) return null;
  const cacheKey = `${cleanTitle.toLowerCase()}::${String(providerHint || '').toLowerCase()}`;
  const cached = uidLookupCache.get(cacheKey);
  if (cached) return cached;

  const candidates = await lookupGameCloudUidCandidatesByTitle(stored, cleanTitle, providerHint, undefined, 1);
  if (candidates[0]) {
    uidLookupCache.set(cacheKey, candidates[0]);
    return candidates[0];
  }
  return null;
}

export interface GameCloudLaunchResponse {
  status: string;
  game_launch_url?: string;
  message?: string;
  error?: string;
  msg?: string;
  detail?: string;
}

export async function launchGameCloudGame(
  stored: GameCloudServerConfig,
  params: {
    playerId: string;
    gameUid: string;
    homeUrl?: string;
  }
): Promise<GameCloudLaunchResponse> {
  const effective = resolveEffectiveGameCloudCreds(stored);
  if (effective.resellerId <= 0) {
    throw new Error('GameCloud Reseller ID is not configured yet');
  }

  const safeLaunchUrl = validateHttpsApiUrl(effective.launchUrl);
  const safeHomeUrl = params.homeUrl
    ? validateOptionalHomeUrl(params.homeUrl)
    : effective.homeUrl
    ? validateOptionalHomeUrl(effective.homeUrl)
    : '';

  const sessionNonce = `_t${Date.now()}`;
  const prefixedPlayerId = formatPrefixedPlayerId(params.playerId + sessionNonce, effective.prefixSegment);

  const payload: Record<string, unknown> = {
    reseller_id: effective.resellerId,
    player_id: prefixedPlayerId,
    game_uid: String(params.gameUid).trim(),
    mode: effective.mode,
    currency_code: effective.currencyCode,
  };
  if (effective.apiToken) {
    payload.api_token = effective.apiToken;
  }
  if (effective.secretKey) {
    payload.secret_key = effective.secretKey;
  }
  if (safeHomeUrl) {
    payload.home_url = safeHomeUrl;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Reseller-ID': String(effective.resellerId),
  };
  if (effective.apiToken) {
    headers['Authorization'] = `Bearer ${effective.apiToken}`;
    headers['X-API-Token'] = effective.apiToken;
  }
  if (effective.secretKey) {
    headers['X-Secret-Key'] = effective.secretKey;
  }
  if (effective.prefixSegment) {
    headers['X-API-Prefix'] = effective.prefixSegment;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(safeLaunchUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await res.text();
    let json: GameCloudLaunchResponse;
    try {
      json = JSON.parse(text) as GameCloudLaunchResponse;
    } catch {
      const snippet = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      throw new Error(
        `GameCloud API returned non-JSON response (HTTP ${res.status}${snippet ? `: ${snippet}` : ''})`
      );
    }

    if (!res.ok) {
      throw new Error(
        json.message || json.error || json.msg || json.detail || `GameCloud API HTTP ${res.status}`
      );
    }

    if (json.game_launch_url) {
      const parsedLaunch = new URL(json.game_launch_url);
      if (parsedLaunch.protocol !== 'https:' && parsedLaunch.protocol !== 'http:') {
        throw new Error('GameCloud returned an invalid launch URL protocol');
      }
    }

    return json;
  } finally {
    clearTimeout(timer);
  }
}

export interface LiveGameCloudProviderSummary {
  ok: boolean;
  error?: string;
  sampledGames: number;
  reportedTotalGames?: number;
  providers: Array<{ name: string; count: number; activeCount: number }>;
  sampleRowKeys?: string[];
  imagesSampled?: number;
  checkedAt: string;
}

export async function fetchGameCloudProviderSummary(
  stored: GameCloudServerConfig
): Promise<LiveGameCloudProviderSummary> {
  const checkedAt = new Date().toISOString();
  const effective = resolveEffectiveGameCloudCreds(stored);
  if (!effective.isConfigured) {
    return {
      ok: false,
      error: 'GameCloud Reseller ID / API credentials are not configured yet',
      sampledGames: 0,
      providers: [],
      checkedAt,
    };
  }

  try {
    const baseOrigin = new URL(validateHttpsApiUrl(effective.launchUrl)).origin;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Reseller-ID': String(effective.resellerId),
    };
    if (effective.apiToken) {
      headers['Authorization'] = `Bearer ${effective.apiToken}`;
      headers['X-API-Token'] = effective.apiToken;
    }
    if (effective.secretKey) {
      headers['X-Secret-Key'] = effective.secretKey;
    }
    if (effective.prefixSegment) {
      headers['X-API-Prefix'] = effective.prefixSegment;
    }

    const counts = new Map<string, { count: number; activeCount: number }>();
    let sampledGames = 0;
    let reportedTotalGames: number | undefined;
    let sampleRowKeys: string[] | undefined;
    let imagesSampled = 0;
    const maxPages = 5;

    for (let page = 1; page <= maxPages; page += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(`${baseOrigin}/api/v1/game/games?limit=500&page=${page}`, {
          headers,
          signal: controller.signal,
        });
        if (!res.ok) {
          if (page === 1) {
            return {
              ok: false,
              error: `GameCloud games endpoint returned HTTP ${res.status}`,
              sampledGames: 0,
              providers: [],
              checkedAt,
            };
          }
          break;
        }
        const json = (await res.json()) as {
          data?: Array<Record<string, unknown> & { provider_name?: string; status?: number }>;
          meta?: { total?: number; last_page?: number };
          pagination?: { total?: number; pages?: number; total_pages?: number; last_page?: number };
          total?: number;
        };
        const rows = Array.isArray(json.data) ? json.data : [];
        if (rows.length === 0) break;

        if (!sampleRowKeys && rows[0]) {
          sampleRowKeys = Object.keys(rows[0]);
        }
        if (typeof json.total === 'number') reportedTotalGames = json.total;
        else if (typeof json.meta?.total === 'number') reportedTotalGames = json.meta.total;
        else if (typeof json.pagination?.total === 'number') reportedTotalGames = json.pagination.total;

        for (const row of rows) {
          const name = String(row.provider_name || 'Unknown').trim();
          const cur = counts.get(name) || { count: 0, activeCount: 0 };
          cur.count += 1;
          if (row.status === undefined || row.status === 1) cur.activeCount += 1;
          counts.set(name, cur);
          sampledGames += 1;
          for (const [k, v] of Object.entries(row)) {
            if (
              typeof v === 'string' &&
              /^(https?:)?\/\//i.test(v.trim()) &&
              !isPlaceholderImageUrl(v) &&
              /(img|image|thumb|logo|cover|banner|poster|icon|art|pic)/i.test(k)
            ) {
              imagesSampled += 1;
              break;
            }
          }
        }

        const lastPage =
          json.meta?.last_page ||
          json.pagination?.last_page ||
          json.pagination?.total_pages ||
          json.pagination?.pages;
        if (rows.length < 500 || (typeof lastPage === 'number' && page >= lastPage)) {
          break;
        }
      } finally {
        clearTimeout(timer);
      }
    }

    const providers = Array.from(counts.entries())
      .map(([name, info]) => ({ name, count: info.count, activeCount: info.activeCount }))
      .sort((a, b) => b.activeCount - a.activeCount || a.name.localeCompare(b.name));

    return {
      ok: true,
      sampledGames,
      reportedTotalGames,
      providers,
      sampleRowKeys,
      imagesSampled,
      checkedAt,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach GameCloud catalog endpoint',
      sampledGames: 0,
      providers: [],
      checkedAt,
    };
  }
}

export interface GameCloudCatalogPageResponse {
  ok: boolean;
  error?: string;
  page: number;
  limit: number;
  rows: Array<Record<string, unknown>>;
  reportedTotalGames?: number;
  lastPage?: number;
  hasMore: boolean;
}

export async function fetchGameCloudCatalogPage(
  stored: GameCloudServerConfig,
  page = 1,
  limit = 500,
  search?: string
): Promise<GameCloudCatalogPageResponse> {
  const safePage = Math.max(1, Math.floor(Number(page) || 1));
  const safeLimit = Math.max(50, Math.min(500, Math.floor(Number(limit) || 500)));
  const effective = resolveEffectiveGameCloudCreds(stored);
  if (!effective.isConfigured) {
    return {
      ok: false,
      error: 'GameCloud Reseller ID / API credentials are not configured yet',
      page: safePage,
      limit: safeLimit,
      rows: [],
      hasMore: false,
    };
  }

  try {
    const baseOrigin = new URL(validateHttpsApiUrl(effective.launchUrl)).origin;
    const qs = new URLSearchParams({
      limit: String(safeLimit),
      page: String(safePage),
    });
    if (search && search.trim()) {
      qs.set('search', search.trim());
    }
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Reseller-ID': String(effective.resellerId),
    };
    if (effective.apiToken) {
      headers['Authorization'] = `Bearer ${effective.apiToken}`;
      headers['X-API-Token'] = effective.apiToken;
    }
    if (effective.secretKey) {
      headers['X-Secret-Key'] = effective.secretKey;
    }
    if (effective.prefixSegment) {
      headers['X-API-Prefix'] = effective.prefixSegment;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(`${baseOrigin}/api/v1/game/games?${qs.toString()}`, {
        headers,
        signal: controller.signal,
      });
      if (!res.ok) {
        return {
          ok: false,
          error: `GameCloud games endpoint returned HTTP ${res.status}`,
          page: safePage,
          limit: safeLimit,
          rows: [],
          hasMore: false,
        };
      }
      const json = (await res.json()) as {
        data?: Array<Record<string, unknown>>;
        meta?: { total?: number; last_page?: number };
        pagination?: { total?: number; pages?: number; total_pages?: number; last_page?: number };
        total?: number;
      };
      const rows = Array.isArray(json.data) ? json.data : [];
      const reportedTotalGames =
        typeof json.total === 'number'
          ? json.total
          : typeof json.meta?.total === 'number'
          ? json.meta.total
          : typeof json.pagination?.total === 'number'
          ? json.pagination.total
          : undefined;
      const lastPage =
        json.meta?.last_page ||
        json.pagination?.last_page ||
        json.pagination?.total_pages ||
        json.pagination?.pages;
      const hasMore =
        rows.length >= safeLimit && (typeof lastPage !== 'number' || safePage < lastPage);

      return {
        ok: true,
        page: safePage,
        limit: safeLimit,
        rows,
        reportedTotalGames,
        lastPage,
        hasMore,
      };
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to reach GameCloud catalog endpoint',
      page: safePage,
      limit: safeLimit,
      rows: [],
      hasMore: false,
    };
  }
}


