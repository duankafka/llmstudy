"use client";

import { useEffect, useState } from "react";
import { apiFetch, MemberOnlyError, type MeView } from "@/lib/api-client";
import SignInPrompt from "@/components/sign-in-prompt";

export default function AccountView() {
  const [me, setMe] = useState<MeView | null>(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    apiFetch<MeView>("/me")
      .then(setMe)
      .catch((e) => {
        if (e instanceof MemberOnlyError) setLocked(true);
      });
  }, []);

  if (locked) {
    return (
      <SignInPrompt
        title="Sign in to view"
        text="Sign in and this page shows your account: email, name and avatar."
        next="/account"
      />
    );
  }
  if (!me) {
    return <p className="mt-6 text-sm text-muted">Loading…</p>;
  }
  return (
    <div className="mt-6 flex items-center gap-4 rounded-3xl bg-surface p-6">
      <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-2 text-lg font-semibold">
        {me.avatarUrl ? (
          <img src={me.avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          (me.displayName || me.email)[0]?.toUpperCase()
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-base font-semibold">{me.displayName}</p>
        <p className="truncate text-sm text-muted">{me.email}</p>
      </div>
    </div>
  );
}
