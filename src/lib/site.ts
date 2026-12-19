// Values used in more than one place on the site.

/** The app's name. Change it here and it changes everywhere on the site. */
export const APP_NAME = "Rightsize";
export const TAGLINE = "What should your LLM bill be?";

/**
 * The live address. Fixed here on purpose: building links from the request's Host header
 * would let an attacker put their own domain in our emails.
 */
export const SITE_URL = "https://llm-cost-optimizer-khaki.vercel.app";

export function reportUrl(slug: string): string {
  return `${SITE_URL}/r/${slug}`;
}

const REPO = "https://github.com/01ayuvi/llm-cost-optimizer/blob/main";
export const PRICING_SOURCES_URL = `${REPO}/PRICING_SOURCES.md`;
export const MODEL_TIERS_URL = `${REPO}/MODEL_TIERS.md`;

/** When prices were last read from the providers' pages. Matches PRICING_SOURCES.md. */
export const PRICES_CHECKED = "18 December 2026";
