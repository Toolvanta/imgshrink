"use client";

import { lazy, Suspense } from "react";

const LazyWorkspace = lazy(() => import("./Workspace").then((m) => ({ default: m.Tool })));

export function Tool() {
  return (
    <Suspense fallback={<p className="tk-muted">Loading passport and ID photo studio...</p>}>
      <LazyWorkspace />
    </Suspense>
  );
}
