import { test, expect } from "@playwright/test";
import { collectErrors, findOverflow } from "./helpers.mjs";

test("home shows categories from the server and a category opens its items", async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto("index.html", { waitUntil: "networkidle" });

  const cards = page.locator("#category-grid > a.card");
  await expect(cards.first()).toBeVisible();
  const categoryName = (await cards.first().locator(".card-title").textContent()).trim();

  await cards.first().click();

  await expect(page).toHaveURL(/items\.html\?category=/);
  await expect(page.locator("#items-title")).toHaveText(categoryName);
  await expect(page.locator("#item-grid > *").first()).toBeVisible();
  expect(await findOverflow(page), "overflow on the category items").toEqual([]);

  expect(errors, "errors during the flow").toEqual([]);
});

test("district page lists all 25 Seoul districts and saves only after confirmation", async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto("district.html", { waitUntil: "networkidle" });

  const rows = page.locator("#district-list > li");
  const confirm = page.locator("#confirm-district");
  await expect(rows).toHaveCount(25);
  expect(await findOverflow(page), "overflow on the district list").toEqual([]);

  // 처음 들어오면 고른 자치구가 없으므로 확정할 수 없다
  await expect(confirm).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator("#district-status")).toHaveText("Please select your district.");

  // 고르면 선택 표시만 바뀌고, 저장하거나 이동하지 않는다
  const first = rows.first();
  const firstName = (await first.locator(".grow").textContent()).trim();
  await first.getByRole("button", { name: "Select" }).click();
  await expect(page).toHaveURL(/district\.html/);
  await expect(first).toHaveClass(/is-selected/);
  await expect(first.getByRole("button", { name: "Select" })).toHaveAttribute("aria-pressed", "true");
  await expect(confirm).toHaveAttribute("aria-disabled", "false");
  expect(await page.evaluate(() => localStorage.getItem("bingo.district"))).toBeNull();

  // 확정하지 않고 떠나면 저장된 자치구가 없다
  await page.goto("index.html", { waitUntil: "networkidle" });
  await expect(page.locator(".district-bar span")).toHaveText("District: Not selected");

  // 다시 들어가 고르고 확정하면 저장하고 홈으로 이동한다. 상단 바에 고른 자치구가 보여야 한다
  await page.goto("district.html", { waitUntil: "networkidle" });
  await rows.first().getByRole("button", { name: "Select" }).click();
  await confirm.click();
  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator(".district-bar span")).toHaveText(`District: ${firstName}`);
  // 홈의 카테고리 요청이 끝나기 전에 이동하면 요청이 끊겨 에러로 잡히므로 기다린다
  await page.waitForLoadState("networkidle");

  // 다시 들어가면 저장된 자치구가 선택된 상태로 보여야 한다
  await page.goto("district.html", { waitUntil: "networkidle" });
  await expect(page.locator("#district-status")).toHaveText(`Current district: ${firstName}`);
  await expect(rows.first()).toHaveClass(/is-selected/);
  await expect(confirm).toHaveAttribute("aria-disabled", "false");

  // 다른 자치구를 골라도 확정하기 전에는 저장된 자치구가 유지된다
  const second = rows.nth(1);
  const secondName = (await second.locator(".grow").textContent()).trim();
  await second.getByRole("button", { name: "Select" }).click();
  await expect(page).toHaveURL(/district\.html/);
  await expect(second).toHaveClass(/is-selected/);
  await expect(rows.first()).not.toHaveClass(/is-selected/);
  await page.goto("index.html", { waitUntil: "networkidle" });
  await expect(page.locator(".district-bar span")).toHaveText(`District: ${firstName}`);

  // 변경한 뒤 확정하면 새 자치구로 바뀐다
  await page.goto("district.html", { waitUntil: "networkidle" });
  await rows.nth(1).getByRole("button", { name: "Select" }).click();
  await confirm.click();
  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator(".district-bar span")).toHaveText(`District: ${secondName}`);
  await page.waitForLoadState("networkidle");

  expect(errors, "errors during the flow").toEqual([]);
});