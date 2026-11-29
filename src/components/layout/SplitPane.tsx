"use client";

import { useSessionStore } from "@/store/sessionStore";
import { WidgetRenderer } from "@/components/widgets/WidgetRegistry";

const DEFAULT_WIDGETS = ["chat_feed"];

export function SplitPane() {
  const widgets = useSessionStore(
    (state) => state.activeLayout?.widgets ?? DEFAULT_WIDGETS,
  );
  const widgetKey = widgets[0];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-100">
      {widgetKey ? <WidgetRenderer widgetKey={widgetKey} /> : null}
    </div>
  );
}
