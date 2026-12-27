import "server-only";
import { rateLimit, type RateLimitResult } from "./rate-limit";

/** Double plafond : même si une IP est usurpée, la création de comptes et
 * les envois d'emails restent bornés par instance. */
export function signupRateLimit(ip: string): RateLimitResult {
  const perIp = rateLimit(`signup-ip:${ip.slice(0, 120)}`, 5, 15 * 60_000);
  if (!perIp.allowed) return perIp;
  return rateLimit("signup-global", 60, 15 * 60_000);
}
