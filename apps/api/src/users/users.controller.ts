import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../common/types/authenticated-user";

@Controller("users")
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  /** Any authenticated role can read their own profile. */
  @Get("me")
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  /** Example of an admin-only route, exercised by the Phase 1 RBAC Definition of Done. */
  @Roles("SUPER_ADMIN")
  @Get("admin-only")
  adminOnly() {
    return { ok: true };
  }
}
