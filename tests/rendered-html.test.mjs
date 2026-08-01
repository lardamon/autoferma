import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Autoferma landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ru">/i);
  assert.match(html, /<title>autoferma — автомобили без границ<\/title>/i);
  assert.match(html, /Премиальные автомобили с полным сопровождением сделки/);
  assert.match(html, /Bentley Bentayga/);
  assert.match(html, /Mercedes-Benz GLE 53 AMG Coupe/);
  assert.match(html, /Mercedes-Benz V300d 4MATIC/);
  assert.match(html, /415 000\+/);
  assert.match(html, /550 000\+/);
  assert.match(html, /https:\/\/www\.instagram\.com\/autoferma_\//);
  assert.match(html, /https:\/\/www\.tiktok\.com\/@autoferma/);
  assert.match(html, /https:\/\/wa\.me\/77087477070/);
  assert.doesNotMatch(html, /SCROLL/);
  assert.doesNotMatch(html, /Контакты будут добавлены позже/);
  assert.doesNotMatch(html, /ОБЩАЯ АУДИТОРИЯ/);
});

test("ships optimized visual assets and independent mobile styling", async () => {
  const [component, css, siteData, leadRoute, telegramWebhook] = await Promise.all([
    readFile(new URL("../app/components/AutofermaSite.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/siteData.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/lead/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/telegram/webhook/route.ts", import.meta.url), "utf8"),
  ]);

  assert.match(component, /className="desktop-site"/);
  assert.match(component, /className="mobile-site"/);
  assert.match(css, /@media \(max-width: 767px\)/);
  assert.match(css, /url\("\/assets\/hero\.webp"\)/);
  assert.match(css, /studio-background\.webp/);
  assert.match(css, /premium-cursor-contrast/);
  assert.doesNotMatch(css, /premium-cursor-ring::before/);
  assert.match(siteData, /\/assets\/process\/01-selection\.webp/);
  assert.match(siteData, /\/assets\/process\/06-handover\.webp/);
  assert.match(leadRoute, /Взять в работу/);
  assert.match(telegramWebhook, /В работе/);

  const assets = [
    "../public/assets/hero.webp",
    "../public/assets/social/instagram-profile.webp",
    "../public/assets/social/tiktok-profile.webp",
    "../public/assets/cases/bentley-bentayga.webp",
    "../public/assets/cases/mercedes-gle53.webp",
    "../public/assets/cases/mercedes-v300d.webp",
    "../public/assets/icons/calendar.svg",
    "../public/assets/icons/key.svg",
    "../public/assets/icons/telegram.svg",
    "../public/assets/icons/whatsapp.svg",
  ];
  await Promise.all(assets.map((asset) => access(new URL(asset, import.meta.url))));
});
