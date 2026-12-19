// Identifies a visitor for rate limiting without storing their IP address.

import { createHmac } from "node:crypto";

/**
 * Homes get a whole block of IPv6 addresses, so counting single addresses would let
 * one person dodge the limit. We keep only the first half, which names the network.
 */
function toNetwork(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  // "::" stands for however many zero groups are missing from the full eight.
  const zeros = ip.includes("::") ? Array(Math.max(0, 8 - start.length - end.length)).fill("0") : [];
  return [...start, ...zeros, ...end]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}

/** On Vercel this header is set by Vercel itself, so visitors cannot fake it. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

/**
 * A keyed hash. A plain hash would not be enough: there are only about 4 billion IPv4
 * addresses, so anyone with the table could hash them all and look up the match.
 */
export function hashIp(ip: string, secret: string): string {
  return createHmac("sha256", secret).update(`rate-limit:${toNetwork(ip)}`).digest("hex");
}
