import type { Metadata, Viewport } from "next";
import AppShell from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "LLM Dojo: AI engineering course and interview prep",
  description:
    "Free interactive course and interview prep for AI and ML engineers: hands-on labs plus hundreds of interview questions with answers, from OpenAI to Google.",
  applicationName: "LLM Dojo",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className="T19VSG_variable _8Li5zG_variable h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="/assets/original.css" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
