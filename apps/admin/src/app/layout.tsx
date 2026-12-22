import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AdminShell } from "@/components/admin-shell";
import { AdminDataProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "پنل مدیریت داروخانه خودرو",
  description: "پنل اختصاصی مدیریت فروشگاه لوازم یدکی داروخانه خودرو",
  icons: { icon: "/logo-light.png" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <div id="app-root">
          <AdminDataProvider>
            <AdminShell>{children}</AdminShell>
          </AdminDataProvider>
        </div>
      </body>
    </html>
  );
}
