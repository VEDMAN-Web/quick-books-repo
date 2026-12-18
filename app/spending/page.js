export const metadata = { title: "Spending analyzer · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Spending from "@/components/Spending";

export default function Page() {
  return (
    <ClientOnly>
      <Spending />
    </ClientOnly>
  );
}
