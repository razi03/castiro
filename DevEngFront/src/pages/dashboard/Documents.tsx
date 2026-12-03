// src/pages/dashboard/Documents.tsx

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DocumentsLibrary } from "@/components/documents/DocumentsLibrary";

const Documents = () => {
  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto p-4 md:p-7 mt-16">
        <DocumentsLibrary />
      </div>
    </DashboardLayout>
  );
};

export default Documents;
