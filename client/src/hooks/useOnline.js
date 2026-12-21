import { useSyncExternalStore } from "react";

const subscribe = (cb) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

/** False while the browser knows it has no connection. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);
