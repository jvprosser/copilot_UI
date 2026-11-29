"use client";

import { useEffect, useRef } from "react";
import { useSessionStore } from "@/store/sessionStore";
import { ChatFeed } from "@/components/widgets/ChatFeed";
import { DataEntryPanel } from "@/components/widgets/DataEntryPanel";

const HIDDEN_WIDGETS = new Set([
  "routing_summary_panel",
  "graph_explorer",
  "active_directives",
  "rule_probes",
]);

export function TileGrid() {
  const widgets = useSessionStore((state) => state.activeLayout?.widgets ?? []);
  const focus = useSessionStore((state) => state.activeLayout?.focus ?? "");
  const visible = widgets.filter((widgetKey) => !HIDDEN_WIDGETS.has(widgetKey));
  const showForm = visible.includes("data_entry_panel");
  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (focus === "data_entry_panel") {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [focus]);

  if (!showForm) {
    return (
      <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-100">
        <ChatFeed />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100">
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <ChatFeed />
      </div>
      <aside
        ref={formRef}
        className={`h-full w-[26rem] shrink-0 overflow-y-auto border-l border-slate-200 p-4 ${
          focus === "data_entry_panel" ? "ring-2 ring-blue-500" : ""
        }`}
      >
        <DataEntryPanel />
      </aside>
    </div>
  );
}
