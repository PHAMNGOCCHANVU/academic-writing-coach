import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { type Editor } from "@tiptap/react";

export const PAGINATION_PLUGIN_KEY = new PluginKey("paginationDispatcher");

interface PaginationOptions {
  onPageCountChange?: (currentPage: number, totalPages: number) => void;
  getPrintableHeightPx?: () => number;
}

/**
 * Ensures all top-level page nodes in transaction have sequential 1-based page numbers.
 */
export function reindexPageNumbers(tr: Transaction): boolean {
  let modified = false;
  let pageIndex = 1;

  tr.doc.forEach((node, pos) => {
    if (node.type.name === "page") {
      if (node.attrs.pageNumber !== pageIndex) {
        tr.setNodeMarkup(pos, undefined, {
          ...node.attrs,
          pageNumber: pageIndex,
        });
        modified = true;
      }
      pageIndex++;
    }
  });

  return modified;
}

/**
 * Pure Layout Pagination Dispatcher for Single-Instance PageNode Architecture.
 * Inspects rendered DOM inside each PageNode and dispatches clean ProseMirror transactions
 * when blocks overflow their printable page boundary.
 */
export function createPaginationPlugin(editor: Editor, options?: PaginationOptions) {
  let isRunning = false;
  let rafId: number | null = null;
  let lastReportedTotal = -1;

  const runDispatcher = () => {
    if (isRunning) return;
    if (!editor || editor.isDestroyed) return;

    const editorDom = editor.view.dom;
    if (!editorDom) return;

    const { state, view } = editor;
    const hasPages = state.doc.childCount > 0 && state.doc.child(0).type.name === "page";
    if (!hasPages) return;

    // Check if A4 mode is active
    const pageStorage = (editor.storage as any)?.page;
    const isA4Mode = pageStorage?.pageOptions?.isA4Mode !== false;
    if (!isA4Mode) return;

    isRunning = true;

    let didDispatch = false;

    try {
      const pageElements = editorDom.querySelectorAll(".a4-page-node-container");
      if (pageElements.length === 0) return;

      const totalPageNodes = state.doc.childCount;

      // Update total pages in storage if changed
      if (pageStorage?.pageOptions) {
        pageStorage.pageOptions.totalPages = totalPageNodes;
      }
      if (lastReportedTotal !== totalPageNodes) {
        lastReportedTotal = totalPageNodes;
        options?.onPageCountChange?.(1, totalPageNodes);
      }

      // Inspect each page for vertical overflow
      for (let pIdx = 0; pIdx < pageElements.length; pIdx++) {
        const pageEl = pageElements[pIdx] as HTMLElement;
        const contentEl = pageEl.querySelector(".a4-page-content") as HTMLElement | null;
        if (!contentEl) continue;

        const wrapperEl = pageEl.querySelector(".a4-page-content-wrapper") as HTMLElement | null;
        const targetPrintableHeight = wrapperEl?.clientHeight || options?.getPrintableHeightPx?.() || 830;

        // NodeViewContent might render an internal content wrapper div
        const blocksContainer =
          contentEl.children.length === 1 &&
          contentEl.firstElementChild?.tagName === "DIV" &&
          (contentEl.firstElementChild.children.length > 1 || (state.doc.child(pIdx)?.childCount ?? 0) > 1)
            ? (contentEl.firstElementChild as HTMLElement)
            : contentEl;

        const contentHeight = Math.max(blocksContainer.scrollHeight, contentEl.scrollHeight);

        // Check if content exceeds printable height (small 5px buffer)
        if (contentHeight > targetPrintableHeight + 5) {
          const childBlocks = Array.from(blocksContainer.children) as HTMLElement[];
          let overflowChildIndex = -1;

          for (let i = 0; i < childBlocks.length; i++) {
            const block = childBlocks[i];
            const style = window.getComputedStyle(block);
            const marginBottom = parseFloat(style.marginBottom) || 0;
            const bottom = block.offsetTop + block.offsetHeight + marginBottom;
            if (bottom > targetPrintableHeight && i > 0) {
              overflowChildIndex = i;
              break;
            }
          }

          if (overflowChildIndex === -1 && childBlocks.length > 1) {
            overflowChildIndex = childBlocks.length - 1;
          }

          if (overflowChildIndex > 0) {
            // Find ProseMirror positions for page pIdx
            let currentPos = 0;
            let targetPagePos = -1;
            let targetPageNode: any = null;

            for (let i = 0; i < state.doc.childCount; i++) {
              const child = state.doc.child(i);
              if (i === pIdx) {
                targetPagePos = currentPos;
                targetPageNode = child;
                break;
              }
              currentPos += child.nodeSize;
            }

            if (targetPagePos >= 0 && targetPageNode) {
              const nodesToKeep: any[] = [];
              const nodesToMove: any[] = [];

              for (let i = 0; i < targetPageNode.childCount; i++) {
                if (i < overflowChildIndex) {
                  nodesToKeep.push(targetPageNode.child(i));
                } else {
                  nodesToMove.push(targetPageNode.child(i));
                }
              }

              if (nodesToMove.length > 0) {
                const tr = state.tr;
                tr.setMeta(PAGINATION_PLUGIN_KEY, true);
                tr.setMeta("addToHistory", false);

                // Update current page with nodesToKeep
                const updatedCurrentPage = targetPageNode.type.create(
                  targetPageNode.attrs,
                  nodesToKeep
                );
                tr.replaceWith(targetPagePos, targetPagePos + targetPageNode.nodeSize, updatedCurrentPage);

                const hasNextPage = pIdx + 1 < state.doc.childCount;
                if (hasNextPage) {
                  const nextNode = state.doc.child(pIdx + 1);
                  const nextPos = targetPagePos + updatedCurrentPage.nodeSize;
                  const nextNodes: any[] = [...nodesToMove];
                  for (let i = 0; i < nextNode.childCount; i++) {
                    nextNodes.push(nextNode.child(i));
                  }
                  const updatedNextPage = nextNode.type.create(
                    { ...nextNode.attrs, pageNumber: pIdx + 2 },
                    nextNodes
                  );
                  tr.replaceWith(nextPos, nextPos + nextNode.nodeSize, updatedNextPage);
                } else {
                  // Create new page node
                  const newPageNode = targetPageNode.type.create(
                    {
                      pageNumber: pIdx + 2,
                      headerText: targetPageNode.attrs.headerText,
                      footerText: targetPageNode.attrs.footerText,
                    },
                    nodesToMove
                  );
                  tr.insert(targetPagePos + updatedCurrentPage.nodeSize, newPageNode);
                }

                reindexPageNumbers(tr);

                if (pageStorage?.pageOptions) {
                  pageStorage.pageOptions.totalPages = tr.doc.childCount;
                }
                if (lastReportedTotal !== tr.doc.childCount) {
                  lastReportedTotal = tr.doc.childCount;
                  options?.onPageCountChange?.(1, tr.doc.childCount);
                }

                didDispatch = true;
                view.dispatch(tr);
                break; // Handled 1 overflow; subsequent frame will balance further pages
              }
            }
          }
        }
      }
    } catch (e) {
      console.error("[PAGINATION] Error in runDispatcher:", e);
    } finally {
      isRunning = false;
      if (didDispatch) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(() => {
          runDispatcher();
        });
      }
    }
  };

  return new Plugin({
    key: PAGINATION_PLUGIN_KEY,

    view(editorView) {
      rafId = window.requestAnimationFrame(() => {
        runDispatcher();
      });

      return {
        update(view) {
          if (isRunning) return;

          if (rafId) {
            cancelAnimationFrame(rafId);
          }
          rafId = window.requestAnimationFrame(() => {
            runDispatcher();
          });
        },
        destroy() {
          if (rafId) {
            cancelAnimationFrame(rafId);
          }
        },
      };
    },
  });
}
