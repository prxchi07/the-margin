import { ViewTransition } from "react";

/*
  A template re-mounts on every page change (unlike the layout), so it's where
  page-to-page animations go. React's <ViewTransition> uses the browser's
  View Transitions API: when a sidebar link is clicked (it tags the navigation
  "nav-page"), the old page fades up and the new one slides in. Browser
  back/forward and other updates stay instant ("none").
*/
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={{ "nav-page": "page-in", default: "none" }} exit={{ "nav-page": "page-out", default: "none" }} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
