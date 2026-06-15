import { describe, it, expect } from "vitest";
import { analyzeRisk } from "./riskAnalyzer";

describe("riskAnalyzer", () => {
  it("classifies a normal visitor as Curioso", () => {
    const result = analyzeRisk({
      ip: "200.100.50.25",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0",
      isVpn: false,
      isProxy: false,
      isp: "Vivo",
      language: "pt-BR",
      timezone: "America/Sao_Paulo",
      referrer: "https://google.com",
    });
    expect(result.level).toBe("Curioso");
    expect(result.score).toBeLessThan(30);
    expect(result.factors).toBeInstanceOf(Array);
  });

  it("classifies a datacenter IP as Anônimo", () => {
    const result = analyzeRisk({
      ip: "54.198.222.83",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0",
      isVpn: false,
      isProxy: false,
      isp: "Amazon.com, Inc.",
      language: "en-US",
      timezone: "UTC",
      referrer: null,
    });
    // ISP datacenter (+20) + no referrer (+3) = 23, level Anônimo
    expect(result.level).toBe("Anônimo");
    expect(result.score).toBeGreaterThanOrEqual(20);
    expect(result.factors.length).toBeGreaterThan(0);
  });

  it("classifies a VPN + no user-agent as Suspeito", () => {
    const result = analyzeRisk({
      ip: "10.0.0.1",
      userAgent: null,
      isVpn: true,
      isProxy: false,
      isp: "Unknown VPN Provider",
      language: null,
      timezone: null,
      referrer: null,
    });
    expect(result.level).toBe("Suspeito");
    expect(result.score).toBeGreaterThanOrEqual(40);
  });

  it("classifies a proxy + bot user-agent as Suspeito", () => {
    const result = analyzeRisk({
      ip: "192.168.1.1",
      userAgent: "curl/7.68.0",
      isVpn: false,
      isProxy: true,
      isp: "DigitalOcean",
      language: null,
      timezone: null,
      referrer: null,
    });
    expect(result.level).toBe("Suspeito");
    expect(result.score).toBeGreaterThanOrEqual(40);
  });

  it("returns exactly one of the three allowed levels", () => {
    const scenarios = [
      { ip: "1.1.1.1", userAgent: "Mozilla/5.0", isVpn: false, isProxy: false, isp: "Cloudflare", language: "en", timezone: "UTC", referrer: null },
      { ip: "2.2.2.2", userAgent: null, isVpn: true, isProxy: true, isp: null, language: null, timezone: null, referrer: null },
    ];
    for (const s of scenarios) {
      const result = analyzeRisk(s);
      expect(["Curioso", "Anônimo", "Suspeito"]).toContain(result.level);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    }
  });
});
