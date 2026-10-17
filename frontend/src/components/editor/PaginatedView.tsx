"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { type Editor } from "@tiptap/react";
import { cn } from "@/lib/utils";

interface PaginatedViewProps {
  children: React.ReactNode;
  isA4Mode: boolean;
  documentTitle?: string;
  editor?: Editor | null;
  pageInfo?: { current: number; total: number };
  onPageCountChange?: (current: number, total: number) => void;
}

export function PaginatedView({
  children,
  isA4Mode,
  documentTitle,
  editor,
  pageInfo,
  onPageCountChange,
}: PaginatedViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const onPageCountChangeRef = useRef(onPageCountChange);
  onPageCountChangeRef.current = onPageCountChange;

  const totalPages = pageInfo?.total || 1;
  const activeCurrentPage = pageInfo?.current || currentPage;

  // Sync document title and A4 mode to editor storage for PageNodeView
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.commands.setPageOptions({
      documentTitle: documentTitle || "Bản thảo học thuật",
      isA4Mode,
      totalPages,
    });
  }, [editor, documentTitle, isA4Mode, totalPages]);

  // Track scroll position to update current page indicator
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isA4Mode) return;

    const handleScroll = () => {
      const pageElements = container.querySelectorAll(".a4-page-node-container");
      if (pageElements.length === 0) return;

      const containerTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      const viewCenter = containerTop + containerHeight / 3;

      let detectedPage = 1;
      pageElements.forEach((el, index) => {
        const htmlEl = el as HTMLElement;
        if (htmlEl.offsetTop <= viewCenter) {
          detectedPage = index + 1;
        }
      });

      if (detectedPage !== activeCurrentPage) {
        setCurrentPage(detectedPage);
        onPageCountChangeRef.current?.(detectedPage, totalPages);
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [isA4Mode, activeCurrentPage, totalPages]);

  // Fluid / Pageless Mode
  if (!isA4Mode) {
    return (
      <div className="w-full flex-1 overflow-y-auto py-8 px-4 flex flex-col items-center bg-gray-50/80">
        <div className="w-full max-w-4xl bg-white p-6 sm:p-10 shadow-sm rounded-xl border border-gray-200">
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

  // Google Docs-style A4 Paginated Mode with Single-Instance Page Container
  return (
    <div
      ref={containerRef}
      className="a4-canvas-container flex-1 overflow-y-auto flex flex-col items-center py-6 px-4"
      style={{
        backgroundColor: "#f1f3f4",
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
      <div className="mb-4 text-[11px] font-medium text-gray-600 flex items-center gap-2 select-none bg-white/90 backdrop-blur-xs px-4 py-1.5 rounded-full border border-gray-200/80 shadow-2xs">
        <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>
          Khổ A4 (210 × 297 mm) — Canh lề chuẩn NĐ 30/2020: Trái 30mm, Phải 20mm, Trên/Dưới 20mm
        </span>
        <span className="text-gray-300">•</span>
        <span className="font-semibold text-purple-700">
          Trang {activeCurrentPage} / {totalPages}
        </span>
      </div>

      {/* Document Content Canvas - Each PageNode renders as an isolated A4 Sheet */}
      <div
        className="a4-document-canvas w-full flex flex-col items-center"
        onClick={(e) => {
          // If clicking in empty space outside pages, focus editor
          if (e.target === e.currentTarget && editor) {
            editor.commands.focus();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
