import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { Car, Mail, MapPin, Phone } from "lucide-react";
import { fetchHome } from "../lib/api";
import { AnnouncementBar } from "../components/announcement-bar";
import { Header } from "../components/header";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const home = await fetchHome();
  return {
    title: `${home.texts.storeName} | قطعات یدکی خودرو`,
    description: home.texts.about,
    icons: { icon: "/logo-light.png" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const home = await fetchHome();
  const showAnnouncement = home.sections.some((s) => s.key === "announcement");
  const style = {
    "--dk-background": home.theme.background,
    background: home.theme.background,
  } as CSSProperties;

  return (
    <html lang="fa" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <div style={style} className="min-h-screen">
          {showAnnouncement ? (
            <AnnouncementBar announcements={home.announcements} texts={home.texts} theme={home.theme} />
          ) : null}
          <Header texts={home.texts} vehicles={home.vehicles} theme={home.theme} />
          <main>{children}</main>

          <footer id="contact" className="mt-16 bg-neutral-950 text-neutral-300">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-white"
                    style={{ background: home.theme.primary }}
                  >
                    <Car className="h-6 w-6" strokeWidth={2.2} />
                  </span>
                  <span className="text-lg font-black text-white">{home.texts.storeName}</span>
                </div>
                <p className="mt-3 max-w-sm text-sm leading-7 text-neutral-400">{home.texts.about}</p>
                <p className="mt-3 text-xs leading-6 text-neutral-500">{home.texts.footer}</p>
              </div>
              <div>
                <h3 className="font-extrabold text-white">دسترسی سریع</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  <li><Link href="/products" className="hover:text-white">همه محصولات</Link></li>
                  <li><Link href="/wholesale" className="hover:text-white">همکاری عمده</Link></li>
                  <li><Link href="/cart" className="hover:text-white">سبد خرید</Link></li>
                  <li><Link href="/#faq" className="hover:text-white">پرسش‌های متداول</Link></li>
                  {home.categories.slice(0, 4).map((c) => (
                    <li key={c.slug}>
                      <Link href={`/products?category=${encodeURIComponent(c.slug)}`} className="hover:text-white">
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-extrabold text-white">تماس با فروشگاه</h3>
                <p className="mt-3 text-sm leading-7 text-neutral-400">{home.texts.contactText}</p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
                    <a href={`tel:${home.texts.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="hover:text-white">
                      {home.texts.phone}
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="h-4 w-4 shrink-0 text-emerald-400" />
                    <a href={`mailto:${home.texts.email}`} dir="ltr" className="hover:text-white">
                      {home.texts.email}
                    </a>
                  </li>
                  <li className="flex items-start gap-2 leading-6">
                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{home.texts.address}</span>
                  </li>
                </ul>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
