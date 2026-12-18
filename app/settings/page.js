export const metadata = { title: "Settings · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Settings from "@/components/Settings";

export default function Page() {
  return (
    <ClientOnly>
      <Settings />
    </ClientOnly>
  );
}
