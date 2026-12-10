"use client";

import { lazy, Suspense } from "react";

const Workspace = lazy(() => import("./Workspace").then((m) => ({ default: m.Workspace })));

export function Tool() {
  return (
    <Suspense fallback={<div className="tk-muted" style={{ padding: "1.5rem 0" }}>Loading workspace...</div>}>
      <Workspace />
    </Suspense>
  );
}
