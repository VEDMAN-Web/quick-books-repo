export const metadata = { title: "Taxes · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import WithBooks from "@/components/WithBooks";
import Taxes from "@/components/Taxes";

export default function Page() {
  return (
    <ClientOnly>
      <WithBooks screen={Taxes} />
    </ClientOnly>
  );
}
