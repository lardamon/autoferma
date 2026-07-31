"use client";

import { useEffect, useState } from "react";
import type { CountryOption } from "../page";
import {
  brand,
  cases,
  heroMessages,
  processSteps,
  stats,
} from "../siteData";
import { LeadForm } from "./LeadForm";
import { WorldRoutesMap } from "./WorldRoutesMap";

type AutofermaSiteProps = {
  countries: CountryOption[];
  initialCountry: string;
};

function useCycle(length: number, interval: number) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % length),
      interval,
    );
    return () => window.clearInterval(timer);
  }, [interval, length]);

  return [index, setIndex] as const;
}

function SocialDock({ variant }: { variant: "desktop" | "mobile" }) {
  return (
    <div className={`${variant}-social-dock`} aria-label="Быстрая связь">
      <a href={brand.telegramUrl} aria-label="Telegram" title="Telegram">
        TG
      </a>
      <a href={brand.whatsappUrl} aria-label="WhatsApp" title="WhatsApp">
        WA
      </a>
    </div>
  );
}

function DesktopSite({ countries, initialCountry }: AutofermaSiteProps) {
  const [heroIndex] = useCycle(heroMessages.length, 4400);
  const [processIndex, setProcessIndex] = useCycle(processSteps.length, 3300);
  const message = heroMessages[heroIndex];
  const activeStep = processSteps[processIndex];

  return (
    <main className="desktop-site">
      <header className="desktop-header">
        <a className="desktop-wordmark" href="#top" aria-label="autoferma">
          autoferma
        </a>
        <nav aria-label="Основная навигация">
          <a href="#geography">География</a>
          <a href="#process">Процесс</a>
          <a href="#cases">Кейсы</a>
          <a href="#partnership">Партнёрство</a>
        </nav>
        <a className="desktop-header-cta" href="#lead">
          Оставить заявку
        </a>
      </header>

      <section className="desktop-hero" id="top">
        <div className="desktop-hero-shade" />
        <div className="desktop-hero-stage">
          <div className="desktop-hero-message desktop-hero-message-left" key={`left-${heroIndex}`}>
            <span>{message.leftEyebrow}</span>
            <strong>{message.leftTitle}</strong>
          </div>
          <div className="desktop-hero-logo-wrap">
            <img src="/logo.svg" alt="Autoferma" />
            <p>Автомобили без границ</p>
          </div>
          <div className="desktop-hero-message desktop-hero-message-right" key={`right-${heroIndex}`}>
            <span>{message.rightEyebrow}</span>
            <strong>{message.rightTitle}</strong>
          </div>
        </div>
        <div className="desktop-hero-bottom">
          <div>
            <span>ПОДБОР · ПРОВЕРКА · ПОКУПКА · ДОСТАВКА</span>
            <h1>Премиальные автомобили с полным сопровождением сделки</h1>
          </div>
          <a className="desktop-primary-button" href="#lead">
            Получить расчёт <span>↗</span>
          </a>
        </div>
        <div className="desktop-scroll-cue">SCROLL <i /></div>
      </section>

      <section className="desktop-map-section" id="geography">
        <div className="desktop-stats">
          {stats.map((item) => (
            <div key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <WorldRoutesMap
          countries={countries}
          initialCountry={initialCountry}
          variant="desktop"
        />
      </section>

      <section className="desktop-process" id="process">
        <div
          className="desktop-process-visual"
          style={{ backgroundPosition: activeStep.imagePosition }}
          key={activeStep.number}
        >
          <div className="desktop-process-visual-label">
            <span>ЭТАП {activeStep.number}</span>
            <strong>{activeStep.title}</strong>
            <p>{activeStep.text}</p>
          </div>
        </div>
        <div className="desktop-process-content">
          <span className="section-kicker">ПРОЗРАЧНЫЙ ПРОЦЕСС</span>
          <h2>Полный цикл.<br />Одна команда.</h2>
          <p className="desktop-process-intro">
            От первого запроса до передачи ключей — вы всегда понимаете, что
            происходит с автомобилем.
          </p>
          <div className="desktop-process-list">
            {processSteps.map((step, index) => (
              <button
                type="button"
                className={index === processIndex ? "active" : ""}
                onClick={() => setProcessIndex(index)}
                key={step.number}
              >
                <i />
                <span>{step.number}</span>
                <strong>{step.title}</strong>
              </button>
            ))}
          </div>
          <a className="desktop-outline-button" href="#lead">
            Обсудить автомобиль
          </a>
        </div>
      </section>

      <section className="desktop-cases" id="cases">
        <div className="desktop-section-heading">
          <div>
            <span className="section-kicker">РЕАЛЬНЫЕ МАРШРУТЫ</span>
            <h2>Доставленные автомобили</h2>
          </div>
          <p>
            Не каталог, а примеры задач, которые мы решаем для клиентов по
            всему миру.
          </p>
        </div>
        <div className="desktop-case-grid">
          {cases.map((item, index) => (
            <article
              className={`desktop-case-card desktop-case-card-${index + 1}`}
              key={item.model}
              style={{ backgroundPosition: item.position }}
            >
              <div className="desktop-case-index">0{index + 1}</div>
              <div className="desktop-case-meta">
                <span>{item.model}</span>
                <strong>{item.route}</strong>
                <div>
                  <small>◷ {item.time}</small>
                  <small>◇ {item.service}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
        <a className="desktop-primary-button desktop-cases-cta" href="#lead">
          Получить подборку <span>↗</span>
        </a>
      </section>

      <section className="desktop-partnership" id="partnership">
        <div className="desktop-partnership-media">
          <div className="desktop-partnership-logo">
            <img src="/logo.svg" alt="Autoferma" />
          </div>
          <div className="desktop-audience">
            <div><strong>440 000</strong><span>Instagram</span></div>
            <div><strong>330 000</strong><span>TikTok</span></div>
          </div>
        </div>
        <div className="desktop-partnership-copy">
          <span className="section-kicker">МЕДИАПАРТНЁРСТВО</span>
          <h2>Вместе с Автоферма_</h2>
          <p>
            Автомобильная экспертиза и аудитория, которая ценит честный подход
            к выбору автомобиля.
          </p>
          <div className="desktop-partnership-points">
            <span>Проверенный подход</span>
            <span>Открытая коммуникация</span>
          </div>
        </div>
      </section>

      <section className="desktop-lead" id="lead">
        <div className="desktop-lead-aside">
          <span className="section-kicker">НАЧАТЬ ПОДБОР</span>
          <h2>Ваш следующий автомобиль может быть где угодно</h2>
          <p>Мы найдём его и доставим к вам.</p>
          <div className="desktop-lead-contact-placeholder">
            <span>Контакты будут добавлены позже</span>
            <strong>Ответим в удобном мессенджере</strong>
          </div>
        </div>
        <LeadForm variant="desktop" />
      </section>

      <footer className="desktop-footer">
        <strong>autoferma</strong>
        <span>© 2026 · Международный автомобильный сервис</span>
      </footer>
      <SocialDock variant="desktop" />
    </main>
  );
}

function MobileSite({ countries, initialCountry }: AutofermaSiteProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroIndex] = useCycle(heroMessages.length, 4400);
  const [processIndex, setProcessIndex] = useCycle(processSteps.length, 3400);
  const message = heroMessages[heroIndex];
  const activeStep = processSteps[processIndex];

  return (
    <main className="mobile-site">
      <header className="mobile-header">
        <a href="#mobile-top" className="mobile-wordmark">autoferma</a>
        <button
          type="button"
          className={`mobile-menu-toggle ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen((open) => !open)}
          aria-label="Открыть меню"
          aria-expanded={menuOpen}
        >
          <i /><i />
        </button>
      </header>
      <nav className={`mobile-menu ${menuOpen ? "open" : ""}`}>
        {[
          ["География", "#mobile-geography"],
          ["Процесс", "#mobile-process"],
          ["Кейсы", "#mobile-cases"],
          ["Оставить заявку", "#mobile-lead"],
        ].map(([label, href]) => (
          <a href={href} onClick={() => setMenuOpen(false)} key={label}>{label}</a>
        ))}
      </nav>

      <section className="mobile-hero" id="mobile-top">
        <div className="mobile-hero-shade" />
        <div className="mobile-hero-logo">
          <img src="/logo.svg" alt="Autoferma" />
          <span>АВТОМОБИЛИ БЕЗ ГРАНИЦ</span>
        </div>
        <div className="mobile-hero-message" key={heroIndex}>
          <span>{message.leftEyebrow}</span>
          <strong>{message.leftTitle}</strong>
          <em>{message.rightTitle}</em>
        </div>
        <div className="mobile-hero-bottom">
          <h1>Подбор и доставка автомобилей по всему миру</h1>
          <p>Проверка, покупка, документы и передача под ключ.</p>
          <a href="#mobile-lead">Получить расчёт <span>↗</span></a>
        </div>
      </section>

      <section className="mobile-map-section" id="mobile-geography">
        <div className="mobile-stats">
          {stats.map((item) => (
            <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>
          ))}
        </div>
        <WorldRoutesMap
          countries={countries}
          initialCountry={initialCountry}
          variant="mobile"
        />
      </section>

      <section className="mobile-process" id="mobile-process">
        <div className="mobile-process-heading">
          <span className="section-kicker">ПРОЗРАЧНЫЙ ПРОЦЕСС</span>
          <h2>Полный цикл.<br />Одна команда.</h2>
        </div>
        <div
          className="mobile-process-visual"
          style={{ backgroundPosition: activeStep.imagePosition }}
          key={activeStep.number}
        >
          <div><span>ЭТАП {activeStep.number}</span><strong>{activeStep.title}</strong><p>{activeStep.text}</p></div>
        </div>
        <div className="mobile-process-tabs">
          {processSteps.map((step, index) => (
            <button
              key={step.number}
              type="button"
              className={index === processIndex ? "active" : ""}
              onClick={() => setProcessIndex(index)}
              aria-label={step.title}
            >
              <i />
              <span>{step.number}</span>
            </button>
          ))}
        </div>
        <a className="mobile-outline-button" href="#mobile-lead">Обсудить автомобиль</a>
      </section>

      <section className="mobile-cases" id="mobile-cases">
        <span className="section-kicker">РЕАЛЬНЫЕ МАРШРУТЫ</span>
        <h2>Доставленные автомобили</h2>
        <div className="mobile-case-list">
          {cases.map((item, index) => (
            <article key={item.model} style={{ backgroundPosition: item.position }}>
              <span>0{index + 1} · {item.model}</span>
              <div><strong>{item.route}</strong><small>◷ {item.time} · ◇ {item.service}</small></div>
            </article>
          ))}
        </div>
        <a className="mobile-primary-button" href="#mobile-lead">Получить подборку</a>
      </section>

      <section className="mobile-partnership" id="mobile-partnership">
        <div className="mobile-partnership-logo"><img src="/logo.svg" alt="Autoferma" /></div>
        <span className="section-kicker">МЕДИАПАРТНЁРСТВО</span>
        <h2>Вместе с Автоферма_</h2>
        <p>Автомобильная экспертиза и аудитория, которая ценит честный подход.</p>
        <div className="mobile-audience">
          <div><strong>440 000</strong><span>Instagram</span></div>
          <div><strong>330 000</strong><span>TikTok</span></div>
        </div>
      </section>

      <section className="mobile-lead" id="mobile-lead">
        <LeadForm variant="mobile" />
      </section>

      <footer className="mobile-footer"><strong>autoferma</strong><span>© 2026</span></footer>
      <SocialDock variant="mobile" />
    </main>
  );
}

export function AutofermaSite(props: AutofermaSiteProps) {
  return (
    <>
      <DesktopSite {...props} />
      <MobileSite {...props} />
    </>
  );
}
