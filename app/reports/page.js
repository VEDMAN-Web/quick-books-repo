export const metadata = { title: "Reports & files · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Reports from "@/components/Reports";

export default function Page() {
  return (
    <ClientOnly>
      <Reports />
    </ClientOnly>
  );
}
