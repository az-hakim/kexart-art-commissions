import { describe, expect, it } from "vitest";
import {
  ADMIN_ROLES,
  ROLE_LABELS,
  canManageTeam,
  hasAdminAccess,
  highestRole,
  isAdminRole,
  roleLabel,
} from "./roles";

describe("isAdminRole", () => {
  it("accepts both staff roles", () => {
    expect(ADMIN_ROLES.map(isAdminRole)).toEqual([true, true]);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("super_admin")).toBe(true);
  });

  it("rejects customers, unknown values and non-strings", () => {
    expect(isAdminRole("customer")).toBe(false);
    expect(isAdminRole("owner")).toBe(false);
    expect(isAdminRole(null)).toBe(false);
    expect(isAdminRole(1)).toBe(false);
  });
});

describe("hasAdminAccess", () => {
  it("is false for users with no roles", () => {
    expect(hasAdminAccess([])).toBe(false);
    expect(hasAdminAccess(["customer"])).toBe(false);
  });

  it("is true when any role is a staff role", () => {
    expect(hasAdminAccess(["admin"])).toBe(true);
    expect(hasAdminAccess(["customer", "super_admin"])).toBe(true);
  });
});

describe("canManageTeam", () => {
  it("matches admin access", () => {
    expect(canManageTeam(["admin"])).toBe(true);
    expect(canManageTeam(["customer"])).toBe(false);
  });
});

describe("highestRole", () => {
  it("prefers super_admin, then admin, then customer", () => {
    expect(highestRole(["customer", "admin", "super_admin"])).toBe("super_admin");
    expect(highestRole(["customer", "admin"])).toBe("admin");
    expect(highestRole(["customer"])).toBe("customer");
  });

  it("returns null when nothing matches", () => {
    expect(highestRole([])).toBeNull();
    expect(highestRole(["intern"])).toBeNull();
  });
});

describe("roleLabel", () => {
  it("uses friendly labels and falls back to the raw value", () => {
    expect(roleLabel("super_admin")).toBe(ROLE_LABELS.super_admin);
    expect(roleLabel("admin")).toBe("Admin");
    expect(roleLabel("intern")).toBe("intern");
  });
});
