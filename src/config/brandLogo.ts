/**
 * Centralized Brand Logo & CDN URL Configuration.
 *
 * Where to paste your original logo CDN links:
 * 1. Paste your direct HTTPS image URLs into the fields below.
 * 2. Admins can also override Header & Footer logos live anytime from:
 *    Admin Panel → Site & A-Z Settings → "Site Logo URL or Upload".
 *
 * Priority order:
 *   Admin Panel `settings.siteLogoUrl`  →  BRAND_LOGO_CONFIG below  →  Built-in SVG wordmark / /icon.svg
 */

export const BRAND_LOGO_CONFIG = {
  /** Header brand logo CDN URL (recommended: transparent PNG/WEBP/SVG, ~240x64px) */
  headerLogoUrl: 'https://ossimg.dogeclubimage.com/dogeclub/gamelogo/JILI/JILI_SuperAce.png',

  /** Footer brand logo CDN URL (recommended: transparent PNG/WEBP/SVG, ~280x76px) */
  footerLogoUrl: 'https://ossimg.dogeclubimage.com/dogeclub/gamelogo/JILI/JILI_SuperAce.png',

  /** Browser tab favicon CDN URL (falls back to /icon.svg if empty) */
  faviconUrl: 'https://ossimg.dogeclubimage.com/dogeclub/gamelogo/JILI/JILI_SuperAce.png',

  /** App download card & PWA promotional banner icon CDN URL (falls back to /icon.svg if empty) */
  appIconUrl: 'https://ossimg.dogeclubimage.com/dogeclub/gamelogo/JILI/JILI_SuperAce.png',

  /** Optional brand emblem shown inside game-section fallback cards when artwork fails */
  gameSectionFallbackLogoUrl: 'https://ossimg.dogeclubimage.com/dogeclub/gamelogo/JILI/JILI_SuperAce.png',
} as const;

export function resolveHeaderLogoUrl(siteLogoUrl?: string): string {
  return (siteLogoUrl || '').trim() || BRAND_LOGO_CONFIG.headerLogoUrl.trim();
}

export function resolveFooterLogoUrl(siteLogoUrl?: string): string {
  return (siteLogoUrl || '').trim() || BRAND_LOGO_CONFIG.footerLogoUrl.trim();
}

export function resolveAppIconUrl(siteLogoUrl?: string): string {
  return BRAND_LOGO_CONFIG.appIconUrl.trim() || '/icon.svg';
}

export function resolveFaviconUrl(siteLogoUrl?: string): string {
  return BRAND_LOGO_CONFIG.faviconUrl.trim() || (siteLogoUrl || '').trim() || '/icon.svg';
}
