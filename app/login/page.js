export const metadata = { title: "Sign in · Mirandy Rose Insights" };

import ClientOnly from "@/components/ClientOnly";
import Login from "@/components/Login";

export default function Page() {
  return (
    <ClientOnly>
      <Login />
    </ClientOnly>
  );
}
