const listeners = new Set();
const activities = new Map();
let nextActivityId = 0;
let snapshot = { active: false, message: "" };

function publish() {
  const messages = Array.from(activities.values());
  snapshot = {
    active: messages.length > 0,
    message: messages.length ? messages[messages.length - 1] : ""
  };
  listeners.forEach((listener) => listener());
}

export function startLoadingActivity(message) {
  const activityId = ++nextActivityId;
  activities.set(activityId, message);
  publish();

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    activities.delete(activityId);
    publish();
  };
}

export async function withLoadingActivity(message, operation) {
  const finish = startLoadingActivity(message);
  try {
    return await operation();
  } finally {
    finish();
  }
}

export function subscribeToLoadingActivity(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLoadingActivitySnapshot() {
  return snapshot;
}
