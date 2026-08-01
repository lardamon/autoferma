import { withBasePath } from "./deployment";

export const brand = {
  name: "autoferma",
  telegramUrl: "#lead",
  whatsappUrl: "https://wa.me/77087477070",
};

// Временные значения — заменим на подтверждённые цифры заказчика.
export const stats = [
  { value: "480+", label: "автомобилей" },
  { value: "390+", label: "клиентов" },
  { value: "32", label: "страны" },
  { value: "35 дней", label: "средний срок" },
];

export const heroMessages = [
  {
    leftEyebrow: "ТРИ РЫНКА ЗАКУПКИ",
    leftTitle: "США · Канада · Европа",
    rightEyebrow: "МИРОВАЯ ДОСТАВКА",
    rightTitle: "В любую точку мира",
  },
  {
    leftEyebrow: "ЛЮБОЙ ЗАПРОС",
    leftTitle: "Модель и комплектация",
    rightEyebrow: "ОДНА КОМАНДА",
    rightTitle: "Полный цикл под ключ",
  },
  {
    leftEyebrow: "ПРОЗРАЧНЫЙ ПРОЦЕСС",
    leftTitle: "Сроки и смета заранее",
    rightEyebrow: "ЛИЧНОЕ СОПРОВОЖДЕНИЕ",
    rightTitle: "На каждом этапе сделки",
  },
];

export const processSteps = [
  {
    number: "01",
    title: "Подбор",
    text: "Находим автомобиль под ваш бюджет, требования и комплектацию.",
    image: withBasePath("/assets/process/01-selection.webp"),
    imagePosition: "center 54%",
  },
  {
    number: "02",
    title: "Проверка",
    text: "Проверяем историю, состояние, документы и продавца до сделки.",
    image: withBasePath("/assets/process/02-inspection.webp"),
    imagePosition: "center 54%",
  },
  {
    number: "03",
    title: "Покупка",
    text: "Согласовываем финальную стоимость и полностью контролируем оплату.",
    image: withBasePath("/assets/process/03-purchase.webp"),
    imagePosition: "center 56%",
  },
  {
    number: "04",
    title: "Доставка",
    text: "Организуем морской и наземный маршрут до нужной точки мира.",
    image: withBasePath("/assets/process/04-delivery.webp"),
    imagePosition: "center 52%",
  },
  {
    number: "05",
    title: "Таможня и документы",
    text: "Готовим растаможку, реэкспортные и сопроводительные документы.",
    image: withBasePath("/assets/process/05-customs.webp"),
    imagePosition: "center 52%",
  },
  {
    number: "06",
    title: "Передача клиенту",
    text: "Передаём автомобиль и полный комплект готовых документов.",
    image: withBasePath("/assets/process/06-handover.webp"),
    imagePosition: "center 52%",
  },
];

export const cases = [
  {
    model: "Bentley Bentayga",
    route: "США → Дубай",
    time: "34 дня",
    service: "под ключ",
    image: withBasePath("/assets/cases/bentley-bentayga.webp"),
    position: "center 50%",
  },
  {
    model: "Mercedes-Benz GLE 53 AMG Coupe",
    route: "Европа → Алматы",
    time: "28 дней",
    service: "под ключ",
    image: withBasePath("/assets/cases/mercedes-gle53.webp"),
    position: "center 48%",
  },
  {
    model: "Mercedes-Benz V300d 4MATIC",
    route: "Канада → Тбилиси",
    time: "39 дней",
    service: "под ключ",
    image: withBasePath("/assets/cases/mercedes-v300d.webp"),
    position: "center 50%",
  },
];
