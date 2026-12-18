export const metadata = { title: "Upload statements · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Upload from "@/components/Upload";

export default function Page() {
  return (
    <ClientOnly>
      <Upload />
    </ClientOnly>
  );
}
