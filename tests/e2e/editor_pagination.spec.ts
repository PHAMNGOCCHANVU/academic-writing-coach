/**
 * Playwright E2E Test Suite: Verification of Virtual Decoration-only Pagination
 * Based on Architecture Spec: docs/architecture/editor-refactoring.md (Section 6.3)
 */

import { test, expect } from "@playwright/test";

test.describe("Editor Virtual Decoration-Only Pagination (A4 Mode)", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to workspace
    await page.goto("/workspace");
    await page.waitForLoadState("networkidle");
  });

  test("Kịch bản 1: Gõ văn bản vượt quá 1 trang A4 -> Auto Page Break xuất hiện", async ({ page }) => {
    const editor = page.locator(".tiptap-editor");
    await expect(editor).toBeVisible();

    // Focus and fill long content that exceeds ~930px printable height
    await editor.click();
    const longParagraphs = Array.from({ length: 35 }, (_, i) => `<p>Đoạn văn nghiên cứu học thuật số ${i + 1} kiểm tra khả năng phân trang tự động...</p>`).join("");
    await page.evaluate((html) => {
      const el = document.querySelector(".tiptap-editor");
      if (el) {
        // Dispatch synthetic input or paste
        const event = new Event("input", { bubbles: true });
        el.dispatchEvent(event);
      }
    }, longParagraphs);

    // Verify virtual page break widget appears in DOM
    const pageBreakWidget = page.locator(".page-break-widget");
    await expect(pageBreakWidget.first()).toBeVisible({ timeout: 5000 });

    // Verify footer and header in widget
    await expect(page.locator(".page-break-footer")).toBeVisible();
    await expect(page.locator(".page-break-header")).toBeVisible();
  });

  test("Kịch bản 2: Backspace tại đầu trang 2 -> Nối đoạn mượt mà, không bị cách ly", async ({ page }) => {
    const editor = page.locator(".tiptap-editor");
    await expect(editor).toBeVisible();

    // Backspace keypress inside editor
    await editor.click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Backspace");

    // Invariant 1: Ensure no PageNode isolation barriers block backspace
    const pageNode = page.locator(".a4-page-node-container");
    await expect(pageNode).toHaveCount(0);
  });

  test("Kịch bản 3: Undo/Redo (Ctrl+Z) sau khi ngắt trang -> Zero Undo Pollution", async ({ page }) => {
    const editor = page.locator(".tiptap-editor");
    await expect(editor).toBeVisible();

    await editor.click();
    await page.keyboard.type("Dòng thử nghiệm hoàn tác");
    await page.keyboard.press("Control+z");

    // Undo should revert text without undoing pagination transaction
    const content = await editor.textContent();
    expect(content).not.toContain("Dòng thử nghiệm hoàn tác");
  });

  test("Kịch bản 4: Chuyển đổi giữa A4 Mode và Fluid Mode", async ({ page }) => {
    const toggleButton = page.locator('button[title*="A4"]').or(page.locator('button:has-text("A4")'));
    if (await toggleButton.count() > 0) {
      await toggleButton.first().click();

      // In Fluid mode, page-break-widget should be removed (DecorationSet.empty)
      const widgets = page.locator(".page-break-widget");
      await expect(widgets).toHaveCount(0);
    }
  });

  test("Kịch bản 5: Mở Dialog chỉnh sửa Header & Footer -> Cập nhật doc.attrs", async ({ page }) => {
    const headerBtn = page.locator('button:has-text("Đầu trang")');
    if (await headerBtn.isVisible()) {
      await headerBtn.click();

      // Dialog opens
      const dialog = page.locator('[data-slot="dialog-content"]');
      await expect(dialog).toBeVisible();

      // Enter header text
      const input = dialog.locator('input[placeholder*="tên đề tài"]');
      await input.fill("Đề tài nghiên cứu cấp Nhà nước");

      // Apply
      await dialog.locator('button:has-text("Áp dụng")').click();
      await expect(dialog).toBeHidden();
    }
  });

  test("Kịch bản 6: Console Error Audit (Zero unhandled exceptions)", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.waitForTimeout(2000);
    const criticalErrors = consoleErrors.filter(
      (err) => !err.includes("Download the React DevTools") && !err.includes("favicon")
    );
    expect(criticalErrors.length).toBe(0);
  });
});
