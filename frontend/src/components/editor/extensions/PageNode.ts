import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { PageNodeView } from "./PageNodeView";

export interface PageOptions {
  documentTitle?: string;
  totalPages?: number;
  isA4Mode?: boolean;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    page: {
      setPageOptions: (options: Partial<PageOptions>) => ReturnType;
    };
  }
}

export const PageNode = Node.create({
  name: "page",
  content: "block+",
  defining: true,
  isolating: true,
  draggable: false,
  selectable: false,

  addStorage() {
    return {
      pageOptions: {
        documentTitle: "",
        totalPages: 1,
        isA4Mode: true,
      } as PageOptions,
    };
  },

  addAttributes() {
    return {
      pageNumber: {
        default: 1,
        parseHTML: (element) => {
          const val = element.getAttribute("data-page-number");
          return val ? parseInt(val, 10) : 1;
        },
        renderHTML: (attributes) => ({
          "data-page-number": attributes.pageNumber,
        }),
      },
      headerText: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-header-text") || "",
        renderHTML: (attributes) => {
          if (!attributes.headerText) return {};
          return { "data-header-text": attributes.headerText };
        },
      },
      footerText: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-footer-text") || "",
        renderHTML: (attributes) => {
          if (!attributes.footerText) return {};
          return { "data-footer-text": attributes.footerText };
        },
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="page"]',
      },
      {
        tag: "div.a4-page-node-container",
      },
      {
        tag: "div.a4-page-card",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-type": "page" }), 0];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PageNodeView);
  },

  addCommands() {
    return {
      setPageOptions:
        (options: Partial<PageOptions>) =>
        ({ editor, tr }) => {
          const storage = (editor.storage as Record<string, any>).page as { pageOptions: PageOptions };
          if (storage) {
            const current = storage.pageOptions || {};
            const isTitleSame = options.documentTitle === undefined || options.documentTitle === current.documentTitle;
            const isTotalSame = options.totalPages === undefined || options.totalPages === current.totalPages;
            const isModeSame = options.isA4Mode === undefined || options.isA4Mode === current.isA4Mode;

            if (isTitleSame && isTotalSame && isModeSame) {
              return false; // No changes, skip transaction dispatch
            }

            storage.pageOptions = {
              ...storage.pageOptions,
              ...options,
            };
          }
          tr.setMeta("pageOptionsUpdated", true);
          return true;
        },
    };
  },
});
