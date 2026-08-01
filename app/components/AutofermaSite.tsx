"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { CountryOption } from "../page";
import { withBasePath } from "../deployment";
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
  const contrastDotRef = useRef<HTMLSpanElement>(null);
  const contrastRingRef = useRef<HTMLSpanElement>(null);
  const contrastLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const contrastDot = contrastDotRef.current;
    const contrastRing = contrastRingRef.current;
    const contrastLayer = contrastLayerRef.current;
    if (!dot || !ring || !contrastDot || !contrastRing || !contrastLayer) return;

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
      contrastDot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      contrastRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      frame = window.requestAnimationFrame(render);
    };
    const updateContrastMask = (x: number, y: number) => {
      const radius = 25;
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>("[data-cursor-contrast]"),
      );
      const target = targets.find((element) => {
        if (
          element.dataset.cursorContrast === "hover" &&
          !element.matches(":hover")
        ) {
          return false;
        }
        const rect = element.getBoundingClientRect();
        return (
          x + radius >= rect.left &&
          x - radius <= rect.right &&
          y + radius >= rect.top &&
          y - radius <= rect.bottom
        );
      });

      if (!target) {
        contrastLayer.style.clipPath = "inset(0 100% 100% 0)";
        return;
      }

      const rect = target.getBoundingClientRect();
      const top = Math.max(0, rect.top);
      const right = Math.max(0, window.innerWidth - Math.min(window.innerWidth, rect.right));
      const bottom = Math.max(0, window.innerHeight - Math.min(window.innerHeight, rect.bottom));
      const left = Math.max(0, rect.left);
      contrastLayer.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px)`;
    };
    const move = (event: PointerEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      updateContrastMask(mouseX, mouseY);
      document.documentElement.classList.add("cursor-visible");
    };
    const leave = () => {
      document.documentElement.classList.remove("cursor-visible");
      contrastLayer.style.clipPath = "inset(0 100% 100% 0)";
    };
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
      <div className="premium-cursor-contrast" ref={contrastLayerRef}>
        <span className="premium-cursor-dot" ref={contrastDotRef} />
        <span className="premium-cursor-ring" ref={contrastRingRef} />
      </div>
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
        <img src={withBasePath("/assets/icons/telegram.svg")} alt="" />
      </a>
      <a
        href={brand.whatsappUrl}
        aria-label="WhatsApp"
        title="WhatsApp"
        target="_blank"
        rel="noreferrer"
      >
        <img src={withBasePath("/assets/icons/whatsapp.svg")} alt="" />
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
        <a
          className="desktop-header-cta"
          href="#lead"
          data-cursor-contrast="hover"
        >
          Оставить заявку
        </a>
      </header>

      <section className="desktop-hero" id="top" ref={heroRef}>
        <div
          className="desktop-hero-media"
          aria-hidden="true"
          style={{ backgroundImage: `url("${withBasePath("/assets/hero.webp")}")` }}
        />
        <div className="desktop-hero-shade" />
        <div className="desktop-hero-stage">
          <div className="desktop-hero-message desktop-hero-message-left" key={`left-${heroIndex}`}>
            <span>{message.leftEyebrow}</span>
            <strong>{message.leftTitle}</strong>
          </div>
          <div className="desktop-hero-logo-wrap">
            <img src={withBasePath("/logo.svg")} alt="Autoferma" />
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
          <a
            className="desktop-primary-button"
            href="#lead"
            data-cursor-contrast="always"
          >
            Получить расчёт <span>↗</span>
          </a>
        </div>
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
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(6,14,23,.08), rgba(6,14,23,.9)), url(${activeStep.image})`,
            backgroundPosition: activeStep.imagePosition,
          }}
          key={activeStep.number}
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
            Примеры задач, которые мы решаем для клиентов по всему миру.
          </p>
        </div>
        <div className="desktop-case-grid">
          {cases.map((item, index) => (
            <article
              className={`desktop-case-card desktop-case-card-${index + 1}`}
              key={item.model}
              data-reveal="up"
            >
              <img
                className="desktop-case-image"
                src={item.image}
                alt={item.model}
                style={{ objectPosition: item.position }}
              />
              <div className="desktop-case-shade" />
              <div className="desktop-case-index">0{index + 1}</div>
              <div className="desktop-case-meta">
                <span>{item.model}</span>
                <strong>{item.route}</strong>
                <div>
                  <small><img src={withBasePath("/assets/icons/calendar.svg")} alt="" />{item.time}</small>
                  <small><img src={withBasePath("/assets/icons/key.svg")} alt="" />{item.service}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
        <a
          className="desktop-primary-button desktop-cases-cta"
          href="#lead"
          data-cursor-contrast="always"
        >
          Получить подборку <span>↗</span>
        </a>
      </section>

      <section
        className="desktop-socials"
        id="socials"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(7, 16, 26, .97) 0 38%, rgba(7, 16, 26, .67) 66%, rgba(7, 16, 26, .86)), linear-gradient(180deg, rgba(7, 16, 26, .22), rgba(7, 16, 26, .94)), url("${withBasePath("/assets/social/studio-background.webp")}")`,
        }}
      >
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
          <a
            className="desktop-social-card desktop-social-card-instagram"
            href="https://www.instagram.com/autoferma_/"
            target="_blank"
            rel="noreferrer"
            aria-label="Открыть Instagram Autoferma"
          >
            <span>INSTAGRAM · @AUTOFERMA_</span>
            <div className="desktop-social-card-screen">
              <img src={withBasePath("/assets/social/instagram-profile.webp")} alt="Профиль Autoferma в Instagram" />
            </div>
            <div className="desktop-social-card-caption">
              <strong>415 000+</strong>
              <small>подписчиков</small>
              <i>↗</i>
            </div>
          </a>
          <a
            className="desktop-social-card desktop-social-card-tiktok"
            href="https://www.tiktok.com/@autoferma"
            target="_blank"
            rel="noreferrer"
            aria-label="Открыть TikTok Autoferma"
          >
            <span>TIKTOK · @AUTOFERMA</span>
            <div className="desktop-social-card-screen">
              <img src={withBasePath("/assets/social/tiktok-profile.webp")} alt="Профиль Autoferma в TikTok" />
            </div>
            <div className="desktop-social-card-caption">
              <strong>550 000+</strong>
              <small>подписчиков</small>
              <i>↗</i>
            </div>
          </a>
          <div className="desktop-socials-total">
            <span>ДВА КАНАЛА · ОДИН ПОДХОД</span>
            <strong>Автомобили без границ</strong>
          </div>
        </div>
      </section>

      <section className="desktop-lead" id="lead">
        <div className="desktop-lead-aside" data-reveal="left">
          <span className="section-kicker">НАЧАТЬ ПОДБОР</span>
          <h2>Ваш следующий автомобиль может быть где угодно</h2>
          <p>Мы найдём его и доставим к вам.</p>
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
        <div
          className="mobile-hero-media"
          aria-hidden="true"
          style={{ backgroundImage: `url("${withBasePath("/assets/hero.webp")}")` }}
        />
        <div className="mobile-hero-shade" />
        <div className="mobile-hero-logo">
          <img src={withBasePath("/logo.svg")} alt="Autoferma" />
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
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(6,14,23,.06), rgba(6,14,23,.92)), url(${activeStep.image})`,
            backgroundPosition: activeStep.imagePosition,
          }}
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
        <p className="mobile-cases-intro">Примеры задач, которые мы решаем для клиентов по всему миру.</p>
        <div className="mobile-case-list">
          {cases.map((item, index) => (
            <article key={item.model} data-reveal="up">
              <img className="mobile-case-image" src={item.image} alt={item.model} style={{ objectPosition: item.position }} />
              <div className="mobile-case-shade" />
              <span>0{index + 1} · {item.model}</span>
              <div className="mobile-case-meta">
                <strong>{item.route}</strong>
                <small>
                  <span><img src={withBasePath("/assets/icons/calendar.svg")} alt="" />{item.time}</span>
                  <span><img src={withBasePath("/assets/icons/key.svg")} alt="" />{item.service}</span>
                </small>
              </div>
            </article>
          ))}
        </div>
        <a className="mobile-primary-button" href="#mobile-lead">Получить подборку</a>
      </section>

      <section
        className="mobile-socials"
        id="mobile-socials"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(7,16,26,.48), rgba(7,16,26,.97)), url("${withBasePath("/assets/social/studio-background.webp")}")`,
        }}
      >
        <div data-reveal="up">
          <span className="section-kicker">AUTOFERMA В СОЦСЕТЯХ</span>
          <h2>Нас смотрят.<br />Нам доверяют.</h2>
          <p>Обзоры автомобилей, рынок и честный подход к выбору премиальных машин.</p>
          <span className="mobile-socials-handle">@autoferma_</span>
        </div>
        <div className="mobile-audience" data-reveal="up">
          <a href="https://www.instagram.com/autoferma_/" target="_blank" rel="noreferrer" aria-label="Открыть Instagram Autoferma">
            <span>Instagram · @autoferma_</span>
            <div><img src={withBasePath("/assets/social/instagram-profile.webp")} alt="Профиль Autoferma в Instagram" /></div>
            <strong>415 000+</strong><small>подписчиков · открыть ↗</small>
          </a>
          <a href="https://www.tiktok.com/@autoferma" target="_blank" rel="noreferrer" aria-label="Открыть TikTok Autoferma">
            <span>TikTok · @autoferma</span>
            <div><img src={withBasePath("/assets/social/tiktok-profile.webp")} alt="Профиль Autoferma в TikTok" /></div>
            <strong>550 000+</strong><small>подписчиков · открыть ↗</small>
          </a>
        </div>
        <div className="mobile-socials-note" data-reveal="up"><span>ДВА КАНАЛА · ОДИН ПОДХОД</span><strong>Автомобили без границ</strong></div>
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
