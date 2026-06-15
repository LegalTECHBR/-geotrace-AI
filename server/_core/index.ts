import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

function extractIp(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  if (Array.isArray(forwarded)) return forwarded[0].split(",")[0].trim();
  return req.socket.remoteAddress || "0.0.0.0";
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Request Client Hints from browsers (device model, platform version)
  app.use((req, res, next) => {
    res.setHeader("Accept-CH", "Sec-CH-UA-Model, Sec-CH-UA-Platform-Version, Sec-CH-UA-Full-Version-List");
    next();
  });

  // GeoTrace tracking endpoint
  app.post("/api/track", async (req, res) => {
    try {
      const { processVisitorTracking } = await import("../services/trackingService");
      const ip = extractIp(req);
      const result = await processVisitorTracking({
        ip,
        userAgent: req.headers["user-agent"] || null,
        language: req.headers["accept-language"]?.split(",")[0] || null,
        referrer: req.headers["referer"] || null,
        timezone: req.body?.timezone || null,
        screenResolution: req.body?.screenResolution || null,
        pageUrl: req.body?.pageUrl || null,
        // GPS from Geolocation API (client-side)
        gpsLatitude: req.body?.gpsLatitude ?? null,
        gpsLongitude: req.body?.gpsLongitude ?? null,
        gpsAccuracy: req.body?.gpsAccuracy ?? null,
        // Client Hints (device model)
        deviceModel: req.headers["sec-ch-ua-model"] as string || req.body?.deviceModel || null,
        platformVersion: req.headers["sec-ch-ua-platform-version"] as string || null,
      });
      res.status(200).json(result);
    } catch (error) {
      console.error("[/api/track] Error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
  // Photo upload endpoint (requires explicit user consent via browser camera permission)
  app.post("/api/upload-photo", async (req, res) => {
    try {
      const { imageBase64, auditLogId } = req.body;

      if (!imageBase64 || !auditLogId) {
        return res.status(400).json({ error: "Missing imageBase64 or auditLogId" });
      }

      // Validate base64 format
      const matches = imageBase64.match(/^data:image\/(jpeg|png|webp);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ error: "Invalid image format. Expected base64 JPEG/PNG/WebP" });
      }

      const mimeType = `image/${matches[1]}` as string;
      const base64Data = matches[2];
      const buffer = Buffer.from(base64Data, "base64");

      // Limit file size to 2MB
      if (buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: "Image too large. Max 2MB." });
      }

      // Upload to S3
      const { storagePut } = await import("../storage");
      const fileKey = `audit-photos/${auditLogId}.${matches[1]}`;
      const { url } = await storagePut(fileKey, buffer, mimeType);

      // Update audit log with photo URL
      const { getDb } = await import("../db");
      const { auditLogs } = await import("../../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (db) {
        await db.update(auditLogs).set({ photoUrl: url }).where(eq(auditLogs.id, Number(auditLogId)));
      }

      res.status(200).json({ success: true, photoUrl: url });
    } catch (error) {
      console.error("[/api/upload-photo] Error:", error);
      res.status(500).json({ error: "Failed to upload photo" });
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
