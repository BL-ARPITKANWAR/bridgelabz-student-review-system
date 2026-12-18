import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BridgeLabz Student Review System",
    template: "%s · BridgeLabz Reviews",
  },
  description: "Internal BridgeLabz tool for student reviews, ratings and mentor feedback.",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/bridgelabz-logo.avif", type: "image/avif" },
      { url: "/bridgelabz-logo.png", type: "image/png" },
    ],
    shortcut: "/bridgelabz-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-slate-50 font-sans text-slate-900 antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
