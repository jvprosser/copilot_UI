"use client";

import { useState } from "react";
import { useSessionStore } from "@/store/sessionStore";

type InspectorTab = "graph" | "view";

export function SessionGraphDialog() {
  const isOpen = useSessionStore((state) => state.isInspectorOpen);
  const closeInspector = useSessionStore((state) => state.closeInspector);
  const sessionGraph = useSessionStore(
    (state) => state.activeContent?.session_graph,
  );
  const viewData = useSessionStore((state) => state.activeContent?.view_data);
  const [tab, setTab] = useState<InspectorTab>("graph");

  if (!isOpen || sessionGraph === undefined || viewData === undefined) {
    return null;
  }

  return (
    <div className="fixed top-24 right-4 z-30 flex max-h-[75vh] w-[34rem] max-w-[92vw] flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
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
