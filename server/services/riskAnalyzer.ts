import { UAParser } from "ua-parser-js";

export type RiskLevel = "Curioso" | "Anônimo" | "Suspeito";

export interface RiskResult {
  level: RiskLevel;
  score: number; // 0-100
  factors: string[];
}

// Known suspicious ISPs / hosting providers
const SUSPICIOUS_ISPS = [
  "digitalocean",
  "amazon",
  "aws",
  "google cloud",
  "microsoft azure",
  "linode",
  "vultr",
  "hetzner",
  "ovh",
  "cloudflare",
  "choopa",
  "m247",
  "datacamp",
];

// Known bot user-agents
const BOT_PATTERNS = [
  /bot/i,
  /crawler/i,
  /spider/i,
  /scraper/i,
  /curl/i,
  /wget/i,
  /python-requests/i,
  /httpx/i,
  /headless/i,
  /phantom/i,
  /selenium/i,
  /puppeteer/i,
];

/**
 * Analyzes visitor risk based on technical data.
 * Returns risk level (Curioso, Anônimo, Suspeito), score, and explanation factors.
 */
export function analyzeRisk(params: {
  ip: string;
  userAgent: string | null;
  isVpn: boolean;
  isProxy: boolean;
  isp: string | null;
  language: string | null;
  timezone: string | null;
  referrer: string | null;
}): RiskResult {
  const factors: string[] = [];
  let score = 0;

  // 1. VPN detection (+30)
  if (params.isVpn) {
    score += 30;
    factors.push("IP identificado como VPN — conexão mascarada");
  }

  // 2. Proxy detection (+25)
  if (params.isProxy) {
    score += 25;
    factors.push("IP identificado como proxy — origem real oculta");
  }

  // 3. Bot detection via user-agent (+35)
  const isBot = params.userAgent
    ? BOT_PATTERNS.some((p) => p.test(params.userAgent!))
    : false;
  if (isBot) {
    score += 35;
    factors.push("User-Agent compatível com bot/crawler automatizado");
  }

  // 4. Suspicious ISP / hosting provider (+20)
  if (params.isp) {
    const ispLower = params.isp.toLowerCase();
    const isSuspiciousIsp = SUSPICIOUS_ISPS.some((s) => ispLower.includes(s));
    if (isSuspiciousIsp) {
      score += 20;
      factors.push(`ISP de datacenter/hosting detectado: ${params.isp}`);
    }
  }

  // 5. Missing or generic user-agent (+15)
  if (!params.userAgent || params.userAgent.length < 20) {
    score += 15;
    factors.push("User-Agent ausente ou genérico — possível automação");
  } else {
    const parser = new UAParser(params.userAgent);
    const browser = parser.getBrowser();
    const os = parser.getOS();

    // No browser detected
    if (!browser.name) {
      score += 10;
      factors.push("Navegador não identificado no User-Agent");
    }

    // No OS detected
    if (!os.name) {
      score += 5;
      factors.push("Sistema operacional não identificado");
    }
  }

  // 6. Missing language header (+5)
  if (!params.language) {
    score += 5;
    factors.push("Idioma do navegador não informado");
  }

  // 7. Missing timezone (+5)
  if (!params.timezone) {
    score += 5;
    factors.push("Fuso horário não informado");
  }

  // 8. No referrer (direct access) — low signal (+3)
  if (!params.referrer) {
    score += 3;
    factors.push("Acesso direto sem referrer (navegação direta)");
  }

  // Clamp score
  score = Math.min(score, 100);

  // Determine level
  let level: RiskLevel;
  if (score >= 50) {
    level = "Suspeito";
  } else if (score >= 20) {
    level = "Anônimo";
  } else {
    level = "Curioso";
  }

  // Default explanation for low risk
  if (factors.length === 0) {
    factors.push("Nenhum fator de risco detectado — visitante comum");
  }

  return { level, score, factors };
}
