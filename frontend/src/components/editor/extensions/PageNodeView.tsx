"use client";

import React from "react";
import { NodeViewWrapper, NodeViewContent, type NodeViewProps } from "@tiptap/react";
import { cn } from "@/lib/utils";

export const PageNodeView: React.FC<NodeViewProps> = (props) => {
  const { node, editor } = props;
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  React.useEffect(() => {
    if (!editor) return;
    const handleTx = () => forceUpdate();
    editor.on("transaction", handleTx);
    return () => {
      editor.off("transaction", handleTx);
    };
  }, [editor]);

  const pageNumber = node.attrs.pageNumber || 1;
  const headerText = node.attrs.headerText || "";
  const footerText = node.attrs.footerText || "";

  // Check if editor has custom options or title passed via storage/editorProps
  const pageStorage = (editor?.storage as any)?.page?.pageOptions;

  const documentTitle =
    pageStorage?.documentTitle ||
    headerText ||
    "Bản thảo học thuật";

  const totalPages = pageStorage?.totalPages || pageNumber;
  const isA4Mode = pageStorage?.isA4Mode !== false;

  if (!isA4Mode) {
    return (
      <NodeViewWrapper className="fluid-page-wrapper w-full">
        <NodeViewContent className="fluid-page-content w-full focus:outline-none" />
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      className="a4-page-node-container relative select-text"
      data-page-number={pageNumber}
      style={{
        margin: "0 auto 28px auto",
      }}
    >
      <div
        className={cn(
          "a4-page-card relative bg-white transition-shadow duration-200",
          "shadow-[0_1px_3px_rgba(60,64,67,0.15),0_4px_8px_rgba(60,64,67,0.1)]",
          "hover:shadow-[0_2px_6px_rgba(60,64,67,0.2),0_8px_16px_rgba(60,64,67,0.15)]",
          "print:shadow-none print:m-0 print:border-none"
        )}
        style={{
          width: "210mm",
          height: "297mm",
          maxHeight: "297mm",
          boxSizing: "border-box",
          paddingLeft: "30mm",
          paddingRight: "20mm",
          paddingTop: "20mm",
          paddingBottom: "20mm",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          overflow: "hidden",
          fontFamily: "'Times New Roman', Times, serif",
        }}
      >
        {/* Header Region - Physically isolated from main content */}
        <header
          className="a4-page-header select-none shrink-0"
          contentEditable={false}
          style={{
            height: "12mm",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "9pt",
            color: "#80868b",
            borderBottom: "1px dashed #e8eaed",
            paddingBottom: "4px",
            marginBottom: "6mm",
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          <span className="truncate max-w-[340px] font-medium text-gray-500">
            {documentTitle}
          </span>
          <span className="text-[10px] text-gray-400 uppercase tracking-wider font-sans">
            Academic Writing Coach
          </span>
        </header>

        {/* Content Region - Bounded between Header and Footer, cannot bleed */}
        <main
          className="a4-page-content-wrapper flex-1 relative overflow-hidden"
          onScroll={(e) => {
            if (e.currentTarget.scrollTop !== 0) {
              e.currentTarget.scrollTop = 0;
            }
          }}
          style={{
            height: "220mm",
            maxHeight: "220mm",
            position: "relative",
          }}
        >
          <NodeViewContent
            className="a4-page-content relative focus:outline-none"
            style={{
              minHeight: "220mm",
              position: "relative",
            }}
          />
        </main>

        {/* Footer Region - Physically isolated from main content */}
        <footer
          className="a4-page-footer select-none shrink-0"
          contentEditable={false}
          style={{
            height: "12mm",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "10pt",
            color: "#5f6368",
            borderTop: "1px dashed #e8eaed",
            paddingTop: "4px",
            marginTop: "6mm",
            userSelect: "none",
            pointerEvents: "none",
          }}
        >
          <span className="text-[11px] text-gray-400 italic">
            {pageNumber === 1 ? "Bản thảo nghiên cứu" : ""}
          </span>
          <span className="font-medium text-gray-600 font-sans text-xs">
            Trang {pageNumber} / {totalPages}
          </span>
        </footer>
      </div>
    </NodeViewWrapper>
  );
};
