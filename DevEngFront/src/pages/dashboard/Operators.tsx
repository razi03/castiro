// src/pages/dashboard/Operators.tsx

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { OperatorProfile } from "@/components/deviation/OperatorProfile";

const Operators = () => {
  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto p-4 md:p-7 mt-16">
        <OperatorProfile />
      </div>
    </DashboardLayout>
  );
};

export default Operators;
