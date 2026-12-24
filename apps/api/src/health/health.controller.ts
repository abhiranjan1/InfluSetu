import { Controller, Get, HttpCode, HttpStatus } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Unauthenticated liveness/readiness probe for deployment platforms (Render, Railway, a
 * Kubernetes readinessProbe, etc.) that need a cheap endpoint to poll before routing traffic.
 * Deliberately skips the global rate limiter — a health check is expected to be polled far more
 * often than a real client would ever hit any other route, and throttling it would make the
 * platform think the app is unhealthy exactly when it's being checked the most.
 */
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async check() {
    let database: "ok" | "unreachable" = "ok";
    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
    } catch {
      database = "unreachable";
    }
    return {
      status: database === "ok" ? "ok" : "degraded",
      database,
      timestamp: new Date().toISOString(),
    };
  }
}
