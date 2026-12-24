import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../../prisma/prisma.service";
import { REQUIRE_PLAN_KEY, meetsPlan, type PlanTier } from "../decorators/require-plan.decorator";
import type { AuthenticatedUser } from "../types/authenticated-user";

@Injectable()
export class PlanGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPlan = this.reflector.getAllAndOverride<PlanTier | undefined>(REQUIRE_PLAN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPlan) return true; // no @RequirePlan on this route

    const request = context.switchToHttp().getRequest();
    const user: AuthenticatedUser | undefined = request.user;
    if (!user?.agencyId) {
      throw new ForbiddenException("This feature requires an agency account with a plan.");
    }

    const subscription = await this.prisma.client.subscription.findUnique({ where: { agencyId: user.agencyId } });
    const currentPlan = (subscription?.plan ?? "FREE") as PlanTier;

    if (!meetsPlan(currentPlan, requiredPlan)) {
      throw new ForbiddenException(
        `This feature needs the ${requiredPlan.replaceAll("_", " ").toLowerCase()} plan or higher — you're currently on ${currentPlan.replaceAll("_", " ").toLowerCase()}.`,
      );
    }

    return true;
  }
}
