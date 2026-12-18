"use client";
import { useEffect, useState } from "react";
import { getBooks } from "./dataCache";
import Skeleton from "./Skeleton";

// Loads the books once, then draws the screen with them.
export default function WithBooks({ screen: Screen }) {
  const [books, setBooks] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { getBooks().then(setBooks).catch(() => setFailed(true)); }, []);
  if (failed) return <p style={{ fontFamily: "'Schibsted Grotesk',Arial,sans-serif", padding: 40, color: "#54567a" }}>The numbers could not load. Please refresh the page.</p>;
  return books ? <Screen books={books} /> : <Skeleton />;
}
