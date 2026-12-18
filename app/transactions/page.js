export const metadata = { title: "Transactions · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Transactions from "@/components/Transactions";

export default function Page() {
  return (
    <ClientOnly>
      <Transactions />
    </ClientOnly>
  );
}
