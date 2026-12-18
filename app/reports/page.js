export const metadata = { title: "Reports & files · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import WithBooks from "@/components/WithBooks";
import Reports from "@/components/Reports";

export default function Page() {
  return (
    <ClientOnly>
      <WithBooks screen={Reports} />
    </ClientOnly>
  );
}
