"use client";
import { useEffect, useState } from "react";
import { DEFAULT_NAME, getStoreName } from "@/lib/store";

/** Shows the store name set by the admin. Also keeps the browser tab title in sync. */
export default function SiteName() {
  const [name, setName] = useState(DEFAULT_NAME);

  useEffect(() => {
    getStoreName().then(setName).catch(() => {});
    const onChange = (e: Event) => setName((e as CustomEvent<string>).detail);
    window.addEventListener("storename", onChange);
    return () => window.removeEventListener("storename", onChange);
  }, []);
  useEffect(() => {
    document.title = `${name} | Move different.`;
  }, [name]);

  return <>{name}</>;
}
