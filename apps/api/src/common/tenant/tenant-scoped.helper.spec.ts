import { ForbiddenException } from "@nestjs/common";
import { assertAgencyScope, agencyScopeWhere } from "./tenant-scoped.helper";
import type { AuthenticatedUser } from "../types/authenticated-user";

function user(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return { id: "u1", email: "a@example.com", role: "AGENCY", agencyId: "agency-a", ...overrides };
}

describe("tenant isolation", () => {
  it("allows a user to access their own agency's resource", () => {
    expect(() => assertAgencyScope(user(), "agency-a")).not.toThrow();
  });

  it("blocks Agency A from reading Agency B's resource", () => {
    expect(() => assertAgencyScope(user({ agencyId: "agency-a" }), "agency-b")).toThrow(ForbiddenException);
  });

  it("lets Super Admin cross tenants", () => {
    expect(() => assertAgencyScope(user({ role: "SUPER_ADMIN", agencyId: null }), "agency-b")).not.toThrow();
  });

  it("builds a where-clause that scopes a non-admin to their own agency only", () => {
    expect(agencyScopeWhere(user({ agencyId: "agency-a" }))).toEqual({ agencyId: "agency-a" });
  });

  it("builds an empty where-clause for Super Admin (no scoping)", () => {
    expect(agencyScopeWhere(user({ role: "SUPER_ADMIN", agencyId: null }))).toEqual({});
  });
});
