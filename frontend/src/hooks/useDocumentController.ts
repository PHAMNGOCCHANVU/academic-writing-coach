"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { JSONContent } from "@tiptap/core";
import { documentApi } from "@/lib/api";
import {
  createStructuredDocument,
  extractDocumentHtml,
  isStructuredDocument,
  normalizeDocumentToPages,
} from "@/lib/document-model";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

export interface UseDocumentControllerOptions {
  projectId?: string | null;
  documentTitle?: string;
  onVersionConflict?: (serverVersion: number) => void;
}

export function useDocumentController({
  projectId,
  onVersionConflict,
}: UseDocumentControllerOptions = {}) {
  const [documentJSON, setDocumentJSON] = useState<JSONContent | null>(null);
  const [documentHTML, setDocumentHTML] = useState<string>("");
  const [documentVersion, setDocumentVersion] = useState<number | undefined>(undefined);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveStatusText, setSaveStatusText] = useState<string>("Đã lưu");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [wordCount, setWordCount] = useState<number>(0);

  const latestJSONRef = useRef<JSONContent | null>(null);
  const latestHTMLRef = useRef<string>("");
  const versionRef = useRef<number | undefined>(undefined);
  const isInitialLoadDoneRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    latestJSONRef.current = documentJSON;
    latestHTMLRef.current = documentHTML;
    versionRef.current = documentVersion;
  }, [documentJSON, documentHTML, documentVersion]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Save implementation
  const saveDraft = useCallback(
    async (force = false): Promise<boolean> => {
      if (!projectId) return false;
      const currentJSON = latestJSONRef.current;
      const currentHTML = latestHTMLRef.current;

      if (!force && !isDirty && currentJSON) {
        return true;
      }

      try {
        setSaveStatus("saving");
        setSaveStatusText("Đang lưu...");

        const payload = currentJSON
          ? createStructuredDocument(normalizeDocumentToPages(currentJSON), currentHTML)
          : currentHTML;

        const response = await documentApi.save(
          projectId,
          payload,
          wordCount,
          versionRef.current
        );

        if (response?.success && response.document) {
          setDocumentVersion(response.document.version);
          versionRef.current = response.document.version;
          setIsDirty(false);
          setSaveStatus("saved");
          const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          setSaveStatusText(`Đã lưu lúc ${timeStr}`);
          return true;
        }
        return false;
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        console.warn("Save document failed:", errorMsg);

        if (errorMsg.includes("revision conflict") || errorMsg.includes("409")) {
          setSaveStatus("error");
          setSaveStatusText("Xung đột phiên bản");
          onVersionConflict?.(versionRef.current || 1);
        } else {
          setSaveStatus("error");
          setSaveStatusText("Lỗi lưu tự động");
        }
        return false;
      }
    },
    [projectId, isDirty, wordCount, onVersionConflict]
  );

  // Content change handler from editor
  const handleContentChange = useCallback(
    (json: JSONContent, html: string, words = 0) => {
      if (!isInitialLoadDoneRef.current) return;

      setDocumentJSON(json);
      setDocumentHTML(html);
      setWordCount(words);
      setIsDirty(true);
      setSaveStatus("unsaved");
      setSaveStatusText("Chưa lưu...");

      // Instant local backup
      if (projectId) {
        try {
          localStorage.setItem(`draft_doc_${projectId}`, html);
          localStorage.setItem(`draft_doc_json_${projectId}`, JSON.stringify(json));
        } catch {
          // Ignore localStorage quota limits
        }
      }

      // Debounce autosave 2000ms
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveDraft(false);
      }, 2000);
    },
    [projectId, saveDraft]
  );

  // Load document from backend or local fallback
  const loadDocument = useCallback(
    async (targetProjectId: string, fallbackHtml = "") => {
      setIsLoading(true);
      try {
        const response = await documentApi.get(targetProjectId).catch(() => null);

        if (response?.success && response.document) {
          const docData = response.document;
          setDocumentVersion(docData.version);
          versionRef.current = docData.version;
          setWordCount(docData.word_count || 0);

          if (isStructuredDocument(docData.content)) {
            const normalized = normalizeDocumentToPages(docData.content.document);
            setDocumentJSON(normalized);
            setDocumentHTML(docData.html || docData.content.html || "");
          } else {
            // Legacy content
            const html = docData.html || extractDocumentHtml(docData.content);
            setDocumentHTML(html);
            setDocumentJSON(null); // Tiptap will parse HTML and produce JSON
          }
          setSaveStatus("saved");
          setSaveStatusText("Đã lưu");
        } else {
          // Try local fallback
          let localHtml = "";
          try {
            localHtml = localStorage.getItem(`draft_doc_${targetProjectId}`) || "";
          } catch {
            // Ignore
          }

          const contentHtml = localHtml || fallbackHtml || "<p></p>";
          setDocumentHTML(contentHtml);
          setDocumentJSON(null);
          setDocumentVersion(1);
          setSaveStatus("saved");
          setSaveStatusText("Bản nháp mới");
        }
      } finally {
        setIsLoading(false);
        isInitialLoadDoneRef.current = true;
      }
    },
    []
  );

  // External replacement (e.g. from template, import, full reload, or AI Agent apply)
  const replaceDocument = useCallback(
    (newContent: JSONContent | string, newVersion?: number, isAlreadySaved = false) => {
      if (typeof newContent === "string") {
        setDocumentHTML(newContent);
        setDocumentJSON(null);
        latestHTMLRef.current = newContent;
      } else {
        const normalized = normalizeDocumentToPages(newContent);
        setDocumentJSON(normalized);
        latestJSONRef.current = normalized;
      }

      if (newVersion !== undefined && newVersion !== null) {
        setDocumentVersion(newVersion);
        versionRef.current = newVersion;
      }

      // If already saved on the server (e.g. from Agent apply), mark as clean and cancel pending autosaves
      if (isAlreadySaved) {
        setIsDirty(false);
        setSaveStatus("saved");
        setSaveStatusText("Đã cập nhật từ AI Agent");
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        if (projectId) {
          try {
            if (typeof newContent === "string") {
              localStorage.setItem(`draft_doc_${projectId}`, newContent);
            } else {
              localStorage.setItem(`draft_doc_json_${projectId}`, JSON.stringify(newContent));
            }
          } catch {
            // Ignore localStorage errors
          }
        }
        return;
      }

      setIsDirty(true);
      setSaveStatus("unsaved");
      setSaveStatusText("Chưa lưu...");

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        saveDraft(true);
      }, 2000);
    },
    [projectId, saveDraft]
  );

  return {
    documentJSON,
    documentHTML,
    documentVersion,
    setDocumentVersion,
    saveStatus,
    saveStatusText,
    isLoading,
    isDirty,
    wordCount,
    loadDocument,
    handleContentChange,
    saveDraft,
    replaceDocument,
    setSaveStatusText,
  };
}
