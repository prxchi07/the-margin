"use client";

import { useAuth } from "./AuthProvider";

// The signed-in user's name and a sign-out button, shown in the sidebar.
export default function AccountMenu() {
  const { user, signOutUser } = useAuth();
  if (!user) return null;

  return (
    <div className="mt-auto border-t border-border px-3 pt-3">
      <p className="truncate text-sm">{user.displayName ?? "Signed in"}</p>
      <p className="truncate text-xs text-text-muted">{user.email}</p>
      <button type="button" onClick={signOutUser} className="mt-2 text-xs text-text-muted hover:text-text">
        Sign out
      </button>
    </div>
  );
}
