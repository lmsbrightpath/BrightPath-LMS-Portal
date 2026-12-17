import { useSyncExternalStore } from "react";
import LoadingScreen from "./LoadingScreen";
import { getLoadingActivitySnapshot, subscribeToLoadingActivity } from "../utils/loadingActivity";

export default function LoadingActivityOverlay() {
  const activity = useSyncExternalStore(
    subscribeToLoadingActivity,
    getLoadingActivitySnapshot,
    getLoadingActivitySnapshot
  );

  return <LoadingScreen
    active={activity.active}
    message={activity.message}
    overlay
  />;
}
