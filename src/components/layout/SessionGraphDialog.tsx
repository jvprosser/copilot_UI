"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useSessionStore } from "@/store/sessionStore";

type InspectorTab = "graph" | "view";

const EMPTY_RECORD: Record<string, unknown> = {};

export function SessionGraphDialog() {
  const isOpen = useSessionStore((state) => state.isInspectorOpen);
  const closeInspector = useSessionStore((state) => state.closeInspector);
  const activeContent = useSessionStore((state) => state.activeContent);
  const [tab, setTab] = useState<InspectorTab>("graph");

  if (!isOpen || activeContent == null) return null;

  const sessionGraph = isRecord(activeContent.session_graph)
    ? activeContent.session_graph
    : EMPTY_RECORD;
  const viewData = isRecord(activeContent.view_data)
    ? activeContent.view_data
    : EMPTY_RECORD;

  const panel = (
    <div
      className="pointer-events-auto fixed top-24 right-4 z-30 flex h-[min(70vh,36rem)] w-[34rem] max-w-[92vw] flex-col rounded-lg border border-slate-200 bg-white shadow-xl"
      role="dialog"
      aria-label="Session graph"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-slate-200 px-3 py-2">
        <TabButton
          label="Session Graph"
          selected={tab === "graph"}
          onClick={() => setTab("graph")}
        />
        <TabButton
          label="Specialist View"
          selected={tab === "view"}
          onClick={() => setTab("view")}
        />
        <button
          type="button"
          className="ml-auto rounded border border-slate-300 px-2 py-0.5 text-xs"
          onClick={closeInspector}
        >
          Close
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {tab === "graph" ? (
          <SessionGraphRows graph={sessionGraph} />
        ) : (
          <pre className="overflow-x-auto font-mono text-xs">
            {JSON.stringify(viewData, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );

  return createPortal(panel, document.body);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function TabButton({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`rounded px-2 py-0.5 text-xs font-medium ${
        selected ? "bg-slate-800 text-white" : "text-slate-700"
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function SessionGraphRows({ graph }: { graph: Record<string, unknown> }) {
  const rows = Object.entries(graph).filter(
    ([, value]) => !isRedundantContainer(value, graph),
  );
  if (rows.length === 0) {
    return (
      <p className="text-xs text-slate-500">No session graph fields are available.</p>
    );
  }
  return (
    <div>
      {rows.map(([key, value]) => {
        const primitive = primitiveText(value);
        if (primitive !== null) {
          return (
            <div
              key={key}
              className="grid grid-cols-[minmax(11rem,auto)_1fr] gap-x-3 border-b border-slate-100 py-0.5 text-xs"
            >
              <span className="font-mono text-slate-500">{key}</span>
              <span className="text-slate-800">{primitive}</span>
            </div>
          );
        }
        return (
          <details key={key} className="border-b border-slate-100 py-1">
            <summary className="cursor-pointer font-mono text-xs text-slate-500">
              {key}
            </summary>
            <pre className="overflow-x-auto font-mono text-xs">
              {JSON.stringify(value, null, 2)}
            </pre>
          </details>
        );
      })}
    </div>
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRedundantContainer(
  value: unknown,
  graph: Record<string, unknown>,
): boolean {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  return keys.length > 0 && keys.every((key) => Object.prototype.hasOwnProperty.call(graph, key));
}

function primitiveText(value: unknown): string | null {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "string") return value === "" ? "(empty)" : value;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return null;
}
