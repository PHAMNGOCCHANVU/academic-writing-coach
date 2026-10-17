import type { JSONContent } from "@tiptap/core";

export const DOCUMENT_SCHEMA_VERSION = 1;

export type StructuredDocument = {
  format: "tiptap-json";
  schema_version: number;
  document: JSONContent;
  html?: string;
};

export function isStructuredDocument(value: unknown): value is StructuredDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.format === "tiptap-json" &&
    candidate.schema_version === DOCUMENT_SCHEMA_VERSION &&
    !!candidate.document &&
    typeof candidate.document === "object"
  );
}

export function extractDocumentHtml(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.html === "string") return candidate.html;
  if (isStructuredDocument(candidate) && typeof candidate.html === "string") {
    return candidate.html;
  }
  return "";
}

export function createStructuredDocument(
  document: JSONContent,
  html: string
): StructuredDocument {
  return {
    format: "tiptap-json",
    schema_version: DOCUMENT_SCHEMA_VERSION,
    document,
    html,
  };
}

export type PageNodeAttrs = {
  pageNumber: number;
  headerText?: string;
  footerText?: string;
};

/**
 * Normalizes a Tiptap document so that top-level blocks are always contained in `page` nodes.
 * Automatically wraps legacy unpaginated content into Page 1.
 */
export function normalizeDocumentToPages(doc?: JSONContent | null): JSONContent {
  if (!doc || typeof doc !== "object") {
    return {
      type: "doc",
      content: [
        {
          type: "page",
          attrs: { pageNumber: 1 },
          content: [{ type: "paragraph" }],
        },
      ],
    };
  }

  const rawContent = Array.isArray(doc.content) ? doc.content : [];
  if (rawContent.length === 0) {
    return {
      ...doc,
      type: "doc",
      content: [
        {
          type: "page",
          attrs: { pageNumber: 1 },
          content: [{ type: "paragraph" }],
        },
      ],
    };
  }

  const hasPageNodes = rawContent.some((node) => node.type === "page");
  if (hasPageNodes) {
    const pages: JSONContent[] = [];
    let orphanBuffer: JSONContent[] = [];

    for (const node of rawContent) {
      if (node.type === "page") {
        if (orphanBuffer.length > 0) {
          if (pages.length > 0) {
            pages[pages.length - 1].content = [
              ...(pages[pages.length - 1].content || []),
              ...orphanBuffer,
            ];
          } else {
            pages.push({
              type: "page",
              attrs: { pageNumber: 1 },
              content: orphanBuffer,
            });
          }
          orphanBuffer = [];
        }
        pages.push({
          ...node,
          content: Array.isArray(node.content) && node.content.length > 0 ? node.content : [{ type: "paragraph" }],
        });
      } else {
        orphanBuffer.push(node);
      }
    }

    if (orphanBuffer.length > 0) {
      if (pages.length > 0) {
        pages[pages.length - 1].content = [
          ...(pages[pages.length - 1].content || []),
          ...orphanBuffer,
        ];
      } else {
        pages.push({
          type: "page",
          attrs: { pageNumber: 1 },
          content: orphanBuffer,
        });
      }
    }

    pages.forEach((page, idx) => {
      page.attrs = {
        ...(page.attrs || {}),
        pageNumber: idx + 1,
      };
    });

    return {
      ...doc,
      type: "doc",
      content: pages,
    };
  }

  return {
    ...doc,
    type: "doc",
    content: [
      {
        type: "page",
        attrs: { pageNumber: 1 },
        content: rawContent,
      },
    ],
  };
}

/**
 * Extracts and flattens all content from page nodes into root level content.
 * Useful for exporting clean plain HTML or for Fluid mode.
 */
export function unwrapPageNodes(doc?: JSONContent | null): JSONContent {
  if (!doc || !Array.isArray(doc.content)) {
    return doc || { type: "doc", content: [] };
  }

  const flattened: JSONContent[] = [];
  for (const node of doc.content) {
    if (node.type === "page" && Array.isArray(node.content)) {
      flattened.push(...node.content);
    } else {
      flattened.push(node);
    }
  }

  return {
    ...doc,
    type: "doc",
    content: flattened,
  };
}

