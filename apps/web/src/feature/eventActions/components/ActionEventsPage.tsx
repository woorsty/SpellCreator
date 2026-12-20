import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { ActionEventList } from "./ActionEventList";

const ActionEventEditor = lazy(() =>
  import("./ActionEventEditor").then((m) => ({ default: m.ActionEventEditor })),
);

export function ActionEventsPage() {
  return (
    <div className="p-4 lg:p-6 space-y-6">
      <Suspense fallback={<div className="text-center py-8 text-text-muted">Lädt…</div>}>
        <Routes>
          <Route path="" element={<ActionEventList />} />
          <Route path="new" element={<ActionEventEditor />} />
          <Route path=":id" element={<ActionEventEditor />} />
        </Routes>
      </Suspense>
    </div>
  );
}