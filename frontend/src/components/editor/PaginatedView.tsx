"use client";

import React, { useEffect, useRef, useState } from "react";
import { type Editor } from "@tiptap/react";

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
  const [currentPage, setCurrentPage] = useState(1);
  const onPageCountChangeRef = useRef(onPageCountChange);

  useEffect(() => {
    onPageCountChangeRef.current = onPageCountChange;
  }, [onPageCountChange]);

  const totalPages = pageInfo?.total || 1;
  const activeCurrentPage = pageInfo?.current ?? currentPage;

  // Track scroll position to update current page indicator based on page breaks in view
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isA4Mode) return;

    const handleScroll = () => {
      const containerRect = container.getBoundingClientRect();
      const breakWidgets = container.querySelectorAll<HTMLElement>(".page-break-widget");

      let currentScrolledPage = 1;
      for (const widget of Array.from(breakWidgets)) {
        const rect = widget.getBoundingClientRect();
        // If widget has scrolled past the top half of the visible viewport
        if (rect.top <= containerRect.top + containerRect.height / 3) {
          const pageNum = parseInt(widget.getAttribute("data-page-number") || "1", 10);
          currentScrolledPage = pageNum + 1;
        }
      }

      currentScrolledPage = Math.min(Math.max(1, currentScrolledPage), totalPages);
      if (currentScrolledPage !== currentPage) {
        setCurrentPage(currentScrolledPage);
        onPageCountChangeRef.current?.(currentScrolledPage, totalPages);
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [isA4Mode, totalPages, currentPage]);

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
      className="a4-canvas-container flex-1 overflow-y-auto flex flex-col items-center py-6 px-4 bg-slate-100/60"
    >
      {/* Top Banner Info */}
      <div className="mb-4 text-xs font-medium text-slate-600 flex items-center gap-2 select-none bg-white px-3 py-1 rounded-md border border-slate-200 shadow-none">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span>
          Khổ A4 (210 × 297 mm) — Căn lề chuẩn NĐ 30/2020
        </span>
        <span className="text-slate-300">•</span>
        <span className="font-semibold text-slate-900">
          Trang {activeCurrentPage} / {totalPages}
        </span>
      </div>

      {/* Document Content Canvas - Flat AST with virtual Decoration breaks */}
      <div
        className="a4-document-canvas w-full flex flex-col items-center"
        onClick={(e) => {
          // If clicking in empty space outside pages, focus editor
          if (e.target === e.currentTarget && editor) {
            editor.commands.focus();
          }
        }}
      >
        <div
          className="a4-page-card"
          style={{
            minHeight: totalPages > 1
              ? `calc(${totalPages} * 297mm + ${(totalPages - 1) * 28}px)`
              : "297mm",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
