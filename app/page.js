export const metadata = { title: "Overview · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import WithBooks from "@/components/WithBooks";
import Tour from "@/components/Tour";
import Overview from "@/components/Overview";

export default function Page() {
  return (
    <ClientOnly>
      <WithBooks screen={Overview} />
      <Tour />
    </ClientOnly>
  );
}
