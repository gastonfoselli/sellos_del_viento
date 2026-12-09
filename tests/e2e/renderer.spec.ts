import { expect, test, type Page } from "@playwright/test";

function captureRuntimeErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  return errors;
}

test("inicia la escena con selección automática", async ({ page }) => {
  const runtimeErrors = captureRuntimeErrors(page);

  await page.goto("./");

  await expect(page.locator("body")).toHaveAttribute(
    "data-renderer-ready",
    "true",
    { timeout: 30_000 },
  );
  await expect(page.getByRole("heading", { name: "Sellos del Viento" })).toBeVisible();
  await expect(page.locator("[data-role='backend']")).toHaveText(
    /^(WebGPU|WebGL 2)$/,
  );
  await expect(page.locator("[data-role='fps']")).not.toHaveText("—", {
    timeout: 5_000,
  });
  await expect(page.locator("canvas")).toBeVisible();
  expect(runtimeErrors).toEqual([]);
});

test("fuerza el backend WebGL 2 mediante la URL", async ({ page }) => {
  const runtimeErrors = captureRuntimeErrors(page);

  await page.goto("./?renderer=webgl");

  await expect(page.locator("body")).toHaveAttribute(
    "data-renderer-ready",
    "true",
    { timeout: 30_000 },
  );
  await expect(page.locator("[data-role='backend']")).toHaveText("WebGL 2");
  await expect(page.getByText("WebGL 2 forzado", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Probar selección automática" }),
  ).toBeVisible();
  expect(runtimeErrors).toEqual([]);
});

test("mantiene el HUD dentro de un viewport angosto", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("./?renderer=webgl");

  await expect(page.locator("body")).toHaveAttribute(
    "data-renderer-ready",
    "true",
    { timeout: 30_000 },
  );

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  const hudBox = await page.locator(".technical-hud").boundingBox();

  expect(hasHorizontalOverflow).toBe(false);
  expect(hudBox).not.toBeNull();
  expect(hudBox?.x).toBeGreaterThanOrEqual(0);
  expect((hudBox?.x ?? 0) + (hudBox?.width ?? 0)).toBeLessThanOrEqual(375);
});
