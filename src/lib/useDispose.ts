import { useEffect } from "react";

type Disposable = { dispose: () => void };
const leaving = new Map<object, ReturnType<typeof setTimeout>>();

/**
 * Gives graphics memory back when a component is gone. It waits one tick first: in development React unmounts and mounts
 * everything once more straight away, and materials must not be thrown out while the graphics card is still compiling them.
 */
export function useDispose(owned: Disposable | Record<string, Disposable>) {
  useEffect(() => {
    clearTimeout(leaving.get(owned)); leaving.delete(owned);
    return () => { leaving.set(owned, setTimeout(() => { leaving.delete(owned); if (typeof owned.dispose === "function") owned.dispose(); else Object.values(owned).forEach((x) => (x as Disposable).dispose()); }, 0)); };
  }, [owned]);
}
