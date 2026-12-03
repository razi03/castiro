// src/components/documents/DocumentsView.tsx
//
// In-project Documents tab. Was previously a "Documents coming soon..." stub.
// Now renders the same DocumentsLibrary used at /dashboard/documents so the
// user sees the same file library regardless of entry point.

import { DocumentsLibrary } from "./DocumentsLibrary";

interface DocumentsViewProps {
  projectId: string;
}

export function DocumentsView({ projectId }: DocumentsViewProps) {
  return (
    <div className="max-w-6xl mx-auto p-4 md:p-7 mt-16">
      <DocumentsLibrary />
    </div>
  );
}
