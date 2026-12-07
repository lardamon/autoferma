import Link from "next/link";
import { homeFaq, landings, org } from "../seo";
import { JsonLd } from "./JsonLd";
import { absoluteUrl } from "../seo";

export function SeoSection() {
  const sources = landings.filter((l) => l.kind === "source");
  const destinations = landings.filter((l) => l.kind === "destination");

  return (
    <section className="seo-block" aria-labelledby="seo-title">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": absoluteUrl("/#faq"),
          mainEntity: homeFaq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <div className="seo-inner">
        <span className="seo-kicker">О СЕРВИСЕ</span>
        <h2 id="seo-title">
          Подбор и доставка автомобилей из США, Канады и Европы
        </h2>
        <p>
          autoferma — международный автомобильный сервис. Мы находим автомобиль
          под ваш бюджет и требования, проверяем его историю, состояние и
          документы, покупаем, организуем морскую и наземную доставку,
          сопровождаем таможенное оформление и передаём автомобиль вам вместе с
          полным комплектом документов.
        </p>
        <p>
          Вы заранее знаете итоговую стоимость и этапы сделки. Работаем с
          клиентами из России, Казахстана, ОАЭ, Беларуси, Узбекистана,
          Таджикистана, Киргизии и других стран.
        </p>

        <div className="seo-columns">
          <div>
            <h3>Где покупаем</h3>
            <ul>
              {sources.map((l) => (
                <li key={l.slug}>
                  <Link href={`/${l.slug}/`}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Куда доставляем</h3>
            <ul>
              {destinations.map((l) => (
                <li key={l.slug}>
                  <Link href={`/${l.slug}/`}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <h2 className="seo-faq-title">Частые вопросы</h2>
        <div className="lp-faq">
          {homeFaq.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <strong>AUTOFERMA</strong>
          <span>© 2026 · Международный автомобильный сервис</span>
        </div>
        <nav aria-label="Контакты и соцсети">
          <a href={org.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
          <a href={org.instagram} target="_blank" rel="noreferrer">Instagram</a>
          <a href={org.tiktok} target="_blank" rel="noreferrer">TikTok</a>
        </nav>
      </div>
    </footer>
  );
}
