"use client";
import { useEffect, useState } from "react";

// The screens use the browser clock and animations, so they draw in the browser only.
export default function ClientOnly({ children }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? children : null;
}
