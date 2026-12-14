import type { Metadata } from "next";
import AccountView from "@/components/account-view";

export const metadata: Metadata = {
  title: "Profile · LLM Dojo",
};

export default function AccountPage() {
  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-3xl pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
        <AccountView />
      </div>
    </main>
  );
}
