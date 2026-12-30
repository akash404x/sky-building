async function checkRoute(url: string, cookie = "", expectedStatuses = [200]) {
  const res = await fetch(url, {
    headers: cookie ? { Cookie: cookie } : undefined,
    redirect: "manual",
  });
  if (!expectedStatuses.includes(res.status)) {
    throw new Error(`FAIL ${url}: expected ${expectedStatuses.join("/")} got ${res.status}`);
  }
  return res;
}

async function login(email: string, password: string): Promise<string> {
  const res = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (res.status !== 200) {
    throw new Error(`Login failed for ${email}: ${res.status}`);
  }
  const setCookie = res.headers.get("set-cookie") ?? "";
  const match = setCookie.match(/sb_session=[^;]+/);
  if (!match) throw new Error(`No sb_session cookie returned for ${email}`);
  return match[0];
}

async function main() {
  const base = "http://localhost:3000";

  // 1. Public & Health
  const healthRes = await checkRoute(`${base}/api/health`);
  const health = await healthRes.json();
  if (health.database !== "connected") throw new Error("DB not connected in /api/health");

  for (const p of ["/", "/about", "/building", "/facilities", "/gallery", "/available-rooms", "/contact", "/login", "/privacy", "/terms"]) {
    await checkRoute(`${base}${p}`);
  }
  const homeHtml = await (await fetch(`${base}/`)).text();
  if (homeHtml.includes("Demo Tenant A")) {
    throw new Error("Privacy leak: private tenant name found on public homepage!");
  }

  // 2. Admin E2E
  const adminCookie = await login("admin@skybuilding.local", "Admin@123");
  for (const p of [
    "/admin/dashboard",
    "/admin/buildings",
    "/admin/floors",
    "/admin/rooms",
    "/admin/tenants",
    "/admin/meters",
    "/admin/readings",
    "/admin/billing",
    "/admin/payments",
    "/admin/receipts",
    "/admin/deposits",
    "/admin/expenses",
    "/admin/reports",
    "/admin/audit",
    "/admin/messages",
    "/admin/announcements",
    "/admin/complaints",
    "/admin/documents",
    "/admin/visitors",
    "/admin/calendar",
    "/admin/staff",
    "/admin/activity",
    "/admin/backups",
    "/admin/system-health",
    "/admin/settings",
  ]) {
    await checkRoute(`${base}${p}`, adminCookie);
  }
  const csvRes = await checkRoute(`${base}/api/reports/export?type=bills&format=csv`, adminCookie);
  const csvText = await csvRes.text();
  if (!csvText.includes("Bill ID")) throw new Error("CSV export missing header");

  // 3. Tenant A E2E + RBAC
  const tenantCookie = await login("tenant.a@skybuilding.local", "Tenant@123");
  for (const p of [
    "/tenant/dashboard",
    "/tenant/current-bill",
    "/tenant/my-room",
    "/tenant/electricity",
    "/tenant/payments",
    "/tenant/receipts",
    "/tenant/deposit",
    "/tenant/messages",
    "/tenant/complaints",
    "/tenant/notices",
    "/tenant/documents",
    "/tenant/visitors",
    "/tenant/profile",
  ]) {
    await checkRoute(`${base}${p}`, tenantCookie);
  }
  // Tenant blocked from admin
  await checkRoute(`${base}/admin/dashboard`, tenantCookie, [307]);
  await checkRoute(`${base}/api/reports/export?type=bills&format=csv`, tenantCookie, [403]);

  // 4. Staff E2E + RBAC
  const staffCookie = await login("staff@skybuilding.local", "Staff@123");
  for (const p of ["/staff/dashboard", "/staff/readings", "/staff/tasks", "/staff/profile"]) {
    await checkRoute(`${base}${p}`, staffCookie);
  }
  await checkRoute(`${base}/admin/billing`, staffCookie, [307]);
  await checkRoute(`${base}/api/reports/export?type=bills&format=csv`, staffCookie, [403]);

  console.log("[e2e-verify] ALL 45+ LIVE ROUTE & RBAC CHECKS PASSED!");
}

main().catch((err) => {
  console.error("[e2e-verify] FAILED:", err);
  process.exit(1);
});
