import { describe, expect, it } from "vitest";
import { assertTenantAccess, AuthError, signSessionToken, verifySessionToken } from "@/lib/auth";
import { validateUploadFile } from "@/services/storage.service";

describe("Security, RBAC & Validation", () => {
  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      id: "user_1",
      email: "tenant.a@skybuilding.local",
      fullName: "Demo Tenant A",
      role: "TENANT",
      preferredLanguage: "en",
      themePreference: "dark",
      tenantId: "tenant_a",
      staffId: null,
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.id).toBe("user_1");
    expect(decoded?.role).toBe("TENANT");
    expect(decoded?.tenantId).toBe("tenant_a");
  });

  it("blocks IDOR: tenant cannot access another tenant's records", () => {
    const tenantA = {
      id: "user_1",
      email: "tenant.a@skybuilding.local",
      fullName: "Demo Tenant A",
      role: "TENANT" as const,
      preferredLanguage: "en",
      themePreference: "dark",
      tenantId: "tenant_a",
      staffId: null,
    };
    expect(() => assertTenantAccess(tenantA, "tenant_a")).not.toThrow();
    expect(() => assertTenantAccess(tenantA, "tenant_b")).toThrow(AuthError);
  });

  it("rejects invalid upload mime types and oversized files", () => {
    expect(() => validateUploadFile("application/x-msdownload", 1024)).toThrow(
      /unsupported file type/i
    );
    expect(() => validateUploadFile("application/pdf", 20 * 1024 * 1024)).toThrow(
      /file size/i
    );
    expect(() => validateUploadFile("application/pdf", 2048)).not.toThrow();
  });
});
