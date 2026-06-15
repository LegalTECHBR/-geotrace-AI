import { z } from "zod";
import { adminProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { auditLogs } from "../../drizzle/schema";
import { desc, eq, like, sql, and, count, gte } from "drizzle-orm";

export const auditRouter = router({
  /**
   * Get paginated audit logs with optional filters.
   * Protected: ADMIN only.
   */
  getLogs: adminProcedure
    .input(
      z.object({
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).max(100).default(20),
        filterIp: z.string().optional(),
        filterCity: z.string().optional(),
        filterRisk: z.enum(["Curioso", "Anônimo", "Suspeito"]).optional(),
        filterDevice: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { logs: [], total: 0, page: input.page, pageSize: input.pageSize };

      const conditions = [];

      if (input.filterIp) {
        conditions.push(like(auditLogs.ip, `%${input.filterIp}%`));
      }
      if (input.filterCity) {
        conditions.push(like(auditLogs.city, `%${input.filterCity}%`));
      }
      if (input.filterRisk) {
        conditions.push(eq(auditLogs.riskLevel, input.filterRisk));
      }
      if (input.filterDevice) {
        conditions.push(like(auditLogs.deviceType, `%${input.filterDevice}%`));
      }

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      const [logs, totalResult] = await Promise.all([
        db
          .select()
          .from(auditLogs)
          .where(whereClause)
          .orderBy(desc(auditLogs.createdAt))
          .limit(input.pageSize)
          .offset((input.page - 1) * input.pageSize),
        db
          .select({ count: count() })
          .from(auditLogs)
          .where(whereClause),
      ]);

      return {
        logs,
        total: totalResult[0]?.count ?? 0,
        page: input.page,
        pageSize: input.pageSize,
      };
    }),

  /**
   * Get audit statistics.
   * Protected: ADMIN only.
   */
  getStats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      return {
        totalVisits: 0,
        visitsToday: 0,
        highRisk: 0,
        uniqueCountries: 0,
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalResult, todayResult, highRiskResult, countriesResult] = await Promise.all([
      db.select({ count: count() }).from(auditLogs),
      db
        .select({ count: count() })
        .from(auditLogs)
        .where(gte(auditLogs.createdAt, today)),
      db
        .select({ count: count() })
        .from(auditLogs)
        .where(eq(auditLogs.riskLevel, "Suspeito")),
      db
        .select({ country: auditLogs.country })
        .from(auditLogs)
        .groupBy(auditLogs.country),
    ]);

    return {
      totalVisits: totalResult[0]?.count ?? 0,
      visitsToday: todayResult[0]?.count ?? 0,
      highRisk: highRiskResult[0]?.count ?? 0,
      uniqueCountries: countriesResult.length,
    };
  }),
});
