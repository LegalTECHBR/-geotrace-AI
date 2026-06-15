import { describe, it, expect, vi, beforeEach } from "vitest";
import { getGeoFromIp } from "./geoService";

// Mock axios
vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
  },
}));

import axios from "axios";
const mockedAxios = vi.mocked(axios);

describe("geoService (ip-api.com)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty data for private IPs", async () => {
    const result = await getGeoFromIp("192.168.1.1");
    expect(result.ip).toBe("192.168.1.1");
    expect(result.city).toBeNull();
    expect(result.isVpn).toBe(false);
    expect(result.isHosting).toBe(false);
    expect(result.isMobile).toBe(false);
    // Should not call external API for private IPs
    expect(mockedAxios.get).not.toHaveBeenCalled();
  });

  it("returns empty data for localhost", async () => {
    const result = await getGeoFromIp("127.0.0.1");
    expect(result.ip).toBe("127.0.0.1");
    expect(result.isVpn).toBe(false);
    expect(mockedAxios.get).not.toHaveBeenCalled();
  });

  it("parses ip-api.com response correctly with VPN detection", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: {
        status: "success",
        country: "Brazil",
        countryCode: "BR",
        region: "SP",
        regionName: "São Paulo",
        city: "São Paulo",
        lat: -23.5505,
        lon: -46.6333,
        isp: "Vivo",
        org: "Telefonica Brasil",
        as: "AS18881 Telefonica Brasil",
        proxy: false,
        hosting: false,
        mobile: true,
        query: "200.100.50.1",
      },
    });

    const result = await getGeoFromIp("200.100.50.1");
    expect(result.ip).toBe("200.100.50.1");
    expect(result.city).toBe("São Paulo");
    expect(result.region).toBe("São Paulo");
    expect(result.country).toBe("Brazil");
    expect(result.countryCode).toBe("BR");
    expect(result.latitude).toBe(-23.5505);
    expect(result.longitude).toBe(-46.6333);
    expect(result.isp).toBe("Vivo");
    expect(result.org).toBe("Telefonica Brasil");
    expect(result.isVpn).toBe(false);
    expect(result.isProxy).toBe(false);
    expect(result.isHosting).toBe(false);
    expect(result.isMobile).toBe(true);
  });

  it("detects VPN when proxy=true + hosting=true + VPN ISP name", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: {
        status: "success",
        country: "Netherlands",
        countryCode: "NL",
        region: "NH",
        regionName: "North Holland",
        city: "Amsterdam",
        lat: 52.3676,
        lon: 4.9041,
        isp: "NordVPN",
        org: "NordVPN",
        as: "AS212238 NordVPN",
        proxy: true,
        hosting: true,
        mobile: false,
        query: "185.220.101.1",
      },
    });

    const result = await getGeoFromIp("185.220.101.1");
    expect(result.isVpn).toBe(true);
    expect(result.isProxy).toBe(false); // VPN takes priority
    expect(result.isHosting).toBe(false); // hosting only when no proxy
    expect(result.isMobile).toBe(false);
  });

  it("detects Proxy (not VPN) when proxy=true but no VPN indicators", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: {
        status: "success",
        country: "US",
        countryCode: "US",
        region: "CA",
        regionName: "California",
        city: "San Jose",
        lat: 37.3382,
        lon: -121.8863,
        isp: "Residential Proxy Network",
        org: "Some Corp",
        as: "AS1234",
        proxy: true,
        hosting: false,
        mobile: false,
        query: "45.67.89.1",
      },
    });

    const result = await getGeoFromIp("45.67.89.1");
    expect(result.isVpn).toBe(false);
    expect(result.isProxy).toBe(true);
    expect(result.isHosting).toBe(false);
  });

  it("detects Hosting when hosting=true but proxy=false", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: {
        status: "success",
        country: "US",
        countryCode: "US",
        region: "VA",
        regionName: "Virginia",
        city: "Ashburn",
        lat: 39.0438,
        lon: -77.4874,
        isp: "Amazon.com, Inc.",
        org: "AWS",
        as: "AS16509",
        proxy: false,
        hosting: true,
        mobile: false,
        query: "54.198.222.83",
      },
    });

    const result = await getGeoFromIp("54.198.222.83");
    expect(result.isVpn).toBe(false);
    expect(result.isProxy).toBe(false);
    expect(result.isHosting).toBe(true);
  });

  it("handles API failure gracefully", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: {
        status: "fail",
        message: "invalid query",
      },
    });

    const result = await getGeoFromIp("invalid-ip");
    expect(result.ip).toBe("invalid-ip");
    expect(result.city).toBeNull();
    expect(result.isVpn).toBe(false);
  });

  it("handles network error gracefully", async () => {
    (mockedAxios.get as any).mockRejectedValueOnce(new Error("Network Error"));

    const result = await getGeoFromIp("8.8.8.8");
    expect(result.ip).toBe("8.8.8.8");
    expect(result.city).toBeNull();
    expect(result.isVpn).toBe(false);
    expect(result.isHosting).toBe(false);
  });

  it("calls ip-api.com with correct URL and fields", async () => {
    (mockedAxios.get as any).mockResolvedValueOnce({
      data: { status: "success", country: "US", countryCode: "US", regionName: "CA", city: "LA", lat: 34, lon: -118, isp: "ISP", org: "Org", as: "AS1", proxy: false, hosting: false, mobile: false },
    });

    await getGeoFromIp("8.8.8.8");
    expect(mockedAxios.get).toHaveBeenCalledTimes(1);
    const callUrl = (mockedAxios.get as any).mock.calls[0][0];
    expect(callUrl).toContain("ip-api.com/json/8.8.8.8");
    expect(callUrl).toContain("proxy");
    expect(callUrl).toContain("hosting");
    expect(callUrl).toContain("mobile");
  });
});
