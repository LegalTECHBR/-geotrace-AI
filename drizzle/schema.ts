import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Audit logs table for visitor tracking.
 * Stores geolocation, device info, risk classification, and metadata.
 */
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),

  // Network
  ip: varchar("ip", { length: 45 }).notNull(),
  isp: varchar("isp", { length: 255 }),

  // Geolocation (via ipapi.co)
  city: varchar("city", { length: 128 }),
  region: varchar("region", { length: 128 }),
  country: varchar("country", { length: 128 }),
  countryCode: varchar("countryCode", { length: 8 }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),

  // Device & Browser
  deviceType: varchar("deviceType", { length: 32 }),
  deviceModel: varchar("deviceModel", { length: 128 }),
  browser: varchar("browser", { length: 128 }),
  browserVersion: varchar("browserVersion", { length: 64 }),
  os: varchar("os", { length: 128 }),
  osVersion: varchar("osVersion", { length: 64 }),
  userAgent: text("userAgent"),

  // Visitor context
  language: varchar("language", { length: 32 }),
  timezone: varchar("timezone", { length: 64 }),
  screenResolution: varchar("screenResolution", { length: 32 }),
  referrer: text("referrer"),
  pageUrl: text("pageUrl"),

  // Risk classification
  riskLevel: mysqlEnum("riskLevel", ["Curioso", "Anônimo", "Suspeito"]).default("Curioso").notNull(),
  riskScore: int("riskScore").default(0).notNull(),
  riskFactors: text("riskFactors"),

  // VPN/Proxy detection flags
  isVpn: int("isVpn").default(0),
  isProxy: int("isProxy").default(0),
  isHosting: int("isHosting").default(0),
  isBot: int("isBot").default(0),

  // GPS data (from browser Geolocation API)
  gpsLatitude: decimal("gpsLatitude", { precision: 10, scale: 7 }),
  gpsLongitude: decimal("gpsLongitude", { precision: 10, scale: 7 }),
  gpsAccuracy: int("gpsAccuracy"),

  // Photo capture (with explicit user consent)
  photoUrl: text("photoUrl"),

  // Correlation with logged-in user (if available)
  userId: int("userId"),

  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
