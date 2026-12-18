"use client";
// Keeps the books and transactions in memory while Andrew moves between pages,
// so each page opens instantly after the first load.
let books = null, tx = null;

export function getBooks() {
  if (!books) books = fetch("/api/books").then((r) => (r.ok ? r.json() : Promise.reject(new Error("books")))).catch((e) => { books = null; throw e; });
  return books;
}
export function getTxText() {
  if (!tx) tx = fetch("/api/transactions?download=1").then((r) => (r.ok ? r.text() : Promise.reject(new Error("tx")))).catch((e) => { tx = null; throw e; });
  return tx;
}
// Call after anything changes the books (upload, undo, category change).
export function clearData() { books = null; tx = null; }
