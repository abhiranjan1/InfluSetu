import type { Role } from "@influsetu/db";

/** Shape attached to `request.user` once a JWT has been validated. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  agencyId: string | null;
}
