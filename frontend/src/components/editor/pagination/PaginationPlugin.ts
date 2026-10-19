import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Editor } from "@tiptap/core";
import { getPrintableHeightPx, type PageSetupConfig } from "./measureUtils";
import { createPageBreakWidget } from "./pageBreakWidget";

export interface PaginationPluginState {
  decorations: DecorationSet;
  totalPages: number;
  currentPage: number;
  isA4Mode: boolean;
}

export interface PaginationPluginOptions {
  onPageCountChange?: (current: number, total: number) => void;
  isA4Mode?: boolean;
}

export const paginationPluginKey = new PluginKey<PaginationPluginState>("paginationPlugin");

export function createPaginationPlugin(
  editor: Editor,
  options: PaginationPluginOptions = {}
): Plugin {
  let isMeasuring = false;
  let rafId: number | null = null;
  let debounceTimeoutId: NodeJS.Timeout | null = null;
  let resizeObserver: ResizeObserver | null = null;

  return new Plugin<PaginationPluginState>({
    key: paginationPluginKey,

    state: {
      init(): PaginationPluginState {
        return {
          decorations: DecorationSet.empty,
          totalPages: 1,
          currentPage: 1,
          isA4Mode: options.isA4Mode ?? true,
        };
      },

      apply(tr, pluginState): PaginationPluginState {
        // Meta-based state update (from asynchronous Phase 2 measurement)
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
      const scheduleRepaginate = (immediate = false) => {
        if (debounceTimeoutId) {
          clearTimeout(debounceTimeoutId);
          debounceTimeoutId = null;
        }

        const run = () => {
          if (rafId) {
            cancelAnimationFrame(rafId);
          }
          rafId = requestAnimationFrame(() => {
            recalculatePagination(editorView);
          });
        };

        if (immediate) {
          run();
        } else {
          // Debounce 80ms while typing to keep 60 FPS typing performance
          debounceTimeoutId = setTimeout(run, 80);
        }
      };

      const recalculatePagination = (view: EditorView) => {
        if (!view || !view.dom || isMeasuring) return;
        const dom = view.dom;
        if (!dom.isConnected) return;

        const currentState = paginationPluginKey.getState(view.state);
        const isA4 = currentState?.isA4Mode ?? true;

        // If fluid mode, clear decorations immediately
        if (!isA4) {
          if (currentState && currentState.decorations !== DecorationSet.empty) {
            const tr = view.state.tr.setMeta(paginationPluginKey, {
              decorations: DecorationSet.empty,
              totalPages: 1,
              currentPage: 1,
            });
            tr.setMeta("addToHistory", false);
            view.dispatch(tr);
            options.onPageCountChange?.(1, 1);
          }
          return;
        }

        isMeasuring = true;

        try {
          const doc = view.state.doc;
          const docAttrs = doc.attrs as {
            headerLeft?: string;
            headerRight?: string;
            footerLeft?: string;
            footerRight?: string;
            pageSetup?: PageSetupConfig;
          };

          const printableHeight = getPrintableHeightPx(docAttrs?.pageSetup);
          const headerLeft = docAttrs?.headerLeft || "";
          const headerRight = docAttrs?.headerRight || "Academic Writing Coach";
          const footerLeft = docAttrs?.footerLeft || "Bản thảo nghiên cứu";
          const footerRight = docAttrs?.footerRight || "";

          const editorBox = dom.getBoundingClientRect();
          if (editorBox.height === 0 || editorBox.width === 0) {
            return;
          }

          const breakPositions: number[] = [];
          let currentBaseY = editorBox.top;
          let currentTargetBottomY = currentBaseY + printableHeight;

          // Traverse top-level blocks to calculate page boundaries
          doc.forEach((childNode, offset) => {
            const childPos = offset;
            const domNode = view.nodeDOM(childPos);

            if (!domNode) return;
            const el = (domNode instanceof HTMLElement ? domNode : (domNode as Node).parentElement) as HTMLElement | null;
            if (!el) return;

            const rect = el.getBoundingClientRect();
            if (rect.height === 0) return;

            // Check if this block overflows the current page
            if (rect.bottom > currentTargetBottomY) {
              const remainingSpace = currentTargetBottomY - rect.top;

              // If block is a line-splittable paragraph/heading and has enough text to split
              if (
                (childNode.type.name === "paragraph" || childNode.type.name === "heading") &&
                remainingSpace > 40 &&
                rect.height > 60
              ) {
                try {
                  const targetCoord = {
                    left: editorBox.left + Math.min(100, editorBox.width / 2),
                    top: currentTargetBottomY - 10,
                  };
                  const splitResult = view.posAtCoords(targetCoord);

                  if (
                    splitResult &&
                    splitResult.pos > childPos &&
                    splitResult.pos < childPos + childNode.nodeSize - 1
                  ) {
                    breakPositions.push(splitResult.pos);
                    currentBaseY = currentTargetBottomY;
                    currentTargetBottomY = currentBaseY + printableHeight;
                    return;
                  }
                } catch {
                  // Fall back to breaking before the block
                }
              }

              // Default: Break before this block if it doesn't fit on the current page
              if (childPos > 0) {
                breakPositions.push(childPos);
                currentBaseY = rect.top;
                currentTargetBottomY = currentBaseY + printableHeight;
              }
            }
          });

          // Build DecorationSet with widgets
          const totalPages = Math.max(1, breakPositions.length + 1);
          const widgets: Decoration[] = [];

          breakPositions.forEach((pos, index) => {
            const pageNumber = index + 1;
            const widget = Decoration.widget(
              pos,
              () =>
                createPageBreakWidget({
                  pageNumber,
                  totalPages,
                  headerLeft,
                  headerRight,
                  footerLeft,
                  footerRight,
                }),
              {
                side: -1,
                key: `page-break-${pageNumber}-${totalPages}`,
              }
            );
            widgets.push(widget);
          });

          const newDecoSet = DecorationSet.create(doc, widgets);

          // Phase 2 Dispatch: send metadata transaction with addToHistory: false
          const tr = view.state.tr.setMeta(paginationPluginKey, {
            decorations: newDecoSet,
            totalPages,
            currentPage: 1,
          });
          tr.setMeta("addToHistory", false);
          view.dispatch(tr);

          options.onPageCountChange?.(1, totalPages);
        } catch (err) {
          console.warn("Pagination computation error:", err);
        } finally {
          isMeasuring = false;
        }
      };

      // Initial measurement after mount
      scheduleRepaginate(true);

      // Observe DOM resize on editor
      if (typeof ResizeObserver !== "undefined" && editorView.dom) {
        resizeObserver = new ResizeObserver(() => {
          scheduleRepaginate(false);
        });
        resizeObserver.observe(editorView.dom);
      }

      return {
        update(view, prevState) {
          // Trigger Phase 2 remeasurement if document changed or mode switched
          const prevPluginState = paginationPluginKey.getState(prevState);
          const currentPluginState = paginationPluginKey.getState(view.state);

          const docChanged = !prevState.doc.eq(view.state.doc);
          const modeChanged = prevPluginState?.isA4Mode !== currentPluginState?.isA4Mode;

          if (docChanged || modeChanged) {
            scheduleRepaginate(false);
          }
        },

        destroy() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          if (debounceTimeoutId) {
            clearTimeout(debounceTimeoutId);
            debounceTimeoutId = null;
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
