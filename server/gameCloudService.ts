import crypto from 'crypto';
import type { GameCloudConfigPublic, GameItem } from '../src/types';

export interface GameCloudServerConfig {
  enabled: boolean;
  strictLiveMode?: boolean;
  launchUrl: string;
  resellerId: number;
  mode: 'seamless' | 'transfer';
  currencyCode: 'BDT' | 'INR' | 'USD';
  homeUrl: string;
  webhookSecret: string;
  lastLaunchAt?: string;
  lastError?: string;
  lastErrorAt?: string;
}

export const DEFAULT_GAMECLOUD_CONFIG: GameCloudServerConfig = {
  enabled: false,
  strictLiveMode: false,
  launchUrl: 'https://api.gamecloudapi.com/api/v1/game/launch',
  resellerId: 0,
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

export function resolveEffectiveGameCloudCreds(stored: GameCloudServerConfig) {
  const envUrl = process.env.GAMECLOUD_LAUNCH_URL?.trim();
  const envReseller = process.env.GAMECLOUD_RESELLER_ID?.trim();
  const envCurrency = process.env.GAMECLOUD_CURRENCY_CODE?.trim().toUpperCase();
  const envSecret = process.env.GAMECLOUD_WEBHOOK_SECRET?.trim();

  const launchUrl = envUrl || stored.launchUrl || DEFAULT_GAMECLOUD_CONFIG.launchUrl;
  const parsedEnvReseller = envReseller ? parseInt(envReseller, 10) : 0;
  const resellerId =
    Number.isFinite(parsedEnvReseller) && parsedEnvReseller > 0
      ? parsedEnvReseller
      : Number(stored.resellerId) || 0;
  const currencyCode: 'BDT' | 'INR' | 'USD' =
    envCurrency === 'INR' || envCurrency === 'USD' || envCurrency === 'BDT'
      ? envCurrency
      : stored.currencyCode || 'BDT';
  const webhookSecret = envSecret || stored.webhookSecret || '';
  const usingEnvSecrets = Boolean(envReseller || envSecret);

  return {
    launchUrl,
    resellerId,
    mode: stored.mode || 'seamless',
    currencyCode,
    homeUrl: stored.homeUrl || '',
    webhookSecret,
    usingEnvSecrets,
    isConfigured: resellerId > 0,
  };
}

export function toPublicGameCloudConfig(stored: GameCloudServerConfig): GameCloudConfigPublic {
  const effective = resolveEffectiveGameCloudCreds(stored);
  const preview =
    effective.webhookSecret.length >= 4
      ? `••••${effective.webhookSecret.slice(-4)}`
      : effective.webhookSecret
      ? '••••'
      : '';

  return {
    enabled: stored.enabled,
    strictLiveMode: Boolean(stored.strictLiveMode),
    launchUrl: effective.launchUrl,
    resellerId: effective.resellerId,
    mode: effective.mode,
    currencyCode: effective.currencyCode,
    homeUrl: effective.homeUrl,
    hasWebhookSecret: Boolean(effective.webhookSecret),
    secretPreview: preview,
    usingEnvSecrets: effective.usingEnvSecrets,
    lastLaunchAt: stored.lastLaunchAt,
    lastError: stored.lastError,
    lastErrorAt: stored.lastErrorAt,
  };
}

export function resolveGameCloudUid(
  game?: GameItem,
  bodyProvider?: string,
  bodyGameCode?: string
): string {
  const rawCode = (bodyGameCode || game?.gameCode || game?.id || '').trim().replace(/^\/+|\/+$/g, '');
  const rawProvider = (bodyProvider || game?.providerCode || game?.provider || '').trim();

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
  const codeSlug = rawCode.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

  if (provSlug && codeSlug) {
    return `${provSlug}_${codeSlug}`;
  }
  return codeSlug || 'spribe_aviator';
}

export interface GameCloudLaunchResponse {
  status: string;
  game_launch_url?: string;
  message?: string;
  error?: string;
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
  if (!effective.isConfigured) {
    throw new Error('GameCloud Reseller ID is not configured yet');
  }

  const safeLaunchUrl = validateHttpsApiUrl(effective.launchUrl);
  const safeHomeUrl = params.homeUrl
    ? validateOptionalHomeUrl(params.homeUrl)
    : effective.homeUrl
    ? validateOptionalHomeUrl(effective.homeUrl)
    : '';

  const payload: Record<string, unknown> = {
    reseller_id: effective.resellerId,
    player_id: String(params.playerId).trim(),
    game_uid: String(params.gameUid).trim(),
    mode: effective.mode,
    currency_code: effective.currencyCode,
  };
  if (safeHomeUrl) {
    payload.home_url = safeHomeUrl;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(safeLaunchUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const text = await res.text();
    let json: GameCloudLaunchResponse;
    try {
      json = JSON.parse(text) as GameCloudLaunchResponse;
    } catch {
      throw new Error(`GameCloud API returned non-JSON response (HTTP ${res.status})`);
    }

    if (!res.ok) {
      throw new Error(json.message || json.error || `GameCloud API HTTP ${res.status}`);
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
