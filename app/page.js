export const metadata = { title: "Overview · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Overview from "@/components/Overview";

export default function Page() {
  return (
    <ClientOnly>
      <Overview />
    </ClientOnly>
  );
}
