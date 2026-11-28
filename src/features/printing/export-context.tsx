"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getInstitutionSettings } from "@/features/settings-system/api";
import type { InstitutionSettings } from "@/features/settings-system/types";
import { downloadCsv } from "./csv";
import { downloadPdf } from "./pdf";
import type { ExportTable, PageExportHandlers } from "./types";
import { downloadXlsx } from "./xlsx";

type ExportContextValue = {
  register: (handlers: PageExportHandlers) => void;
  unregister: () => void;
  print: () => void;
  exportPdf: () => Promise<void>;
  exportExcel: () => void;
  exportCsv: () => void;
  busy: boolean;
  message: "nothing" | "pdfError" | "exportError" | null;
  clearMessage: () => void;
};

const ExportContext = createContext<ExportContextValue | null>(null);

export function PageExportProvider({ children }: { children: ReactNode }) {
  const handlersRef = useRef<PageExportHandlers>({});
  const [institution, setInstitution] = useState<InstitutionSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<"nothing" | "pdfError" | "exportError" | null>(null);

  useEffect(() => {
    let active = true;
    getInstitutionSettings()
      .then((row) => {
        if (active) setInstitution(row);
      })
      .catch(() => {
        /* letterhead optional */
      });
    return () => {
      active = false;
    };
  }, []);

  const register = useCallback((handlers: PageExportHandlers) => {
    handlersRef.current = handlers;
  }, []);

  const unregister = useCallback(() => {
    handlersRef.current = {};
  }, []);

  const resolveTable = useCallback((): ExportTable | null => {
    return handlersRef.current.getTable?.() ?? null;
  }, []);

  const print = useCallback(() => {
    if (handlersRef.current.print) {
      handlersRef.current.print();
      return;
    }
    window.print();
  }, []);

  const exportCsv = useCallback(() => {
    const table = resolveTable();
    if (!table) {
      setMessage(handlersRef.current.hasError?.() ? "exportError" : "nothing");
      return;
    }
    downloadCsv(table);
  }, [resolveTable]);

  const exportExcel = useCallback(() => {
    const table = resolveTable();
    if (!table) {
      setMessage(handlersRef.current.hasError?.() ? "exportError" : "nothing");
      return;
    }
    downloadXlsx(table);
  }, [resolveTable]);

  const exportPdf = useCallback(async () => {
    const table = resolveTable();
    if (!table) {
      setMessage(handlersRef.current.hasError?.() ? "exportError" : "nothing");
      return;
    }
    setBusy(true);
    try {
      await downloadPdf(table, institution);
    } catch {
      setMessage("pdfError");
    } finally {
      setBusy(false);
    }
  }, [institution, resolveTable]);

  const value = useMemo(
    () => ({
      register,
      unregister,
      print,
      exportPdf,
      exportExcel,
      exportCsv,
      busy,
      message,
      clearMessage: () => setMessage(null),
    }),
    [busy, exportCsv, exportExcel, exportPdf, message, print, register, unregister],
  );

  return <ExportContext.Provider value={value}>{children}</ExportContext.Provider>;
}

export function usePageExport() {
  const ctx = useContext(ExportContext);
  if (!ctx) throw new Error("usePageExport requires PageExportProvider");
  return ctx;
}

export function useRegisterPageExport(
  getTable: () => ExportTable | null,
  printFn?: () => void,
  hasError?: () => boolean,
) {
  const { register, unregister } = usePageExport();
  const getTableRef = useRef(getTable);
  const hasErrorRef = useRef(hasError);

  useEffect(() => {
    getTableRef.current = getTable;
    hasErrorRef.current = hasError;
  });

  useEffect(() => {
    register({
      getTable: () => getTableRef.current(),
      print: printFn,
      hasError: () => hasErrorRef.current?.() ?? false,
    });
    return () => unregister();
  }, [printFn, register, unregister]);
}

export function useExportLoadState() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const begin = useCallback(() => setStatus("loading"), []);
  const loaded = useCallback(() => setStatus("ready"), []);
  const fail = useCallback(() => setStatus("error"), []);
  return useMemo(
    () => ({
      ready: status === "ready",
      error: status === "error",
      begin,
      loaded,
      fail,
    }),
    [begin, fail, loaded, status],
  );
}
