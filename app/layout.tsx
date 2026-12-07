import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource-variable/montserrat";
import "./globals.css";
import { withBasePath } from "./deployment";
import { SITE_NAME, SITE_URL, absoluteUrl, org } from "./seo";
import { JsonLd } from "./components/JsonLd";

const TITLE = "Авто из США, Канады и Европы под ключ | autoferma";
const DESCRIPTION =
  "Подбор, проверка, покупка и доставка автомобилей из США, Канады и Европы в Россию, Казахстан, ОАЭ и другие страны. Считаем стоимость до сделки.";

export const viewport: Viewport = {
  themeColor: "#07101a",
};

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: TITLE,
    description: DESCRIPTION,
    applicationName: SITE_NAME,
    alternates: { canonical: absoluteUrl("/") },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION,
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    },
    icons: {
      icon: [
        { url: withBasePath("/favicon.ico"), sizes: "any" },
        { url: withBasePath("/logo.svg"), type: "image/svg+xml" },
        { url: withBasePath("/icon-192.png"), sizes: "192x192", type: "image/png" },
      ],
      shortcut: withBasePath("/favicon.ico"),
      apple: withBasePath("/apple-touch-icon.png"),
    },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: absoluteUrl("/"),
      siteName: SITE_NAME,
      locale: "ru_RU",
      images: [
        {
          url: absoluteUrl("/og.jpg"),
          width: 1792,
          height: 938,
          alt: "autoferma — автомобили без границ",
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: TITLE,
      description: DESCRIPTION,
      images: [absoluteUrl("/og.jpg")],
    },
  };
}

const organizationLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": absoluteUrl("/#organization"),
      name: org.name,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/logo.svg"),
      description: org.legalDescription,
      sameAs: [org.instagram, org.tiktok],
      contactPoint: {
        "@type": "ContactPoint",
        telephone: org.telephone,
        contactType: "customer service",
        availableLanguage: ["Russian"],
      },
    },
    {
      "@type": "WebSite",
      "@id": absoluteUrl("/#website"),
      url: absoluteUrl("/"),
      name: SITE_NAME,
      inLanguage: "ru",
      publisher: { "@id": absoluteUrl("/#organization") },
    },
  ],
};

const YM_ID = process.env.NEXT_PUBLIC_YM_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        <JsonLd data={organizationLd} />
        {children}
        {YM_ID && (
          <>
            <Script id="yandex-metrika" strategy="afterInteractive">
              {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(YM_ID)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true});`}
            </Script>
            <noscript>
              <div>
                <img
                  src={`https://mc.yandex.ru/watch/${Number(YM_ID)}`}
                  style={{ position: "absolute", left: "-9999px" }}
                  alt=""
                />
              </div>
            </noscript>
          </>
        )}
      </body>
    </html>
  );
}
