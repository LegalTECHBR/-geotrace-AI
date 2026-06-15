import axios from "axios";

export interface GeoData {
  ip: string;
  city: string | null;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  latitude: number | null;
  longitude: number | null;
  isp: string | null;
  org: string | null;
  as: string | null;
  isVpn: boolean;
  isProxy: boolean;
  isHosting: boolean;
  isMobile: boolean;
}

/**
 * Fetches geolocation data from ip-api.com for a given IP address.
 * Uses the extended fields endpoint for VPN/Proxy/Hosting/Mobile detection.
 * Free tier: 45 requests/minute (no key needed).
 */
export async function getGeoFromIp(ip: string): Promise<GeoData> {
  try {
    // Skip private/local IPs
    if (isPrivateIp(ip)) {
      return {
        ip,
        city: null,
        region: null,
        country: null,
        countryCode: null,
        latitude: null,
        longitude: null,
        isp: null,
        org: null,
        as: null,
        isVpn: false,
        isProxy: false,
        isHosting: false,
        isMobile: false,
      };
    }

    // ip-api.com with extended fields: proxy, hosting, mobile
    const fields = [
      "status", "message", "country", "countryCode", "region",
      "regionName", "city", "lat", "lon", "isp", "org", "as",
      "proxy", "hosting", "mobile", "query"
    ].join(",");

    const response = await axios.get(
      `http://ip-api.com/json/${ip}?fields=${fields}`,
      {
        timeout: 5000,
        headers: { "User-Agent": "GeoTraceAI/1.1" },
      }
    );

    const data = response.data;

    if (data.status === "fail") {
      console.warn("[GeoService] ip-api.com returned fail:", data.message, "for IP:", ip);
      return fallbackResult(ip);
    }

    // ip-api.com: "proxy" = true means VPN/Proxy/Tor. "hosting" = datacenter/cloud.
    // Differentiation logic:
    // - isVpn: proxy=true AND hosting=true (datacenter-based VPN)
    //   OR proxy=true AND ISP contains known VPN names
    // - isProxy: proxy=true AND NOT classified as VPN
    // - isHosting: hosting=true AND proxy=false (pure datacenter, no anonymization)
    const isProxyFlag = Boolean(data.proxy);
    const isHostingFlag = Boolean(data.hosting);
    const ispLower = (data.isp || "").toLowerCase();
    const vpnKeywords = ["vpn", "nord", "express", "surfshark", "proton", "mullvad", "private internet", "cyberghost", "pia"];
    const looksLikeVpn = isProxyFlag && (isHostingFlag || vpnKeywords.some(kw => ispLower.includes(kw)));

    return {
      ip,
      city: data.city || null,
      region: data.regionName || null,
      country: data.country || null,
      countryCode: data.countryCode || null,
      latitude: data.lat ?? null,
      longitude: data.lon ?? null,
      isp: data.isp || null,
      org: data.org || null,
      as: data.as || null,
      isVpn: looksLikeVpn,
      isProxy: isProxyFlag && !looksLikeVpn,
      isHosting: isHostingFlag && !isProxyFlag,
      isMobile: Boolean(data.mobile),
    };
  } catch (error) {
    console.error("[GeoService] Failed to fetch geo data for IP:", ip, error);
    return fallbackResult(ip);
  }
}

function fallbackResult(ip: string): GeoData {
  return {
    ip,
    city: null,
    region: null,
    country: null,
    countryCode: null,
    latitude: null,
    longitude: null,
    isp: null,
    org: null,
    as: null,
    isVpn: false,
    isProxy: false,
    isHosting: false,
    isMobile: false,
  };
}

function isPrivateIp(ip: string): boolean {
  if (ip === "127.0.0.1" || ip === "::1" || ip === "localhost") return true;
  if (ip === "0.0.0.0") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return true;
  // 172.16.0.0 – 172.31.255.255
  if (ip.startsWith("172.")) {
    const second = parseInt(ip.split(".")[1], 10);
    if (second >= 16 && second <= 31) return true;
  }
  // IPv6 link-local
  if (ip.startsWith("fe80:")) return true;
  return false;
}
