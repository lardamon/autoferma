import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../seo.css";
import {
  SITE_NAME,
  absoluteUrl,
  getLanding,
  landings,
  org,
} from "../seo";
import { JsonLd } from "../components/JsonLd";
import { SiteFooter } from "../components/SeoSection";

export const dynamicParams = false;

export function generateStaticParams() {
  return landings.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getLanding(slug);
  if (!page) return {};
  const url = absoluteUrl(`/${slug}/`);
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName: SITE_NAME,
      locale: "ru_RU",
      type: "website",
      images: [{ url: absoluteUrl("/og.jpg"), width: 1792, height: 938 }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [absoluteUrl("/og.jpg")],
    },
  };
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getLanding(slug);
  if (!page) notFound();

  const url = absoluteUrl(`/${slug}/`);
  const related = landings.filter(
    (l) => l.slug !== slug && l.kind !== page.kind,
  );
  const sameKind = landings.filter(
    (l) => l.slug !== slug && l.kind === page.kind,
  );

  const graph = [
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: page.h1,
      serviceType: "Подбор и доставка автомобилей под ключ",
      description: page.description,
      url,
      provider: { "@id": absoluteUrl("/#organization") },
      areaServed:
        page.kind === "destination"
          ? { "@type": "Country", name: page.place }
          : undefined,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Главная",
          item: absoluteUrl("/"),
        },
        { "@type": "ListItem", position: 2, name: page.label, item: url },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: page.faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": graph }} />
      <div className="lp">
        <header className="lp-header">
          <Link href="/" className="lp-wordmark" aria-label="autoferma — на главную">
            AUTOFERMA
          </Link>
          <nav aria-label="Основная навигация">
            <Link href="/">Главная</Link>
            <Link href="/#process">Процесс</Link>
            <Link href="/#cases">Кейсы</Link>
          </nav>
          <Link href="/#lead" className="lp-header-cta">
            Получить расчёт
          </Link>
        </header>

        <main>
          <section className="lp-hero">
            <nav className="lp-crumbs" aria-label="Хлебные крошки">
              <Link href="/">Главная</Link>
              <span aria-hidden="true">/</span>
              <span>{page.label}</span>
            </nav>
            <span className="lp-kicker">
              {page.kind === "destination" ? "ДОСТАВКА ПОД КЛЮЧ" : "РЫНОК ЗАКУПКИ"}
            </span>
            <h1>{page.h1}</h1>
            <p className="lp-lead">{page.intro}</p>
            <div className="lp-actions">
              <Link href="/#lead" className="lp-button">
                Получить расчёт стоимости
              </Link>
              <a
                href={org.whatsapp}
                className="lp-button lp-button-outline"
                target="_blank"
                rel="noreferrer"
              >
                Написать в WhatsApp
              </a>
            </div>
          </section>

          {page.sections.map((section) => (
            <section className="lp-section" key={section.h2}>
              <h2>{section.h2}</h2>
              {section.paragraphs?.map((p) => <p key={p}>{p}</p>)}
              {section.bullets && (
                <ul>
                  {section.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </section>
          ))}

          <section className="lp-section">
            <h2>
              {page.kind === "destination"
                ? "Откуда привозим автомобили"
                : "Куда доставляем"}
            </h2>
            <ul className="lp-links">
              {related.map((l) => (
                <li key={l.slug}>
                  <Link href={`/${l.slug}/`}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="lp-section">
            <h2>Частые вопросы</h2>
            <div className="lp-faq">
              {page.faq.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="lp-section lp-cta">
            <h2>Расскажите, какой автомобиль вам нужен</h2>
            <p>
              Укажите марку, модель, бюджет и страну доставки. Мы подберём
              варианты и заранее посчитаем итоговую стоимость.
            </p>
            <Link href="/#lead" className="lp-button">
              Оставить заявку
            </Link>
          </section>

          <section className="lp-section lp-more">
            <h2>Другие направления</h2>
            <ul className="lp-links">
              {sameKind.map((l) => (
                <li key={l.slug}>
                  <Link href={`/${l.slug}/`}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
