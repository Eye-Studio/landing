import catalog from "../../backend/plans.json";
export type Locale = "ru" | "en";
export const tr = (locale: Locale, ru: string, en: string) =>
  locale === "ru" ? ru : en;

export const plans = [
  {
    id: "fullstack",
    name: "Fullstack",
    price: catalog.fullstack.price,
    priceUsd: catalog.fullstack.priceUsd,
    color: "peach",
    number: "01",
    roles: ["Fullstack"],
    title: [
      "Один разработчик. Весь ваш веб.",
      "One developer. Your whole web product.",
    ],
    description: [
      "Для сайта или сервиса, которому нужен свой разработчик: исправить ошибку, добавить оплату, собрать новый раздел и выложить обновление.",
      "For a website or service that needs a regular developer: fix bugs, connect payments, build a new section and ship updates.",
    ],
    items: [
      [
        "Развитие интерфейса и серверной части одним специалистом",
        "Frontend and server development by one specialist",
      ],
      [
        "Новые страницы, формы, личные кабинеты и интеграции",
        "New pages, forms, client areas and integrations",
      ],
      [
        "Исправление ошибок и работа с существующим кодом",
        "Bug fixes and maintenance of your existing code",
      ],
      [
        "Общий список задач, согласованные приоритеты и отчёт о работе",
        "Shared backlog, agreed priorities and a work report",
      ],
    ],
    fit: [
      "Когда задачи идут последовательно, а отдельная команда пока не нужна.",
      "When tasks can be delivered sequentially and a larger team is not needed yet.",
    ],
  },
  {
    id: "team",
    name: "Web team",
    price: catalog.team.price,
    priceUsd: catalog.team.priceUsd,
    color: "lime",
    number: "02",
    roles: ["Frontend", "Backend"],
    title: ["Два направления. Один продукт.", "Two disciplines. One product."],
    description: [
      "Для продукта, в котором интерфейс и сервер должны развиваться параллельно. Фронтенд и бэкенд ведут отдельные специалисты.",
      "For products where the interface and server need to evolve in parallel. Dedicated frontend and backend specialists work together.",
    ],
    items: [
      [
        "Фронтенд-разработчик для интерфейсов, адаптива и клиентской логики",
        "A frontend developer for interfaces, responsive layouts and client logic",
      ],
      [
        "Бэкенд-разработчик для API, данных и бизнес-логики",
        "A backend developer for APIs, data and business logic",
      ],
      [
        "Интеграции между вашим сервисом и внешними системами",
        "Integrations between your service and external systems",
      ],
      [
        "Совместное планирование, проверка изменений и выпуск обновлений",
        "Joint planning, change reviews and coordinated releases",
      ],
    ],
    fit: [
      "Когда растёт объём задач и ждать, пока один человек переключится, уже неудобно.",
      "When the backlog grows and one person switching between disciplines slows things down.",
    ],
  },
  {
    id: "studio",
    name: "Product team",
    price: catalog.studio.price,
    priceUsd: catalog.studio.priceUsd,
    color: "lavender",
    number: "03",
    roles: ["Frontend", "Backend", "Mobile", "DevOps"],
    title: [
      "Веб, мобилка и всё под капотом.",
      "Web, mobile and everything underneath.",
    ],
    description: [
      "Для продукта с несколькими платформами: сайт, приложение, сервер и инфраструктура развиваются одной командой.",
      "For a product across platforms: website, mobile app, server and infrastructure evolve as one team.",
    ],
    items: [
      [
        "Фронтенд и бэкенд — отдельные специалисты",
        "Separate frontend and backend specialists",
      ],
      [
        "Мобильный разработчик для приложения и его развития",
        "A mobile developer for your app and its ongoing development",
      ],
      [
        "DevOps: окружения, CI/CD, мониторинг и инфраструктура",
        "DevOps: environments, CI/CD, monitoring and infrastructure",
      ],
      [
        "Согласованные релизы веба, API и мобильного приложения",
        "Coordinated web, API and mobile releases",
      ],
    ],
    fit: [
      "Когда нужно развивать продукт целиком, а не собирать подрядчиков по одному.",
      "When you need to develop the whole product without coordinating separate contractors.",
    ],
  },
] as const;

export type Project = {
  id: string;
  name: string;
  domain: string;
  color: string;
  image: string;
  logo?: string;
  category: [string, string];
  title: [string, string];
  intro: [string, string];
  features: Array<[[string, string], [string, string]]>;
  stack: string[];
};

export const projects: Project[] = [
  {
    id: "whoisit",
    name: "Кто Там",
    domain: "whoisit.site",
    color: "peach",
    image: "/project-whoisit-shot.jpg",
    logo: "/project-whoisit.png",
    category: ["Общение · Web / iOS / Android", "Social · Web / iOS / Android"],
    title: ["Свои становятся ближе.", "Bring your people closer."],
    intro: [
      "Видеозвонки и живая геопозиция для друзей. Кто Там помогает увидеться, найти друг друга и встретиться — в браузере и мобильных приложениях.",
      "Video calls and live location for friends. WhoIsIt helps people see each other, find each other and meet up, across browsers and mobile apps.",
    ],
    features: [
      [
        ["Видеозвонки", "Video conversations"],
        [
          "Звонки друзьям вживую, без длинных переписок. Продукт объединяет видеосвязь и привычные сценарии общения.",
          "Live calls with friends instead of long message threads. Video belongs alongside everyday conversations.",
        ],
      ],
      [
        ["Встречи рядом", "Nearby encounters"],
        [
          "Живая геопозиция помогает друзьям найти друг друга. Доступ к местоположению остаётся под контролем пользователя.",
          "Live location helps friends find each other, with location sharing under the user’s control.",
        ],
      ],
      [
        ["Несколько платформ", "Across platforms"],
        [
          "Веб-версия и мобильные клиенты с общей серверной частью. Интерфейсы учитывают особенности каждого устройства.",
          "Web and mobile clients share the same backend, with interfaces adapted to each device.",
        ],
      ],
    ],
    stack: ["Web", "iOS", "Android", "Real-time video", "Backend"],
  },
  {
    id: "watch",
    name: "Watch",
    domain: "watch.net.ru",
    color: "blue",
    image: "/project-watch-shot.jpg",
    logo: "/project-watch.svg",
    category: [
      "Совместный просмотр · Web / Mobile / TV",
      "Watch together · Web / Mobile / TV",
    ],
    title: [
      "Один фильм. Одна комната. Даже на расстоянии.",
      "One film. One room. Even miles apart.",
    ],
    intro: [
      "Watch собирает людей вокруг видео. Создайте комнату, пригласите друзей и смотрите вместе: воспроизведение синхронизируется, а общение остаётся рядом.",
      "Watch brings people together around video. Create a room, invite friends and watch together with synchronized playback and conversation alongside it.",
    ],
    features: [
      [
        ["Общая комната", "A shared room"],
        [
          "Комната объединяет зрителей и состояние просмотра. Участники смотрят один момент, а не пытаются одновременно нажать play.",
          "A room brings viewers and playback state together. Everyone watches the same moment without counting down to press play.",
        ],
      ],
      [
        ["Синхронный просмотр", "Synchronized playback"],
        [
          "Воспроизведение, пауза и перемотка согласованы между участниками. Это основа продукта, вокруг которой строится интерфейс.",
          "Playback, pauses and seeking stay coordinated between participants. The interface is built around this shared experience.",
        ],
      ],
      [
        ["Общение и устройства", "Conversation and devices"],
        [
          "Видеосвязь, реакции и доступ с веба, мобильных устройств и телевизора. Не нужно выбирать между просмотром и разговором.",
          "Video calls, reactions and access across web, mobile and TV. Watching and talking belong in the same place.",
        ],
      ],
    ],
    stack: ["Web", "iOS", "Android", "TV", "WebRTC", "Synchronized video"],
  },
  {
    id: "airengine",
    name: "Air Engine",
    domain: "airengine.tech",
    color: "lavender",
    image: "/project-airengine-shot.jpg",
    category: [
      "3D-технологии · Оптика / Real-time",
      "3D technology · Optics / Real-time",
    ],
    title: [
      "Камера — часть виртуального мира.",
      "The camera is part of the virtual world.",
    ],
    intro: [
      "Air Engine — проект реалтайм 3D-движка с трассировкой путей и оптической симуляцией. Здесь работа идёт не только над интерфейсом, но и над самой технологией изображения.",
      "Air Engine is a real-time 3D engine project with path tracing and optical simulation. The work goes beyond an interface to the technology that creates the image itself.",
    ],
    features: [
      [
        ["Оптика в реальном времени", "Real-time optics"],
        [
          "Фокусное расстояние, диафрагма, фокус и выдержка меняют характер кадра. Камера становится инструментом внутри сцены.",
          "Focal length, aperture, focus and shutter speed shape the image. The camera becomes a tool inside the scene.",
        ],
      ],
      [
        ["От движка к игре", "From engine to game"],
        [
          "Ground — первая игра на Air Engine: космос, гравитация и возвращение на Землю. Отдельный мир, построенный на собственной технологии.",
          "Ground is the first game on Air Engine: space, gravity and a return to Earth. A world built on its own technology.",
        ],
      ],
      [
        ["Проект в разработке", "A project in development"],
        [
          "Движок развивается; команда готовит открытие исходного кода. Публичный сайт показывает направление и текущие эксперименты.",
          "The engine is evolving and its source release is being prepared. The public website shows its direction and current experiments.",
        ],
      ],
    ],
    stack: ["Real-time 3D", "Path tracing", "Optical simulation", "Ground"],
  },
];
