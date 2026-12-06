const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");

const ROOT = path.resolve(__dirname, "../..");
const frontendRequire = createRequire(path.join(ROOT, "frontend/package.json"));
const ts = frontendRequire("typescript");
const { EditorState, TextSelection } = frontendRequire("@tiptap/pm/state");
const { Schema } = frontendRequire("@tiptap/pm/model");

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function loadTsModule(relPath, mocks = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const localRequire = (specifier) => {
    if (mocks[specifier]) return mocks[specifier];
    if (specifier.startsWith(".")) {
      const resolvedTs = path.resolve(path.dirname(fullPath), specifier + ".ts");
      if (fs.existsSync(resolvedTs)) {
        return loadTsModule(path.relative(ROOT, resolvedTs), mocks);
      }
    }
    return frontendRequire(specifier);
  };

  const fn = new Function("require", "module", "exports", transpiled);
  fn(localRequire, mod, mod.exports);
  return mod.exports;
}

const testSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    heading: { group: "block", content: "inline*", attrs: { level: { default: 1 } } },
    text: { group: "inline" },
  },
  marks: {},
});

test("PaginationPlugin: initializes A4 mode and responds to setMeta mode toggle without polluting history", () => {
  const { createPaginationPlugin, paginationPluginKey } = loadTsModule(
    "frontend/src/components/editor/pagination/PaginationPlugin.ts"
  );

  const plugin = createPaginationPlugin({}, { isA4Mode: true });
  let state = EditorState.create({
    schema: testSchema,
    doc: testSchema.node("doc", null, [
      testSchema.node("paragraph", null, [testSchema.text("Đoạn văn kiểm thử phân trang")]),
    ]),
    plugins: [plugin],
  });

  const initState = paginationPluginKey.getState(state);
  assert.equal(initState.isA4Mode, true);
  assert.equal(initState.totalPages, 1);

  const tr = state.tr.setMeta(paginationPluginKey, { isA4Mode: false });
  tr.setMeta("addToHistory", false);
  state = state.apply(tr);

  const updatedState = paginationPluginKey.getState(state);
  assert.equal(updatedState.isA4Mode, false);
});

test("TiptapEditor: must dispatch paginationPluginKey meta when isA4Mode prop changes", () => {
  const tiptapSrc = readSrc("frontend/src/components/editor/TiptapEditor.tsx");
  assert.match(
    tiptapSrc,
    /paginationPluginKey/,
    "TiptapEditor.tsx phải import và dispatch setMeta(paginationPluginKey, { isA4Mode }) khi prop isA4Mode thay đổi"
  );
});

test("TiptapEditor: must guard props sync useEffect against echoing onUpdate back into setContent", () => {
  const tiptapSrc = readSrc("frontend/src/components/editor/TiptapEditor.tsx");
  const hasEchoGuard =
    /lastEmitted|isInternalUpdate|skipNextSync/i.test(tiptapSrc);
  assert.equal(
    hasEchoGuard,
    true,
    "TiptapEditor.tsx cần cờ/ref chặn echo từ onUpdate để không gọi setContent() làm nhảy con trỏ khi đang gõ"
  );
});

test("useDocumentController: replaceDocument(html) must clear stale latestJSONRef", () => {
  const controllerSrc = readSrc("frontend/src/hooks/useDocumentController.ts");
  const replaceBlock = controllerSrc.slice(
    controllerSrc.indexOf("const replaceDocument"),
    controllerSrc.indexOf("return {", controllerSrc.indexOf("const replaceDocument"))
  );
  assert.match(
    replaceBlock,
    /latestJSONRef\.current\s*=\s*null/,
    "replaceDocument(string) phải xóa latestJSONRef.current = null để saveDraft() không lưu JSON cũ"
  );
});

test("useDocumentController: loadDocument must restore draft_doc_json_${projectId} on API fallback", () => {
  const controllerSrc = readSrc("frontend/src/hooks/useDocumentController.ts");
  const loadBlock = controllerSrc.slice(
    controllerSrc.indexOf("const loadDocument"),
    controllerSrc.indexOf("const replaceDocument")
  );
  assert.match(
    loadBlock,
    /draft_doc_json_/,
    "loadDocument() phải đọc cả draft_doc_json_${targetProjectId} khi API fallback"
  );
});

test("useDocumentController: must reset isInitialLoadDoneRef when projectId changes", () => {
  const controllerSrc = readSrc("frontend/src/hooks/useDocumentController.ts");
  assert.match(
    controllerSrc,
    /isInitialLoadDoneRef\.current\s*=\s*false/,
    "useDocumentController phải reset isInitialLoadDoneRef.current = false khi đổi projectId"
  );
});

test("WorkspacePage: wordCount passed to handleContentChange must be computed from incoming html, not stale state", () => {
  const workspaceSrc = readSrc("frontend/src/app/workspace/page.tsx");
  const match = workspaceSrc.match(/onDocumentChange=\{\(document,\s*html\)\s*=>\s*\{[\s\S]{0,250}\}\}/);
  assert.ok(match, "Không tìm thấy callback onDocumentChange trong workspace/page.tsx");
  assert.doesNotMatch(
    match[0],
    /handleContentChange\(document,\s*html,\s*wordCount\)/,
    "workspace/page.tsx đang truyền wordCount từ state cũ (trễ 1 nhịp) vào handleContentChange"
  );
});

test("E2E editor_pagination.spec.ts: Scenario 1 must insert real text into editor instead of synthetic input event", () => {
  const e2eSrc = readSrc("tests/e2e/editor_pagination.spec.ts");
  assert.doesNotMatch(
    e2eSrc,
    /new Event\(["']input["']/,
    "editor_pagination.spec.ts không được chỉ dispatch synthetic input event mà không chèn text thật vào ProseMirror"
  );
});
