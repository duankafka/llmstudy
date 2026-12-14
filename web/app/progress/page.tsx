import type { Metadata } from "next";
import ProgressView from "@/components/progress-view";

export const metadata: Metadata = {
  title: "Your progress · LLM Dojo",
};

export default function ProgressPage() {
  return (
    <main
      id="main"
      className="col-span-2 min-w-0 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:col-span-1 lg:col-start-2 lg:pb-0"
    >
      <div className="mx-auto w-full max-w-3xl pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">Your progress</h1>
        <ProgressView />
      </div>
    </main>
  );
}
