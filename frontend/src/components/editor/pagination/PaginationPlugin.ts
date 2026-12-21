import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Editor } from "@tiptap/core";
import {
  getBlockOuterHeightPx,
  getCrossPageJumpPx,
  getPrintableHeightPx,
  resolvePageSetup,
  type PageSetupConfig,
} from "./measureUtils";
import { createPageBreakWidget } from "./pageBreakWidget";

export interface PaginationPluginState {
  decorations: DecorationSet;
  totalPages: number;
  currentPage: number;
}

export interface PaginationPluginOptions {
  onPageCountChange?: (current: number, total: number) => void;
}

interface PageBreakEntry {
  pos: number;
  spacerHeight: number;
  isManual: boolean;
}

export const paginationPluginKey = new PluginKey<PaginationPluginState>("paginationPlugin");

function syncPageSetupCssVars(editorDom: HTMLElement, pageSetup?: PageSetupConfig | null) {
  const resolved = resolvePageSetup(pageSetup);
  const stack = editorDom.closest(".a4-pages-stack") as HTMLElement | null;
  const target = stack || editorDom;
  target.style.setProperty("--a4-margin-top", `${resolved.marginTop}mm`);
  target.style.setProperty("--a4-margin-bottom", `${resolved.marginBottom}mm`);
  target.style.setProperty("--a4-margin-left", `${resolved.marginLeft}mm`);
  target.style.setProperty("--a4-margin-right", `${resolved.marginRight}mm`);
}

export function createPaginationPlugin(
  _editor: Editor,
  options: PaginationPluginOptions = {}
): Plugin {
  let isMeasuring = false;
  let rafId: number | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let lastSignature = "";
  let fontsReadyCancelled = false;

  return new Plugin<PaginationPluginState>({
    key: paginationPluginKey,

    state: {
      init(): PaginationPluginState {
        return {
          decorations: DecorationSet.empty,
          totalPages: 1,
          currentPage: 1,
        };
      },

      apply(tr, pluginState): PaginationPluginState {
        const meta = tr.getMeta(paginationPluginKey);
        if (meta) {
          return {
            ...pluginState,
            ...meta,
          };
        }

        // Phase 1 (Sync): Map old decorations against changes in the document
        if (tr.docChanged && pluginState.decorations !== DecorationSet.empty) {
          const mappedDecorations = pluginState.decorations.map(tr.mapping, tr.doc);
          return {
            ...pluginState,
            decorations: mappedDecorations,
          };
        }

        return pluginState;
      },
    },

    props: {
      decorations(state: EditorState) {
        return paginationPluginKey.getState(state)?.decorations ?? DecorationSet.empty;
      },
    },

    view(editorView: EditorView) {
      // Single-frame rAF scheduling (no 80ms debounce lag!)
      const scheduleRepaginate = () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
        }
        rafId = requestAnimationFrame(() => {
          rafId = null;
          recalculatePagination(editorView);
        });
      };

      const handleMediaLoad = () => {
        scheduleRepaginate();
      };

      const recalculatePagination = (view: EditorView) => {
        if (!view || !view.dom || isMeasuring) return;
        const dom = view.dom;
        if (!dom.isConnected) return;

        isMeasuring = true;

        try {
          const doc = view.state.doc;
          const docAttrs = doc.attrs as {
            pageSetup?: PageSetupConfig;
          };

          syncPageSetupCssVars(dom, docAttrs?.pageSetup);

          const printableHeight = getPrintableHeightPx(docAttrs?.pageSetup);
          const crossPageJump = getCrossPageJumpPx(docAttrs?.pageSetup);

          const editorBox = dom.getBoundingClientRect();
          if (editorBox.height === 0 || editorBox.width === 0) {
            return;
          }

          // Accumulate pure block heights (completely independent of spacer DOM offsets)
          const breaks: PageBreakEntry[] = [];
          let usedHeight = 0;

          doc.forEach((childNode, offset) => {
            const childPos = offset;

            // Manual page break node forces a new page immediately
            if (childNode.type.name === "pageBreak") {
              if (childPos > 0) {
                const remainingInPage = Math.max(0, printableHeight - usedHeight);
                breaks.push({
                  pos: childPos,
                  spacerHeight: remainingInPage + crossPageJump,
                  isManual: true,
                });
              }
              usedHeight = 0;
              return;
            }

            const domNode = view.nodeDOM(childPos);
            if (!domNode) return;
            const el = (
              domNode instanceof HTMLElement ? domNode : (domNode as Node).parentElement
            ) as HTMLElement | null;
            if (!el) return;

            const blockHeight = getBlockOuterHeightPx(el);
            if (blockHeight === 0) return;

            // Safe top-level block boundary break
            if (usedHeight > 0 && usedHeight + blockHeight > printableHeight && childPos > 0) {
              const remainingInPage = Math.max(0, printableHeight - usedHeight);
              breaks.push({
                pos: childPos,
                spacerHeight: remainingInPage + crossPageJump,
                isManual: false,
              });
              usedHeight = blockHeight;
            } else {
              usedHeight += blockHeight;
            }
          });

          // If the final page (or a single tall paragraph) exceeds printableHeight,
          // ensure Layer 1 draws enough A4 sheets to cover all content cleanly.
          const extraPagesForTallBlock =
            usedHeight > printableHeight
              ? Math.ceil(usedHeight / printableHeight) - 1
              : 0;
          const totalPages = Math.max(1, breaks.length + 1 + extraPagesForTallBlock);

          const resolvedSetup = resolvePageSetup(docAttrs?.pageSetup);
          const signature = JSON.stringify({
            breaks: breaks.map((b) => [b.pos, Math.round(b.spacerHeight), b.isManual ? 1 : 0]),
            totalPages,
            setup: resolvedSetup,
          });

          // Guard against redundant dispatches / ResizeObserver feedback loops
          if (signature === lastSignature) {
            return;
          }
          lastSignature = signature;

          // Update heights in-place on existing spacer DOM nodes when possible
          // so ProseMirror reuses them smoothly without destroying/remounting.
          const widgets: Decoration[] = breaks.map((brk, index) => {
            const pageNumber = index + 1;
            const spacer = Math.max(0, Math.round(brk.spacerHeight));
            const existingEl = dom.querySelector<HTMLElement>(
              `.page-break-spacer-only[data-page-number="${pageNumber}"]`
            );
            if (existingEl) {
              existingEl.style.height = `${spacer}px`;
            }

            return Decoration.widget(
              brk.pos,
              () =>
                createPageBreakWidget({
                  pageNumber,
                  spacerHeight: spacer,
                }),
              {
                side: -1,
                // Stable key WITHOUT spacerHeight so DOM node is never destroyed on typing
                key: `page-break-${pageNumber}`,
              }
            );
          });

          const newDecoSet = DecorationSet.create(doc, widgets);

          // Phase 2 Dispatch: send metadata transaction with addToHistory: false
          const currentState = paginationPluginKey.getState(view.state);
          const nextCurrentPage = Math.min(currentState?.currentPage ?? 1, totalPages);

          const tr = view.state.tr.setMeta(paginationPluginKey, {
            decorations: newDecoSet,
            totalPages,
            currentPage: nextCurrentPage,
          });
          tr.setMeta("addToHistory", false);
          view.dispatch(tr);

          options.onPageCountChange?.(nextCurrentPage, totalPages);
        } catch (err) {
          console.warn("Pagination computation error:", err);
        } finally {
          isMeasuring = false;
        }
      };

      // Initial measurement after mount
      scheduleRepaginate();

      // Re-measure once web fonts finish loading so line heights are accurate
      if (typeof document !== "undefined" && document.fonts?.ready) {
        document.fonts.ready
          .then(() => {
            if (!fontsReadyCancelled && editorView.dom?.isConnected) {
              scheduleRepaginate();
            }
          })
          .catch(() => {
            // Ignore font loading errors
          });
      }

      // Listen for image load events inside the editor (capture phase)
      editorView.dom.addEventListener("load", handleMediaLoad, true);

      // Observe width/container resize on the editor wrapper
      if (typeof ResizeObserver !== "undefined" && editorView.dom) {
        resizeObserver = new ResizeObserver(() => {
          scheduleRepaginate();
        });
        resizeObserver.observe(editorView.dom);
      }

      return {
        update(view, prevState) {
          const docChanged = !prevState.doc.eq(view.state.doc);
          const attrsChanged =
            JSON.stringify(prevState.doc.attrs) !== JSON.stringify(view.state.doc.attrs);
          if (docChanged || attrsChanged) {
            scheduleRepaginate();
          }
        },

        destroy() {
          fontsReadyCancelled = true;
          editorView.dom?.removeEventListener("load", handleMediaLoad, true);
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          if (resizeObserver) {
            resizeObserver.disconnect();
            resizeObserver = null;
          }
        },
      };
    },
  });
}
