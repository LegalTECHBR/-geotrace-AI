import { UAParser } from "ua-parser-js";
import { getDb } from "../db";
import { auditLogs } from "../../drizzle/schema";
import { getGeoFromIp } from "./geoService";
import { getWeather } from "./weatherService";
import { analyzeRisk, RiskResult } from "./riskAnalyzer";

export interface TrackingInput {
  ip: string;
  userAgent: string | null;
  language: string | null;
  referrer: string | null;
  // Client-side collected data
  timezone?: string | null;
  screenResolution?: string | null;
  pageUrl?: string | null;
  // GPS coordinates (from Geolocation API)
  gpsLatitude?: number | null;
  gpsLongitude?: number | null;
  gpsAccuracy?: number | null;
  // Client Hints (device model)
  deviceModel?: string | null;
  platformVersion?: string | null;
}

export interface TrackingResult {
  auditLogId: number | null;
  ip: string;
  geo: {
    city: string | null;
    region: string | null;
    country: string | null;
    countryCode: string | null;
    latitude: number | null;
    longitude: number | null;
    isp: string | null;
    org: string | null;
    isVpn: boolean;
    isProxy: boolean;
    isHosting: boolean;
    isMobile: boolean;
  };
  device: {
    type: string;
    model: string | null;
    browser: string | null;
    browserVersion: string | null;
    os: string | null;
    osVersion: string | null;
  };
  gps: {
    latitude: number | null;
    longitude: number | null;
    accuracy: number | null;
  } | null;
  risk: RiskResult;
  weather: {
    temperature: number;
    feelsLike: number;
    description: string;
    icon: string;
    humidity: number;
    windSpeed: number;
    city: string;
  } | null;
}

/**
 * Main tracking pipeline:
 * 1. Parse user-agent + Client Hints
 * 2. Fetch geolocation from ip-api.com (VPN/Proxy/Hosting/Mobile)
 * 3. Analyze risk (enhanced with hosting flag)
 * 4. Fetch weather (optional)
 * 5. Persist to database
 * 6. Return enriched data
 */
export async function processVisitorTracking(input: TrackingInput): Promise<TrackingResult> {
  // 1. Parse user-agent
  const parser = new UAParser(input.userAgent || "");
  const browser = parser.getBrowser();
  const os = parser.getOS();
  const device = parser.getDevice();

  const deviceType = device.type || "desktop";
  // Device model: prefer Client Hints, fallback to UA parser
  const deviceModel = input.deviceModel || device.model || null;
  const browserName = browser.name || null;
  const browserVersion = browser.version || null;
  const osName = os.name || null;
  const osVersion = input.platformVersion || os.version || null;

  // 2. Fetch geolocation (ip-api.com with VPN/Proxy/Hosting/Mobile)
  const geo = await getGeoFromIp(input.ip);

  // 3. Analyze risk (enhanced)
  const risk = analyzeRisk({
    ip: input.ip,
    userAgent: input.userAgent,
    isVpn: geo.isVpn,
    isProxy: geo.isProxy,
    isp: geo.isp,
    language: input.language,
    timezone: input.timezone || null,
    referrer: input.referrer,
  });

  // 4. Fetch weather (use GPS coords if available, otherwise IP-based coords)
  let weather = null;
  const weatherLat = input.gpsLatitude ?? geo.latitude;
  const weatherLng = input.gpsLongitude ?? geo.longitude;
  if (weatherLat && weatherLng) {
    weather = await getWeather(weatherLat, weatherLng);
  }

  // 5. Persist to database
  let auditLogId: number | null = null;
  try {
    auditLogId = await persistAuditLog(input, geo, risk, deviceType, deviceModel, browserName, browserVersion, osName, osVersion);
  } catch (err) {
    console.error("[TrackingService] Failed to persist audit log:", err);
  }

  // 6. Return enriched data
  return {
    auditLogId,
    ip: input.ip,
    geo: {
      city: geo.city,
      region: geo.region,
      country: geo.country,
      countryCode: geo.countryCode,
      latitude: geo.latitude,
      longitude: geo.longitude,
      isp: geo.isp,
      org: geo.org,
      isVpn: geo.isVpn,
      isProxy: geo.isProxy,
      isHosting: geo.isHosting,
      isMobile: geo.isMobile,
    },
    device: {
      type: deviceType,
      model: deviceModel,
      browser: browserName,
      browserVersion,
      os: osName,
      osVersion,
    },
    gps: input.gpsLatitude != null ? {
      latitude: input.gpsLatitude,
      longitude: input.gpsLongitude ?? null,
      accuracy: input.gpsAccuracy ?? null,
    } : null,
    risk,
    weather,
  } as const;
}

async function persistAuditLog(
  input: TrackingInput,
  geo: ReturnType<typeof import("./geoService").getGeoFromIp> extends Promise<infer T> ? T : never,
  risk: RiskResult,
  deviceType: string,
  deviceModel: string | null,
  browserName: string | null,
  browserVersion: string | null,
  osName: string | null,
  osVersion: string | null
) {
  const db = await getDb();
  if (!db) return;

  const result = await db.insert(auditLogs).values({
    ip: input.ip,
    isp: geo.isp,
    city: geo.city,
    region: geo.region,
    country: geo.country,
    countryCode: geo.countryCode,
    latitude: geo.latitude?.toString() ?? null,
    longitude: geo.longitude?.toString() ?? null,
    deviceType,
    deviceModel,
    browser: browserName,
    browserVersion,
    os: osName,
    osVersion,
    userAgent: input.userAgent,
    language: input.language,
    timezone: input.timezone || null,
    screenResolution: input.screenResolution || null,
    referrer: input.referrer,
    pageUrl: input.pageUrl || null,
    riskLevel: risk.level,
    riskScore: risk.score,
    riskFactors: JSON.stringify(risk.factors),
    isVpn: geo.isVpn ? 1 : 0,
    isProxy: geo.isProxy ? 1 : 0,
    isHosting: geo.isHosting ? 1 : 0,
    isBot: risk.factors.some((f: string) => f.includes("bot")) ? 1 : 0,
    // GPS data (from Geolocation API)
    gpsLatitude: input.gpsLatitude?.toString() ?? null,
    gpsLongitude: input.gpsLongitude?.toString() ?? null,
    gpsAccuracy: input.gpsAccuracy ?? null,
  });

  // Return the inserted ID
  return (result as any)[0]?.insertId ?? null;
}
