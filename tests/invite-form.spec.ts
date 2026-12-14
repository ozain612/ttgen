import { test, expect } from "@playwright/test";

test("Other subject uses an inline input, trims, and excludes system/fixed subjects", async ({
  page,
}) => {
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.message());
    d.dismiss();
  });

  await page.goto("/dev/invite");

  const subjectSelect = page.getByRole("combobox").nth(2);
  await expect(subjectSelect.locator("option").first()).toHaveText("Select subject...");
  await expect(subjectSelect.locator("option").first()).toBeDisabled();
  expect(await subjectSelect.locator("option").allTextContents()).toEqual([
    "Select subject...",
    "English",
    "Other…",
  ]);

  await subjectSelect.selectOption("__other__");
  const otherInput = page.getByPlaceholder("Subject name");
  await expect(otherInput).toBeVisible();

  // Empty name does not add a row.
  await page.getByRole("button", { name: "+ Add row" }).click();
  await expect(page.getByText("No rows yet.")).toBeVisible();

  await otherInput.fill("  New   Subject  ");
  await page.getByRole("button", { name: "+ Add row" }).click();
  await expect(page.getByRole("cell", { name: "New Subject" })).toBeVisible();

  // Adding the same normalised name again is ignored.
  await otherInput.fill("New Subject");
  await page.getByRole("button", { name: "+ Add row" }).click();
  await expect(page.getByRole("cell", { name: "New Subject" })).toHaveCount(1);

  // Fixed availability cells are locked and labelled.
  await expect(page.locator(".avail td.fixed")).toHaveText("CCA");

  expect(dialogs).toEqual([]);
});

test("Pending list flags a near-duplicate subject name", async ({ page }) => {
  await page.goto("/dev/invite");
  await expect(
    page.getByText(/Subject near-duplicate: english already exists/)
  ).toBeVisible();
});
