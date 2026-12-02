/*
  The Margin's service worker: a small script the browser keeps running for
  the app. We use it for ONE thing: showing notifications (class reminders),
  because phones only allow notifications through a service worker.
  It doesn't cache pages — Firestore already keeps data offline.
*/

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Tapping a notification opens (or focuses) the app at the page it points to
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
