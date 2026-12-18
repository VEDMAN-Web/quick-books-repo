export const metadata = { title: "Profit & Loss · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import ProfitLoss from "@/components/ProfitLoss";

export default function Page() {
  return (
    <ClientOnly>
      <ProfitLoss />
    </ClientOnly>
  );
}
