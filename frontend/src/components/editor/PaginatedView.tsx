"use client";

import React, { useEffect, useRef, useState } from "react";
import { type Editor } from "@tiptap/react";

interface PaginatedViewProps {
  children: React.ReactNode;
  documentTitle?: string;
  editor?: Editor | null;
  pageInfo?: { current: number; total: number };
  onPageCountChange?: (current: number, total: number) => void;
}

export function PaginatedView({
  children,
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

  // Track scroll position to update current page indicator based on page breaks in view
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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
  }, [totalPages, currentPage]);

  // Google Docs-style A4 Paginated Mode with Single-Instance Page Container
  return (
    <div
      ref={containerRef}
      className="a4-canvas-container flex-1 overflow-y-auto flex flex-col items-center py-6 px-4 bg-slate-100/60"
    >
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
