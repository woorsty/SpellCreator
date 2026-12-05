import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { RuleList } from "./components/RuleList";
const RuleEditor = lazy(() => import("./components/RuleEditor").then((m) => ({ default: m.RuleEditor })));

export function EventActionsPage() {
  return (
    <div className="p-4 lg:p-6 space-y-6">
      <Suspense fallback={<div className="text-center py-8 text-text-muted">Lädt…</div>}>
        <Routes>
          <Route path="" element={<RuleList />} />
          <Route path="new" element={<RuleEditor />} />
          <Route path=":id" element={<RuleEditor />} />
        </Routes>
      </Suspense>
    </div>
  );
}