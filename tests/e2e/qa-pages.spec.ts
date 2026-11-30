import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = "miguel.armijo.n@gmail.com";
const ADMIN_PASS = "ParcelaSSCC2026!";

async function loginAsAdmin(page: any) {
  await page.goto("/login");
  await page.getByLabel(/correo/i).fill(ADMIN_EMAIL);
  await page.locator("#password").fill(ADMIN_PASS);
  await page.getByRole("button", { name: /ingresar/i }).click();
  await page.waitForURL(/\/(reservar|mis-reservas|familia|admin)/, { timeout: 15000 });
}

// === PUBLIC PAGES ===

test("Home page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Reserva tu día/i)).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("link", { name: /Hacer una reserva/i })).toBeVisible();
});

test("Login page loads", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel(/correo/i)).toBeVisible();
  await expect(page.locator("#password")).toBeVisible();
});

test("Register page loads", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByLabel(/correo/i).first()).toBeVisible({ timeout: 10000 });
});

// === AUTHENTICATED PAGES (Socio) ===

test("Reservar page loads after login", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/reservar");
  await expect(page.getByText(/Reserva de Parcela/i)).toBeVisible({ timeout: 10000 });
});

test("Mis reservas page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/mis-reservas");
  await expect(page.getByRole("heading", { name: /Mis Reservas/i })).toBeVisible({ timeout: 10000 });
});

test("Familia page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/familia");
  await expect(page.getByText(/Familia/i).first()).toBeVisible({ timeout: 10000 });
});

test("Perfil page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/perfil/);
});

// === ADMIN PAGES ===

test("Admin dashboard loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Panel de Administración/i })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Estado de servicios/i)).toBeVisible();
});

test("Admin reservas page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/reservas");
  await expect(page.getByText(/Reservas/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin familias page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/familias");
  await expect(page.getByText(/Familias/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin usuarios page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/usuarios");
  await expect(page.getByText(/Usuarios/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin multas page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/multas");
  await expect(page.getByText(/Multas/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin espacios page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/espacios");
  await expect(page.getByText(/Espacios/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin bloqueos page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/bloqueos");
  await expect(page.getByRole("heading", { name: /Fechas bloq/i })).toBeVisible({ timeout: 10000 });
});

test("Admin configuracion page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/configuracion");
  await expect(page.getByText(/Configuración/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin auditoria page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/auditoria");
  await expect(page.getByText(/Auditoría/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin calendario page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/calendario");
  await expect(page.getByText(/Calendario/i).first()).toBeVisible({ timeout: 10000 });
});

test("Admin espera page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/espera");
  await expect(page).toHaveURL(/espera/);
});

test("Admin integrantes page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/integrantes");
  await expect(page).toHaveURL(/integrantes/);
});

test("Admin notificaciones page loads", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/notificaciones");
  await expect(page).toHaveURL(/notificaciones/);
});

// === QR VALIDATION ===

test("QR validation page loads for invalid token", async ({ page }) => {
  await page.goto("/validar/token-inexistente-123");
  await expect(page.getByText(/inválido|no válido|error/i)).toBeVisible({ timeout: 10000 });
});