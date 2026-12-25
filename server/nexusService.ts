import crypto from 'crypto';
import type { NexusConfigPublic } from '../src/types';

export interface NexusServerConfig {
  enabled: boolean;
  apiUrl: string;
  agentCode: string;
  agentToken: string;
  walletMode: 'seamless' | 'transfer';
  defaultLang: 'en' | 'bn';
  lastSyncedAt?: string;
  agentBalance?: number;
}

export const DEFAULT_NEXUS_CONFIG: NexusServerConfig = {
  enabled: false,
  apiUrl: 'https://api.nexusggr.com',
  agentCode: '',
  agentToken: '',
  walletMode: 'seamless',
  defaultLang: 'en',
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

export function validateNexusApiUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:') {
    throw new Error('NexusGGR API URL must use HTTPS');
  }
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_HOST_PATTERNS.some((rx) => rx.test(host))) {
    throw new Error('Restricted or private API host is not allowed');
  }
  return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`;
}

export function resolveEffectiveNexusCreds(stored: NexusServerConfig) {
  const envUrl = process.env.NEXUSGGR_API_URL?.trim();
  const envCode = process.env.NEXUSGGR_AGENT_CODE?.trim();
  const envToken = process.env.NEXUSGGR_AGENT_TOKEN?.trim();

  const apiUrl = envUrl || stored.apiUrl || DEFAULT_NEXUS_CONFIG.apiUrl;
  const agentCode = envCode || stored.agentCode || '';
  const agentToken = envToken || stored.agentToken || '';
  const usingEnvSecrets = Boolean(envCode && envToken);

  return {
    apiUrl,
    agentCode,
    agentToken,
    usingEnvSecrets,
    isConfigured: Boolean(agentCode && agentToken),
  };
}

export function toPublicNexusConfig(stored: NexusServerConfig): NexusConfigPublic {
  const { apiUrl, agentCode, agentToken, usingEnvSecrets, isConfigured } =
    resolveEffectiveNexusCreds(stored);
  const preview =
    agentToken.length >= 4 ? `••••${agentToken.slice(-4)}` : agentToken ? '••••' : '';

  return {
    enabled: stored.enabled,
    apiUrl,
    agentCode,
    hasAgentToken: isConfigured,
    tokenPreview: preview,
    usingEnvSecrets,
    walletMode: stored.walletMode || 'seamless',
    defaultLang: stored.defaultLang || 'en',
    lastSyncedAt: stored.lastSyncedAt,
    agentBalance: stored.agentBalance,
  };
}

export function timingSafeSecretMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface NexusApiResponse {
  status: number;
  msg?: string;
  [key: string]: unknown;
}

export async function postNexusMethod(
  stored: NexusServerConfig,
  method: string,
  payload: Record<string, unknown> = {}
): Promise<NexusApiResponse> {
  const { apiUrl, agentCode, agentToken, isConfigured } = resolveEffectiveNexusCreds(stored);
  if (!isConfigured) {
    throw new Error('NexusGGR Agent Code & Agent Token are not configured yet');
  }

  const safeUrl = validateNexusApiUrl(apiUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(safeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        method,
        agent_code: agentCode,
        agent_token: agentToken,
        ...payload,
      }),
      signal: controller.signal,
    });

    const text = await res.text();
    let json: NexusApiResponse;
    try {
      json = JSON.parse(text) as NexusApiResponse;
    } catch {
      throw new Error(`NexusGGR upstream returned non-JSON response (HTTP ${res.status})`);
    }

    if (!res.ok) {
      throw new Error(String(json.msg || `NexusGGR HTTP ${res.status}`));
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}
