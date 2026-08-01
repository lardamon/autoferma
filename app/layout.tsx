import type { Metadata } from "next";
import "@fontsource-variable/montserrat";
import "./globals.css";
import { withBasePath } from "./deployment";

export function generateMetadata(): Metadata {
  const metadataBase = new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  );

  return {
    metadataBase,
    title: "autoferma — автомобили без границ",
    description:
      "Подбор, проверка, покупка и доставка автомобилей из США, Канады и Европы по всему миру.",
    icons: {
      icon: withBasePath("/logo.svg"),
      shortcut: withBasePath("/logo.svg"),
    },
    openGraph: {
      title: "autoferma — автомобили без границ",
      description: "Подбор и доставка из США, Канады и Европы.",
      images: [{ url: withBasePath("/og.jpg"), width: 1792, height: 938 }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "autoferma — автомобили без границ",
      description: "Подбор и доставка из США, Канады и Европы.",
      images: [withBasePath("/og.jpg")],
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
