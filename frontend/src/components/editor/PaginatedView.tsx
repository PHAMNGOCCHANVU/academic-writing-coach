"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { type Editor } from "@tiptap/react";
import { cn } from "@/lib/utils";

interface PaginatedViewProps {
  children: React.ReactNode;
  isA4Mode: boolean;
  documentTitle?: string;
  editor?: Editor | null;
  onPageCountChange?: (current: number, total: number) => void;
}

export function PaginatedView({
  children,
  isA4Mode,
  documentTitle,
  editor,
  onPageCountChange,
}: PaginatedViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const contentLayerRef = useRef<HTMLDivElement>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);

  // Recalculate page breaks and page counts
  const calculatePagination = useCallback(() => {
    if (!isA4Mode || !contentLayerRef.current || !measureRef.current) {
      return;
    }

    const editorEl = contentLayerRef.current.querySelector(".ProseMirror") as HTMLElement | null;
    if (!editorEl) return;

    // Get exact pixel dimensions for A4 from the measurement ref
    const pageHeightPx = measureRef.current.offsetHeight || 1123; // 297mm in px (~1123px at 96 DPI)
    // Margins per NĐ 30/2020: Top 25mm, Bottom 25mm (~94.5px each)
    const topMarginPx = Math.round((25 / 297) * pageHeightPx);
    const bottomMarginPx = Math.round((25 / 297) * pageHeightPx);
    const pageGapPx = 28; // Gray space between page cards in pixels
    const printableHeight = pageHeightPx - topMarginPx - bottomMarginPx; // Content printable area per page

    // Step 1: Reset previously applied pagination margins to measure natural heights
    const childBlocks = Array.from(editorEl.children) as HTMLElement[];
    childBlocks.forEach((block) => {
      if (block.dataset.paginatedBreak) {
        block.style.marginTop = "";
        delete block.dataset.paginatedBreak;
      }
    });

    // Step 2: Traverse blocks and insert page break margins where needed
    let accumulatedContentHeight = 0;
    let pageIndex = 0;

    childBlocks.forEach((block) => {
      const blockHeight = block.offsetHeight;
      const nextAccumulated = accumulatedContentHeight + blockHeight;

      // Check if this block would exceed the printable area of the current page
      // Special rule: Headings should not be alone at page bottom (avoid orphan headings)
      const isHeading = /^H[1-6]$/i.test(block.tagName);
      const threshold = isHeading ? printableHeight - 60 : printableHeight;

      if (accumulatedContentHeight > 0 && nextAccumulated > threshold) {
        // This block needs to be pushed to the next page
        const spaceRemainingOnCurrentPage = printableHeight - accumulatedContentHeight;
        // Total push: remaining space on current page + bottom margin + page gap + top margin
        const pushDistance = spaceRemainingOnCurrentPage + bottomMarginPx + pageGapPx + topMarginPx;

        block.style.marginTop = `${Math.max(0, pushDistance)}px`;
        block.dataset.paginatedBreak = "true";

        pageIndex += 1;
        accumulatedContentHeight = blockHeight;
      } else {
        accumulatedContentHeight = nextAccumulated;
      }
    });

    const calculatedPages = Math.max(1, pageIndex + 1);
    setTotalPages(calculatedPages);
    onPageCountChange?.(currentPage, calculatedPages);
  }, [isA4Mode, currentPage, onPageCountChange]);

  // Run pagination calculation on mount, editor update, and window resize
  useEffect(() => {
    if (!isA4Mode) return;

    let timeoutId: NodeJS.Timeout;
    const debouncedCalculate = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        calculatePagination();
      }, 60);
    };

    // Calculate initially
    debouncedCalculate();

    // Listen to editor content updates
    if (editor) {
      editor.on("update", debouncedCalculate);
    }

    // Observe DOM mutations in the editor (for formatting, fonts, images, tables)
    const observer = new MutationObserver(debouncedCalculate);
    if (contentLayerRef.current) {
      observer.observe(contentLayerRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    }

    window.addEventListener("resize", debouncedCalculate);

    return () => {
      clearTimeout(timeoutId);
      if (editor) {
        editor.off("update", debouncedCalculate);
      }
      observer.disconnect();
      window.removeEventListener("resize", debouncedCalculate);
    };
  }, [isA4Mode, editor, calculatePagination]);

  // Track scroll position to update current page indicator
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isA4Mode || !measureRef.current) return;

    const handleScroll = () => {
      const pageHeightPx = measureRef.current?.offsetHeight || 1123;
      const pageGapPx = 28;
      const scrollY = container.scrollTop;
      const calculatedCurrent = Math.min(
        totalPages,
        Math.max(1, Math.floor(scrollY / (pageHeightPx + pageGapPx)) + 1)
      );
      if (calculatedCurrent !== currentPage) {
        setCurrentPage(calculatedCurrent);
        onPageCountChange?.(calculatedCurrent, totalPages);
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [isA4Mode, totalPages, currentPage, onPageCountChange]);

  // When NOT in A4 mode (fluid / full-width mode)
  if (!isA4Mode) {
    return (
      <div className="w-full flex-1 overflow-y-auto py-8 px-4 flex flex-col items-center bg-gray-50">
        <div className="w-full max-w-4xl bg-white p-6 sm:p-8 shadow-sm rounded-lg border border-gray-200">
          {documentTitle && (
            <h1 className="pt-2 pb-6 text-center text-2xl font-bold uppercase leading-snug text-gray-900 border-b border-gray-100 mb-6">
              {documentTitle}
            </h1>
          )}
          {children}
        </div>
      </div>
    );
  }

  // In Google Docs-style A4 Paginated Mode
  return (
    <div
      ref={containerRef}
      className="a4-canvas-container flex-1 overflow-y-auto"
      style={{
        backgroundColor: "#f1f3f4", // Google Docs workspace gray background
      }}
    >
      {/* Hidden calibration element to measure exact millimeter-to-pixel ratio */}
      <div
        ref={measureRef}
        aria-hidden="true"
        style={{
          width: "210mm",
          height: "297mm",
          position: "absolute",
          visibility: "hidden",
          pointerEvents: "none",
          top: -9999,
          left: -9999,
        }}
      />

      {/* Top Banner Info */}
      <div className="mb-4 text-[11px] font-medium text-gray-600 flex items-center gap-2 select-none bg-white/80 backdrop-blur-xs px-4 py-1.5 rounded-full border border-gray-200/80 shadow-2xs">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>
          Khổ A4 (210 × 297 mm) — Canh lề chuẩn NĐ 30/2020: Trái 30mm, Phải 20mm, Trên/Dưới 25mm
        </span>
        <span className="text-gray-300">•</span>
        <span className="font-semibold text-purple-700">
          Trang {currentPage} / {totalPages}
        </span>
      </div>

      {/* A4 Document Wrapper */}
      <div className="a4-page-wrapper relative">
        {/* Background Sheets (Physical Paper Cards like Google Docs) */}
        <div className="a4-page-backgrounds absolute inset-0 pointer-events-none">
          {Array.from({ length: totalPages }).map((_, index) => (
            <div
              key={`a4-page-card-${index}`}
              className="a4-page-card"
              style={{
                width: "210mm",
                height: "297mm",
                marginBottom: "28px",
                backgroundColor: "#ffffff",
                boxShadow:
                  "0 1px 3px 0 rgba(60, 64, 67, 0.15), 0 4px 8px 3px rgba(60, 64, 67, 0.08)",
                border: "1px solid #dadce0",
                borderRadius: "2px",
                position: "relative",
              }}
            >
              {/* Header on each page (within top 25mm margin) */}
              <div
                className="a4-page-header-mark"
                style={{
                  position: "absolute",
                  top: "10mm",
                  left: "30mm",
                  right: "20mm",
                  height: "12mm",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: "9pt",
                  color: "#9aa0a6",
                  fontFamily: "'Times New Roman', Times, serif",
                  borderBottom: "1px dashed #e8eaed",
                  paddingBottom: "2px",
                }}
              >
                <span className="truncate max-w-[320px] font-medium text-gray-500">
                  {documentTitle || "Học Thuật"}
                </span>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                  Academic Coach
                </span>
              </div>

              {/* Footer on each page (within bottom 25mm margin) */}
              <div
                className="a4-page-footer-mark"
                style={{
                  position: "absolute",
                  bottom: "10mm",
                  left: "30mm",
                  right: "20mm",
                  height: "12mm",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: "10pt",
                  color: "#5f6368",
                  fontFamily: "'Times New Roman', Times, serif",
                  borderTop: "1px dashed #e8eaed",
                  paddingTop: "2px",
                }}
              >
                <span className="text-[11px] text-gray-400 italic">
                  {index === 0 ? "Bản thảo học thuật" : ""}
                </span>
                <span className="font-medium text-gray-600">
                  Trang {index + 1} / {totalPages}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Content Layer (ProseMirror / Tiptap content editable directly on top) */}
        <div
          ref={contentLayerRef}
          className="a4-content-layer relative z-10"
          style={{
            width: "210mm",
            boxSizing: "border-box",
            paddingLeft: "30mm",
            paddingRight: "20mm",
            paddingTop: "25mm",
            paddingBottom: "25mm",
          }}
          onClick={(e) => {
            // If user clicks in blank margins, focus the editor
            if (e.target === contentLayerRef.current && editor) {
              editor.commands.focus("end");
            }
          }}
        >
          {documentTitle && (
            <h1 className="pt-2 pb-6 text-center text-2xl font-bold uppercase leading-snug text-gray-900 border-b border-gray-100 mb-6">
              {documentTitle}
            </h1>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
