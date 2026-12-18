export const metadata = { title: "Taxes · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Taxes from "@/components/Taxes";

export default function Page() {
  return (
    <ClientOnly>
      <Taxes />
    </ClientOnly>
  );
}
