import { describe, it, expect, vi } from "vitest";

// Mock the db module
vi.mock("../db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
}));

// Import after mocking
import { auditRouter } from "./audit";

describe("auditRouter", () => {
  it("exports getLogs and getStats procedures", () => {
    // Verify the router has the expected procedures
    expect(auditRouter).toBeDefined();
    expect(auditRouter._def.procedures).toHaveProperty("getLogs");
    expect(auditRouter._def.procedures).toHaveProperty("getStats");
  });

  it("getLogs procedure exists and is defined", () => {
    const getLogs = (auditRouter._def.procedures as any).getLogs;
    expect(getLogs).toBeDefined();
  });

  it("getStats procedure exists and is defined", () => {
    const getStats = (auditRouter._def.procedures as any).getStats;
    expect(getStats).toBeDefined();
  });
});
