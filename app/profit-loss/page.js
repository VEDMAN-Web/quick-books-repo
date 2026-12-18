export const metadata = { title: "Profit & Loss · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import WithBooks from "@/components/WithBooks";
import ProfitLoss from "@/components/ProfitLoss";

export default function Page() {
  return (
    <ClientOnly>
      <WithBooks screen={ProfitLoss} />
    </ClientOnly>
  );
}
