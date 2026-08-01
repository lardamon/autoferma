"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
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

function useHeroScroll() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));
      const tension = 1 - Math.pow(1 - progress, 3);
      hero.style.setProperty("--hero-scale", `${1 + tension * 0.14}`);
      hero.style.setProperty("--hero-blur", `${tension * 6}px`);
      hero.style.setProperty("--hero-shift", `${tension * 28}px`);
      hero.style.setProperty("--hero-fade", `${1 - tension * 0.34}`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return heroRef;
}

function useRevealEffects() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    document.documentElement.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.13, rootMargin: "0px 0px -7%" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove("reveal-ready");
    };
  }, []);
}

function PremiumCursor() {
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let frame = 0;
    document.documentElement.classList.add("custom-cursor-ready");

    const render = () => {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      frame = window.requestAnimationFrame(render);
    };
    const move = (event: PointerEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      document.documentElement.classList.add("cursor-visible");
    };
    const leave = () => document.documentElement.classList.remove("cursor-visible");
    const over = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const interactive = target?.closest("a, button, select, .desktop-case-card");
      document.documentElement.classList.toggle("cursor-hover", Boolean(interactive));
    };
    const down = () => document.documentElement.classList.add("cursor-down");
    const up = () => document.documentElement.classList.remove("cursor-down");

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    frame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.documentElement.classList.remove(
        "custom-cursor-ready",
        "cursor-visible",
        "cursor-hover",
        "cursor-down",
      );
    };
  }, []);

  return (
    <div className="premium-cursor" aria-hidden="true">
      <span className="premium-cursor-dot" ref={dotRef} />
      <span className="premium-cursor-ring" ref={ringRef} />
    </div>
  );
}

function SocialDock({ variant }: { variant: "desktop" | "mobile" }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={`${variant}-social-dock`} aria-label="Быстрая связь">
      <button
        type="button"
        className="dock-scroll-top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Наверх страницы"
        title="Наверх"
        style={{ "--scroll-progress": `${progress * 360}deg` } as CSSProperties}
      >
        <i />
      </button>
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
  const heroRef = useHeroScroll();
  const message = heroMessages[heroIndex];
  const activeStep = processSteps[processIndex];

  return (
    <main className="desktop-site">
      <header className="desktop-header">
        <a className="desktop-wordmark" href="#top" aria-label="autoferma">
          AUTOFERMA
        </a>
        <nav aria-label="Основная навигация">
          <a href="#geography">География</a>
          <a href="#process">Процесс</a>
          <a href="#cases">Кейсы</a>
          <a href="#socials">Соцсети</a>
        </nav>
        <a className="desktop-header-cta" href="#lead">
          Оставить заявку
        </a>
      </header>

      <section className="desktop-hero" id="top" ref={heroRef}>
        <div className="desktop-hero-media" aria-hidden="true" />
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
        <div className="desktop-stats" data-reveal="up">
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
          data-reveal="left"
        >
          <div className="desktop-process-visual-label">
            <span>ЭТАП {activeStep.number}</span>
            <strong>{activeStep.title}</strong>
            <p>{activeStep.text}</p>
          </div>
        </div>
        <div className="desktop-process-content" data-reveal="right">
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
        <div className="desktop-section-heading" data-reveal="up">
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
              data-reveal="up"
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

      <section className="desktop-socials" id="socials">
        <div className="desktop-socials-copy" data-reveal="left">
          <span className="section-kicker">AUTOFERMA В СОЦСЕТЯХ</span>
          <h2>Нас смотрят.<br />Нам доверяют.</h2>
          <p>
            Обзоры автомобилей, разборы рынка и честный взгляд на покупку
            премиальных машин без границ.
          </p>
          <span className="desktop-socials-handle">@autoferma_</span>
        </div>
        <div className="desktop-socials-audience" data-reveal="right">
          <div className="desktop-social-card desktop-social-card-instagram">
            <span>INSTAGRAM</span>
            <strong>440 000</strong>
            <small>подписчиков</small>
            <i>01</i>
          </div>
          <div className="desktop-social-card desktop-social-card-tiktok">
            <span>TIKTOK</span>
            <strong>330 000</strong>
            <small>подписчиков</small>
            <i>02</i>
          </div>
          <div className="desktop-socials-total">
            <span>ОБЩАЯ АУДИТОРИЯ</span>
            <strong>770 000+</strong>
          </div>
        </div>
      </section>

      <section className="desktop-lead" id="lead">
        <div className="desktop-lead-aside" data-reveal="left">
          <span className="section-kicker">НАЧАТЬ ПОДБОР</span>
          <h2>Ваш следующий автомобиль может быть где угодно</h2>
          <p>Мы найдём его и доставим к вам.</p>
          <div className="desktop-lead-contact-placeholder">
            <span>Контакты будут добавлены позже</span>
            <strong>Ответим в удобном мессенджере</strong>
          </div>
        </div>
        <div data-reveal="right"><LeadForm variant="desktop" /></div>
      </section>

      <footer className="desktop-footer">
        <strong>AUTOFERMA</strong>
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
  const heroRef = useHeroScroll();
  const message = heroMessages[heroIndex];
  const activeStep = processSteps[processIndex];

  return (
    <main className="mobile-site">
      <header className="mobile-header">
        <a href="#mobile-top" className="mobile-wordmark">AUTOFERMA</a>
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
          ["Соцсети", "#mobile-socials"],
          ["Оставить заявку", "#mobile-lead"],
        ].map(([label, href]) => (
          <a href={href} onClick={() => setMenuOpen(false)} key={label}>{label}</a>
        ))}
      </nav>

      <section className="mobile-hero" id="mobile-top" ref={heroRef}>
        <div className="mobile-hero-media" aria-hidden="true" />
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
        <div className="mobile-stats" data-reveal="up">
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
        <div className="mobile-process-heading" data-reveal="up">
          <span className="section-kicker">ПРОЗРАЧНЫЙ ПРОЦЕСС</span>
          <h2>Полный цикл.<br />Одна команда.</h2>
        </div>
        <div
          className="mobile-process-visual"
          style={{ backgroundPosition: activeStep.imagePosition }}
          key={activeStep.number}
          data-reveal="up"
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

      <section className="mobile-socials" id="mobile-socials">
        <div data-reveal="up">
          <span className="section-kicker">AUTOFERMA В СОЦСЕТЯХ</span>
          <h2>Нас смотрят.<br />Нам доверяют.</h2>
          <p>Обзоры автомобилей, рынок и честный подход к выбору премиальных машин.</p>
          <span className="mobile-socials-handle">@autoferma_</span>
        </div>
        <div className="mobile-audience" data-reveal="up">
          <div><span>Instagram</span><strong>440 000</strong><small>подписчиков</small></div>
          <div><span>TikTok</span><strong>330 000</strong><small>подписчиков</small></div>
        </div>
      </section>

      <section className="mobile-lead" id="mobile-lead">
        <LeadForm variant="mobile" />
      </section>

      <footer className="mobile-footer"><strong>AUTOFERMA</strong><span>© 2026</span></footer>
      <SocialDock variant="mobile" />
    </main>
  );
}

export function AutofermaSite(props: AutofermaSiteProps) {
  useRevealEffects();

  return (
    <>
      <PremiumCursor />
      <DesktopSite {...props} />
      <MobileSite {...props} />
    </>
  );
}
