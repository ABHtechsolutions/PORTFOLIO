"use client";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { getAudience } from "@/data/audiences";
import { isShoot } from "@/lib/gfx";

const RopeStudio = dynamic(() => import("./RopeStudio"), { ssr: false });
const never = () => () => {};
/** Opens the photo studio only for scripts/rope.mjs. */
export function StudioDoor() {
  const id = useSyncExternalStore(never, () => (isShoot() ? new URLSearchParams(location.search).get("rope") : null), () => null), who = getAudience(id ?? "");
  return who ? <RopeStudio id={who.id} /> : null;
}
