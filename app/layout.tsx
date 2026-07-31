import type { Metadata } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/montserrat";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.includes("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);

  return {
    metadataBase,
    title: "autoferma — автомобили без границ",
    description:
      "Подбор, проверка, покупка и доставка автомобилей из США, Канады и Европы по всему миру.",
    icons: {
      icon: "/logo.svg",
      shortcut: "/logo.svg",
    },
    openGraph: {
      title: "autoferma — автомобили без границ",
      description: "Подбор и доставка из США, Канады и Европы.",
      images: [{ url: "/og.png", width: 1792, height: 938 }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "autoferma — автомобили без границ",
      description: "Подбор и доставка из США, Канады и Европы.",
      images: ["/og.png"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
