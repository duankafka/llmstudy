import { IconLock } from "@/components/icons";

export default function SignInPrompt({
  title,
  text,
  next,
}: {
  title: string;
  text: string;
  next: string;
}) {
  return (
    <aside className="mt-6 rounded-2xl bg-surface-2 p-6">
      <p className="flex items-center gap-2 text-base font-semibold tracking-tight">
        <IconLock className="size-4 text-muted" />
        {title}
      </p>
      <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
      <a
        className="mt-4 flex h-10 w-fit items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition duration-200 hover:opacity-90"
        href={`/sign-in?next=${encodeURIComponent(next)}`}
      >
        Sign in free
      </a>
    </aside>
  );
}
