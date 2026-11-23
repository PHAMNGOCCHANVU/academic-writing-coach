const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("Next.js Config must contain /auth/login to /auth/signin redirect", () => {
  const nextConfigPath = path.resolve(__dirname, "../../frontend/next.config.ts");
  assert.ok(fs.existsSync(nextConfigPath), "next.config.ts must exist");
  const content = fs.readFileSync(nextConfigPath, "utf8");

  assert.ok(content.includes("redirects()"), "Must declare redirects function");
  assert.ok(content.includes('source: "/auth/login"'), "Must redirect from /auth/login");
  assert.ok(content.includes('destination: "/auth/signin"'), "Must redirect to /auth/signin");
  assert.ok(content.includes("permanent: true"), "Redirect must be permanent (308)");
});

test("A4 Page Styles in editor.css must use Flat Elevation (Zero Box-Shadow)", () => {
  const editorCssPath = path.resolve(__dirname, "../../frontend/src/styles/editor.css");
  assert.ok(fs.existsSync(editorCssPath), "editor.css must exist");
  const content = fs.readFileSync(editorCssPath, "utf8");

  assert.ok(content.includes("box-shadow: none;"), ".a4-page-card must have box-shadow: none for Flat Design");
  assert.ok(content.includes("border: 1px solid #e2e8f0;"), ".a4-page-card must have single-pixel subtle border #e2e8f0");
});

test("Landing Page must not use purple-to-pink gradient on heading", () => {
  const landingPath = path.resolve(__dirname, "../../frontend/src/app/page.tsx");
  assert.ok(fs.existsSync(landingPath), "page.tsx must exist");
  const content = fs.readFileSync(landingPath, "utf8");

  assert.ok(
    !content.includes("from-purple-600 to-pink-500"),
    "Landing page heading must eliminate purple-to-pink gradient for Minimalism"
  );
  assert.ok(
    !content.includes("animate-ping"),
    "Landing page must eliminate distracting ping animation"
  );
});
