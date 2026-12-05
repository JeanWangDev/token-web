import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Starflow · Unified LLM Gateway",
    template: "%s · Starflow",
  },
  description:
    "Unified gateway for DeepSeek, Qwen, Claude and GPT — one endpoint, one key, one bill, metered per token.",
  applicationName: "Starflow",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#080b11" },
  ],
};

/** 首屏前同步写入皮肤属性，避免闪色 */
const SKIN_BOOT = `(function(){try{var s=localStorage.getItem('app.skin');var ok=['jade','indigo','amber','rose'];document.documentElement.setAttribute('data-accent',ok.indexOf(s)>=0?s:'jade');}catch(e){document.documentElement.setAttribute('data-accent','jade');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKIN_BOOT }} />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <I18nProvider>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
