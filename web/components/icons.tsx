import type { ComponentPropsWithoutRef } from "react";

type SvgProps = ComponentPropsWithoutRef<"svg">;

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="5 4.5 54 54" fill="none" aria-hidden="true" className={className}>
      <path
        d="M6.5 30.5c1.6-.1 3.1-.4 4.6-.8C19.6 27.5 26.6 22 32 14.5c5.4 7.5 12.4 13 20.9 15.2 1.5.4 3 .7 4.6.8"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <rect x="27" y="34.5" width="10" height="6.5" rx="3.25" fill="var(--accent)"></rect>
      <path d="M17 48.5h30" stroke="currentColor" strokeWidth="3" strokeLinecap="round"></path>
    </svg>
  );
}

export function IconHome(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3.5 9 10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3.5v-5h-4v5H4.5a1 1 0 0 1-1-1z"></path>
    </svg>
  );
}

export function IconGrid(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="3" width="6" height="6" rx="1.5"></rect>
      <rect x="11" y="3" width="6" height="6" rx="1.5"></rect>
      <rect x="3" y="11" width="6" height="6" rx="1.5"></rect>
      <rect x="11" y="11" width="6" height="6" rx="1.5"></rect>
    </svg>
  );
}

export function IconChat(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h7A1.5 1.5 0 0 1 13 5.5v4a1.5 1.5 0 0 1-1.5 1.5H7.5L4.5 13.5V11A1.5 1.5 0 0 1 3 9.5z"></path>
      <path d="M13 8h2.5A1.5 1.5 0 0 1 17 9.5v4a1.5 1.5 0 0 1-1.5 1.5v2.5L12.5 15H9.5A1.5 1.5 0 0 1 8 13.5V13"></path>
    </svg>
  );
}

export function IconPlay(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="4.5" cy="6" r="1.8"></circle>
      <circle cx="4.5" cy="14" r="1.8"></circle>
      <circle cx="15.5" cy="10" r="1.8"></circle>
      <path d="M6.2 6.6 13.8 9.4M6.2 13.4l7.6-2.8"></path>
    </svg>
  );
}

export function IconChart(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 16h14M5 13V9M10 13V5M15 13v-3"></path>
    </svg>
  );
}

export function IconBook(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v12H5.5A1.5 1.5 0 0 0 4 16.5zM4 16.5A1.5 1.5 0 0 0 5.5 18H16"></path>
    </svg>
  );
}

export function IconUser(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="10" cy="7" r="3.5"></circle>
      <path d="M3.5 17.5a6.5 6.5 0 0 1 13 0"></path>
    </svg>
  );
}

export function IconSearch(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" {...p}>
      <circle cx="9" cy="9" r="5.5"></circle>
      <path d="m13.5 13.5 3.5 3.5"></path>
    </svg>
  );
}

export function IconMoon(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" {...p}>
      <path d="M16 12.5A6.5 6.5 0 0 1 7.5 4a6.5 6.5 0 1 0 8.5 8.5Z"></path>
    </svg>
  );
}

export function IconSun(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" {...p}>
      <circle cx="10" cy="10" r="3.5"></circle>
      <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6 16 16M4 16l1.4-1.4M14.6 5.4 16 4"></path>
    </svg>
  );
}

export function IconLock(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" {...p}>
      <rect x="4" y="9" width="12" height="8" rx="1.5"></rect>
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9"></path>
    </svg>
  );
}

export function IconChevronRight(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="m8 5 5 5-5 5"></path>
    </svg>
  );
}

export function IconArrowLeft(p: SvgProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="m12 5-5 5 5 5"></path>
    </svg>
  );
}
