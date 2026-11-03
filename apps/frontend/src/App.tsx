import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import type { Account, Order, User } from "./api";
import { plans, projects, tr } from "./content";
import type { Locale, Project } from "./content";
import "./App.css";

const money = (value: number, locale: Locale) =>
  new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US").format(value);
const planAmount = (
  plan: { price: number; priceUsd: number },
  locale: Locale,
) => money(locale === "en" ? plan.priceUsd : plan.price, locale);
const currencySymbol = (locale: Locale) => (locale === "en" ? "$" : "₽");
const selectedPlan = () => {
  const id = new URLSearchParams(window.location.search).get("plan");
  return plans.find((p) => p.id === id)?.id || "fullstack";
};
function Arrow() {
  return <span aria-hidden="true">↗</span>;
}
function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      return localStorage.getItem("eye-locale") === "en" ? "en" : "ru";
    } catch {
      return "ru";
    }
  });
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  const project = projects.find((p) => path === `/projects/${p.id}`);
  const t = (ru: string, en: string) => tr(locale, ru, en);
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem("eye-locale", locale);
    } catch {
      /* Storage is optional. */
    }
    document.title = project
      ? `${project.name} — Eye Studio`
      : path === "/"
        ? tr(
            locale,
            "Eye Studio — разработка и поддержка продуктов",
            "Eye Studio — product development and support",
          )
        : tr(
            locale,
            "Кабинет клиента — Eye Studio",
            "Client account — Eye Studio",
          );
  }, [locale, path, project]); // title follows the current page and language
  useEffect(() => {
    const listener = () => setScrolled(window.scrollY > 72);
    listener();
    window.addEventListener("scroll", listener, { passive: true });
    return () => window.removeEventListener("scroll", listener);
  }, []);
  useEffect(() => {
    // Deep links are mounted by React after the browser's initial anchor lookup.
    if (!window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      try {
        document
          .getElementById(decodeURIComponent(window.location.hash.slice(1)))
          ?.scrollIntoView({ behavior: "instant" });
      } catch {
        /* Ignore malformed fragments. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [path]);
  const accountPage = [
    "/account",
    "/register",
    "/login",
    "/payment/return",
  ].includes(path);
  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <a href="/" className="header-brand" aria-label="Eye Studio">
          <img src="/eye-logo.png" alt="Eye Studio" />
        </a>
        <nav
          className={menu ? "nav-open" : ""}
          aria-label={t("Основное меню", "Main navigation")}
        >
          <a href="/#work" onClick={() => setMenu(false)}>
            {t("Проекты", "Work")}
          </a>
          <a href="/#services" onClick={() => setMenu(false)}>
            {t("Что делаем", "Services")}
          </a>
          <a href="/#plans" onClick={() => setMenu(false)}>
            {t("Подписки", "Plans")}
          </a>
          <a href="/#contact" onClick={() => setMenu(false)}>
            {t("Контакты", "Contact")}
          </a>
        </nav>
        <div className="header-tools">
          <div className="locale-switch" aria-label={t("Язык", "Language")}>
            <button
              type="button"
              aria-pressed={locale === "ru"}
              onClick={() => setLocale("ru")}
            >
              RU
            </button>
            <span>/</span>
            <button
              type="button"
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
            >
              EN
            </button>
          </div>
          <a className="account-link" href="/account">
            {t("Кабинет", "Account")} <Arrow />
          </a>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menu}
            aria-label={
              menu
                ? t("Закрыть меню", "Close menu")
                : t("Открыть меню", "Open menu")
            }
            onClick={() => setMenu(!menu)}
          >
            {menu ? "×" : "☰"}
          </button>
        </div>
      </header>
      {path === "/" ? (
        <Home locale={locale} scrolled={scrolled} />
      ) : project ? (
        <CaseStudy project={project} locale={locale} />
      ) : accountPage ? (
        <ClientArea locale={locale} path={path} />
      ) : (
        <main className="not-found wrap">
          <p className="eyebrow">404</p>
          <h1>{t("Здесь пока пусто.", "Nothing here yet.")}</h1>
          <a className="button dark" href="/">
            {t("На главную", "Go home")} <Arrow />
          </a>
        </main>
      )}
      <footer className="wrap footer">
        <a className="footer-wordmark" href="/">
          eye<span>studio</span>
          <span className="brand-dot" />
        </a>
        <p>
          {t(
            "Делаем. Запускаем. Остаёмся рядом.",
            "Build. Launch. Keep going.",
          )}
        </p>
        <a href="mailto:info@eye-studio.ru">
          info@eye-studio.ru <Arrow />
        </a>
        <span className="copyright">
          © {new Date().getFullYear()} Eye Studio
        </span>
      </footer>
    </>
  );
}

function Home({ locale, scrolled }: { locale: Locale; scrolled: boolean }) {
  const t = (ru: string, en: string) => tr(locale, ru, en);
  return (
    <main>
      <section className="hero wrap" id="top">
        <div className="hero-topline">
          <span className="eyebrow">
            <i className="status-dot" />{" "}
            {t("СТУДИЯ РАЗРАБОТКИ", "PRODUCT DEVELOPMENT STUDIO")}
          </span>
          <span className="small-note">Web · Mobile · Infrastructure</span>
        </div>
        <div className="hero-art">
          <span className="floating-note note-one">
            {t("От идеи", "From an idea")} <span>↘</span>
          </span>
          <img
            className={`hero-eye ${scrolled ? "shrink" : ""}`}
            src="/eye-logo.png"
            alt="Eye Studio"
          />
          <span className="floating-note note-two">
            {t("до релиза.", "to release.")} <span>✳</span>
          </span>
        </div>
        <h1>
          {t("Ваш следующий", "Your next")}
          <br />
          <span className="orange-text">
            {t("работающий продукт.", "working product.")}
          </span>
        </h1>
        <div className="hero-bottom">
          <p>
            {t(
              "Сайт, приложение, сервис. Придумаем, спроектируем и разработаем под ключ. А после запуска — будем развивать вместе с вами.",
              "A website, app or service. We design and build it from the ground up. After launch, we stay to help it grow.",
            )}
          </p>
          <div className="hero-actions">
            <a className="button dark" href="#contact">
              {t("Обсудить проект", "Discuss a project")} <Arrow />
            </a>
            <a className="text-link" href="#work">
              {t("Смотреть работы", "Explore our work")} ↓
            </a>
          </div>
        </div>
      </section>
      <section className="section wrap" id="work">
        <SectionHeading
          number="01"
          label={t("СДЕЛАНО У НАС", "SELECTED WORK")}
          title={t(
            "Продукты, которые можно открыть.",
            "Products you can actually open.",
          )}
          text={t(
            "Не концепты для красивой презентации. Общение, совместный просмотр и собственная 3D-технология — три разных задачи, в которые мы погрузились целиком.",
            "Not concepts for a presentation. Conversations, watching together and our own 3D technology — three different challenges we took on in depth.",
          )}
        />
        <div className="work-list">
          {projects.map((project, i) => (
            <a
              className={`work-card ${project.color}`}
              key={project.id}
              href={`/projects/${project.id}`}
            >
              <div className="work-copy">
                <span className="eyebrow">
                  0{i + 1} / {project.category[locale === "ru" ? 0 : 1]}
                </span>
                <h3>{project.name}</h3>
                <p>{project.title[locale === "ru" ? 0 : 1]}</p>
                <span className="work-link">
                  {t("Разобрать проект", "Inside the project")} <Arrow />
                </span>
                <div className="work-tags">
                  {project.stack.slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>
              <div className="work-image">
                <div className="browser-chrome">
                  <i />
                  <i />
                  <i />
                  <span>{project.domain}</span>
                </div>
                <img
                  src={project.image}
                  alt={t(
                    `Актуальная страница ${project.name}`,
                    `${project.name} website`,
                  )}
                  loading="lazy"
                />
                <span className="image-arrow">
                  <Arrow />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
      <section className="services-zone" id="services">
        <div className="wrap section">
          <SectionHeading
            number="02"
            label={t(
              "ОТ ПЕРВОГО ЭСКИЗА ДО ПРОДА",
              "FROM FIRST SKETCH TO PRODUCTION",
            )}
            title={t(
              "Не только нарисовать. Сделать, чтобы работало.",
              "More than a design. Something that works.",
            )}
          />
          <div className="services-grid">
            {[
              [
                "↗",
                t("Сайты и веб-сервисы", "Websites & web services"),
                t(
                  "Лендинг, личный кабинет, каталог или целый сервис. Продумываем путь пользователя, делаем интерфейс и серверную часть.",
                  "A landing page, account area, catalog or an entire service. We design the user journey and build both interface and backend.",
                ),
                "React / TypeScript / API",
              ],
              [
                "◉",
                t("Мобильные приложения", "Mobile applications"),
                t(
                  "iOS и Android с нуля или развитие существующего приложения. Нативная разработка и React Native — под задачу проекта.",
                  "iOS and Android from scratch or ongoing development of an existing app. Native development and React Native, chosen for the project.",
                ),
                "Swift / Kotlin / React Native",
              ],
              [
                "✳",
                t("Дизайн и фирменный стиль", "Design & identity"),
                t(
                  "От логотипа до интерфейса. Собираем узнаваемый визуальный язык и доводим макеты до рабочей вёрстки.",
                  "From a logo to a complete interface. A recognizable visual language, carried through into the implementation.",
                ),
                "Identity / UI / Layout",
              ],
              [
                "⌘",
                t("Инфраструктура и поддержка", "Infrastructure & support"),
                t(
                  "Окружения, сборки, деплой, мониторинг. Разбираемся с чужим кодом, чиним проблемные места и готовим продукт к следующему релизу.",
                  "Environments, builds, deployments and monitoring. We work with existing code, fix rough edges and prepare the next release.",
                ),
                "VPS / AWS / GitHub / GitLab",
              ],
            ].map(([icon, title, desc, stack], i) => (
              <article className="service-card" key={title}>
                <div className={`service-symbol symbol-${i}`}>{icon}</div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <span className="service-stack">{stack}</span>
              </article>
            ))}
          </div>
          <div className="turnkey-note">
            <span>↳</span>
            <p>
              {t(
                "Нужен проект под ключ? Начнём с задачи и отдельно оценим объём, сроки и состав команды. Подписка пригодится, когда продукту понадобится постоянное развитие.",
                "Need a project built from scratch? We start with your goal and estimate scope, timing and team separately. A monthly plan fits when your product needs ongoing development.",
              )}
            </p>
            <a className="text-link" href="#contact">
              {t("Расскажите об идее", "Tell us your idea")} <Arrow />
            </a>
          </div>
        </div>
      </section>
      <section className="section wrap process-section">
        <SectionHeading
          number="03"
          label={t("КАК ЭТО УСТРОЕНО", "HOW WE WORK")}
          title={t(
            "Вы знаете, что происходит с проектом.",
            "You know what is happening with your project.",
          )}
        />
        <div className="process-grid">
          {[
            [
              t("Разберём задачу", "Understand the task"),
              t(
                "Что делаем, для кого и зачем. Фиксируем объём и ограничения, разбиваем работу на понятные этапы.",
                "What are we building, for whom and why? We agree on the scope and constraints and split the work into clear stages.",
              ),
            ],
            [
              t("Покажем в работе", "Show the work"),
              t(
                "Не исчезаем до финальной презентации. Обсуждаем промежуточные версии, проверяем сценарии и собираем обратную связь.",
                "We do not disappear until a final presentation. We discuss working versions, test journeys and collect feedback.",
              ),
            ],
            [
              t("Запустим и продолжим", "Launch and continue"),
              t(
                "Подготовим сборку и окружение, выпустим продукт. Дальше можно передать проект вашей команде или продолжить с нами.",
                "Prepare the build and environment, then release. Your team can take over, or we can keep working together.",
              ),
            ],
          ].map(([title, text], i) => (
            <article key={title}>
              <span className="step-number">0{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="plans-zone" id="plans">
        <div className="wrap section">
          <SectionHeading
            number="04"
            label={t("КОМАНДА ПО ПОДПИСКЕ", "A TEAM, MONTH BY MONTH")}
            title={t(
              "Продукт живёт дальше. Мы тоже на связи.",
              "Your product keeps moving. So do we.",
            )}
            text={t(
              "Ежемесячное обслуживание для тех, кому регулярно нужны новые функции, исправления и релизы. Выберите состав команды — план работ согласуем перед стартом.",
              "Monthly support for products that regularly need new features, fixes and releases. Choose your team setup; we agree the work plan before starting.",
            )}
          />
          <div className="plans-grid">
            {plans.map((plan) => (
              <article className={`plan-card ${plan.color}`} key={plan.id}>
                <div className="plan-top">
                  <span>{plan.name}</span>
                  <span>{plan.number}</span>
                </div>
                <h3>{plan.title[locale === "ru" ? 0 : 1]}</h3>
                <p className="plan-description">
                  {plan.description[locale === "ru" ? 0 : 1]}
                </p>
                <div className="plan-price">
                  {planAmount(plan, locale)}{" "}
                  <span>
                    {currencySymbol(locale)}
                    <small>/ {t("месяц", "month")}</small>
                  </span>
                </div>
                <div className="role-chips">
                  {plan.roles.map((role) => (
                    <span key={role}>{role}</span>
                  ))}
                </div>
                <ul>
                  {plan.items.map(([ru, en]) => (
                    <li key={en}>
                      <span>↗</span>
                      {t(ru, en)}
                    </li>
                  ))}
                </ul>
                <p className="plan-fit">{plan.fit[locale === "ru" ? 0 : 1]}</p>
                <a className="button dark" href={`/register?plan=${plan.id}`}>
                  {t("Выбрать план", "Choose plan")} <Arrow />
                </a>
              </article>
            ))}
          </div>
          <div className="plan-conditions">
            <span>↳</span>
            <p>
              {t(
                "Ежемесячная стоимость за указанный состав специалистов. Загрузку, список задач и порядок работы согласуем до начала. Оплата следующего месяца — в кабинете клиента; автоматических списаний нет. Дизайн и сторонние сервисы обсуждаем отдельно.",
                "Monthly pricing for the listed team setup. Capacity, backlog and workflow are agreed before starting. Pay for each next month in your account; there are no automatic charges. Design and third-party services are discussed separately.",
              )}
            </p>
          </div>
          <div className="faq">
            <h3>{t("До того как начнём", "Before we begin")}</h3>
            {[
              [
                t(
                  "Можно прийти с уже работающим проектом?",
                  "Can you work with an existing product?",
                ),
                t(
                  "Да. Сначала посмотрим код, инфраструктуру и текущие задачи. После этого согласуем, с чего начать и какой состав команды подойдёт.",
                  "Yes. We first review the code, infrastructure and backlog, then agree on a starting point and the right team setup.",
                ),
              ],
              [
                t("Что входит в месяц работы?", "What does a month include?"),
                t(
                  "Работа специалистов выбранного плана по согласованному списку задач: развитие, исправления, интеграции и релизы. Конкретную загрузку и приоритеты фиксируем перед стартом.",
                  "Work by the specialists in your plan on an agreed backlog: features, fixes, integrations and releases. Capacity and priorities are agreed before starting.",
                ),
              ],
              [
                t("Как оплачивать подписку?", "How do I pay?"),
                t(
                  "После подключения эквайринга оплата будет доступна в кабинете через платёжную страницу Сбера, включая СБП при подключении этого способа. Сейчас банковская интеграция готовится; деньги на сайте пока не принимаем.",
                  "Once acquiring is connected, payment will be available through Sber’s hosted checkout, including SBP when enabled. The banking connection is being prepared; the site does not accept payments yet.",
                ),
              ],
              [
                t(
                  "Можно поменять состав команды?",
                  "Can the team setup change?",
                ),
                t(
                  "Обсудим новый объём задач и подходящий план перед следующим периодом. Изменение состава команды согласуем отдельно.",
                  "We discuss the new scope and a suitable plan before the next period. Changes to team composition are agreed separately.",
                ),
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span>+</span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <Contact locale={locale} />
    </main>
  );
}

function SectionHeading({
  number,
  label,
  title,
  text,
}: {
  number: string;
  label: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="section-heading">
      <p className="eyebrow">
        <span className="section-index">{number}</span>
        {label}
      </p>
      <div className="heading-row">
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
    </div>
  );
}
function Contact({ locale }: { locale: Locale }) {
  const t = (ru: string, en: string) => tr(locale, ru, en);
  const email = import.meta.env.VITE_CONTACT_EMAIL || "info@eye-studio.ru";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const d = new FormData(event.currentTarget);
    const body = ["name", "company", "email", "phone", "message"]
      .map((key) => `${key}: ${String(d.get(key) || "").trim()}`)
      .join("\n\n");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent("Eye Studio — project request")}&body=${encodeURIComponent(body)}`;
  }
  return (
    <section className="contact-zone" id="contact">
      <div className="wrap contact-layout">
        <div>
          <p className="eyebrow">
            05 / {t("НАЧНЁМ С РАЗГОВОРА", "LET’S TALK")}
          </p>
          <h2>
            {t("Ну что,", "So,")}
            <br />
            {t("сделаем?", "shall we?")} <span>↗</span>
          </h2>
          <p>
            {t(
              "Можно прийти с готовым ТЗ, наброском на салфетке или работающим продуктом, которому нужна команда.",
              "Bring a detailed brief, an idea on a napkin or an existing product that needs a team.",
            )}
          </p>
          <a className="contact-email" href={`mailto:${email}`}>
            {email}
          </a>
        </div>
        <form className="contact-form" onSubmit={submit}>
          <div className="field-row">
            <label>
              {t("Как вас зовут", "Your name")}
              <input
                required
                name="name"
                autoComplete="name"
                placeholder={t("Имя", "Name")}
                maxLength={120}
              />
            </label>
            <label>
              {t("Компания", "Company")}
              <input
                name="company"
                autoComplete="organization"
                placeholder={t("Если есть", "Optional")}
                maxLength={180}
              />
            </label>
          </div>
          <div className="field-row">
            <label>
              Email
              <input
                required
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@company.ru"
                maxLength={254}
              />
            </label>
            <label>
              {t("Телефон", "Phone")}
              <input
                required
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="+7 …"
                maxLength={32}
              />
            </label>
          </div>
          <label>
            {t("Что хотите сделать?", "What would you like to build?")}
            <textarea
              name="message"
              required
              rows={3}
              maxLength={5000}
              placeholder={t(
                "Пара слов о проекте и задаче",
                "A few words about the project and what you need",
              )}
            />
          </label>
          <button className="button dark" type="submit">
            {t("Обсудить задачу", "Discuss the task")} <Arrow />
          </button>
          <p className="form-note">
            {t(
              "Откроется ваш почтовый клиент с готовым письмом. Проверьте его и нажмите «Отправить».",
              "Your mail client will open with a draft. Review it and press Send.",
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
function CaseStudy({ project, locale }: { project: Project; locale: Locale }) {
  const i = locale === "ru" ? 0 : 1;
  const t = (ru: string, en: string) => tr(locale, ru, en);
  return (
    <main className="case-page">
      <section className={`case-hero ${project.color}`}>
        <div className="wrap">
          <a className="back-link" href="/#work">
            ← {t("Все проекты", "All projects")}
          </a>
          <div className="case-title">
            <div>
              <p className="eyebrow">{project.category[i]}</p>
              <h1>{project.name}</h1>
            </div>
            <a
              className="button dark"
              href={`https://${project.domain}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("Открыть проект", "Visit project")} <Arrow />
            </a>
          </div>
          <p className="case-intro">{project.intro[i]}</p>
          <div className="role-chips">
            {project.stack.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <div className="case-screenshot">
            <div className="browser-chrome">
              <i />
              <i />
              <i />
              <span>{project.domain}</span>
            </div>
            <img
              src={project.image}
              alt={t(`Страница ${project.name}`, `${project.name} website`)}
            />
          </div>
        </div>
      </section>
      <section className="section wrap">
        <SectionHeading
          number="01"
          label={t("ВНУТРИ ПРОДУКТА", "INSIDE THE PRODUCT")}
          title={project.title[i]}
        />
        <div className="case-features">
          {project.features.map(([title, description], n) => (
            <article key={title[0]}>
              <span className="step-number">0{n + 1}</span>
              <h3>{title[i]}</h3>
              <p>{description[i]}</p>
            </article>
          ))}
        </div>
        <div className="case-context">
          <span className="eyebrow">
            {t(
              "РАЗНЫЕ ПРОЕКТЫ — ОБЩИЙ ПОДХОД",
              "DIFFERENT PRODUCTS, ONE APPROACH",
            )}
          </span>
          <h3>
            {t(
              "От интерфейса до того, что за ним.",
              "From the interface to what powers it.",
            )}
          </h3>
          <p>
            {t(
              "В портфолио мы показываем продукт целиком: сценарии пользователя, интерфейс и техническую основу. Для вашего проекта начнём с его задач — а не с готового шаблона.",
              "Our portfolio shows the whole product: user journeys, interfaces and the technical foundation. For your project we start with its specific needs, rather than a template.",
            )}
          </p>
        </div>
      </section>
      <section className="wrap related-work">
        <p className="eyebrow">{t("ЕЩЁ У НАС", "MORE WORK")}</p>
        <div>
          {projects
            .filter((p) => p.id !== project.id)
            .map((p) => (
              <a className={p.color} href={`/projects/${p.id}`} key={p.id}>
                <span>{p.name}</span>
                <Arrow />
              </a>
            ))}
        </div>
      </section>
      <Contact locale={locale} />
    </main>
  );
}

function ClientArea({ locale, path }: { locale: Locale; path: string }) {
  const t = (ru: string, en: string) => tr(locale, ru, en);
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(
    path === "/account" || path === "/payment/return",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<{
    paymentsEnabled: boolean;
    paymentMode: string;
  } | null>(null);
  const [plan, setPlan] = useState<string>(selectedPlan);
  const register = path === "/register";
  const authPage = register || path === "/login";
  useEffect(() => {
    let active = true;
    api<{ paymentsEnabled: boolean; paymentMode: string }>("/config")
      .then((c) => {
        if (active) setPaymentConfig(c);
      })
      .catch(() => {
        /* Retain the unknown state rather than claiming payment is configured. */
      });
    if (!authPage)
      api<Account>("/account")
        .then((data) => {
          if (active) {
            setAccount(data);
            setLoading(false);
          }
        })
        .catch((e) => {
          if (active) {
            setError(e.message);
            setLoading(false);
          }
        });
    return () => {
      active = false;
    };
  }, [authPage]);
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api<{ user: User }>(
        register ? "/auth/register" : "/auth/login",
        fields,
      );
      window.location.assign(`/account?plan=${plan}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function pay() {
    if (locale === "en") {
      setError(
        "USD payments are not connected yet. Please contact the studio.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<{ order: Order; paymentUrl: string }>(
        "/payments",
        { planId: plan },
      );
      const url = new URL(result.paymentUrl);
      if (
        url.protocol !== "https:" ||
        !["sberbank.ru", "sber.ru"].some(
          (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
        )
      )
        throw new Error(
          t(
            "Банк вернул некорректную ссылку.",
            "The bank returned an invalid checkout link.",
          ),
        );
      window.location.assign(url.href);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function refresh(id: string) {
    setBusy(true);
    setError("");
    try {
      await api(`/payments/${encodeURIComponent(id)}/refresh`, {});
      setAccount(await api<Account>("/account"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setError("");
    try {
      await api("/auth/logout", {});
      window.location.assign("/login");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  const currentPlan = plans.find((p) => p.id === plan) || plans[0];
  const status = (value: string) =>
    ({
      pending: t("Ожидает оплаты", "Awaiting payment"),
      paid: t("Оплачено", "Paid"),
      failed: t("Не оплачен", "Failed"),
      expired: t("Истёк", "Expired"),
      active: t("Активна", "Active"),
      created: t("Создан", "Created"),
      cancelled: t("Отменён", "Cancelled"),
      registering: t("Создаётся", "Registering"),
      registration_unknown: t("Проверяется студией", "Under review"),
    })[value] || value;
  if (authPage)
    return (
      <main className="account-page wrap">
        <div className="auth-layout">
          <aside className="auth-aside lavender">
            <span className="eyebrow">EYE STUDIO / CLIENT SPACE</span>
            <h1>
              {register
                ? t(
                    "Хорошая работа начинается со знакомства.",
                    "Good work starts with meeting each other.",
                  )
                : t("Вернёмся к вашему проекту.", "Back to your project.")}
            </h1>
            <p>
              {t(
                "Тариф, период обслуживания и история оплат — в одном месте.",
                "Your plan, service period and payment history, all in one place.",
              )}
            </p>
            <div className="auth-plan">
              <span>{t("Выбранный план", "Selected plan")}</span>
              <strong>{currentPlan.name}</strong>
              <span>
                {planAmount(currentPlan, locale)} {currencySymbol(locale)} /{" "}
                {t("месяц", "month")}
              </span>
            </div>
            <a href="/#plans">← {t("Сравнить планы", "Compare plans")}</a>
          </aside>
          <section className="auth-form-panel">
            <span className="eyebrow">
              {register
                ? t("НОВЫЙ КЛИЕНТ", "NEW CLIENT")
                : t("С ВОЗВРАЩЕНИЕМ", "WELCOME BACK")}
            </span>
            <h2>
              {register
                ? t("Создать кабинет", "Create an account")
                : t("Войти в кабинет", "Sign in")}
            </h2>
            <form onSubmit={authenticate}>
              {register && (
                <>
                  <label>
                    {t("Имя", "Name")}
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      maxLength={120}
                    />
                  </label>
                  <label>
                    {t("Компания", "Company")}
                    <input
                      name="company"
                      autoComplete="organization"
                      maxLength={180}
                    />
                  </label>
                  <label>
                    {t("Телефон", "Phone")}
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      maxLength={32}
                    />
                  </label>
                </>
              )}
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
              <label>
                {t("Пароль", "Password")}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete={register ? "new-password" : "current-password"}
                />
                {register && (
                  <small>
                    {t("Не меньше 12 символов.", "At least 12 characters.")}
                  </small>
                )}
              </label>
              {error && (
                <p className="error-message" role="alert">
                  {error}
                </p>
              )}
              <button className="button dark" disabled={busy} type="submit">
                {busy
                  ? t("Подождите…", "Please wait…")
                  : register
                    ? t("Создать кабинет", "Create account")
                    : t("Войти", "Sign in")}{" "}
                <Arrow />
              </button>
              <p className="form-note">
                {t(
                  "Создание кабинета не запускает подписку и не списывает деньги.",
                  "Creating an account does not start a subscription or charge you.",
                )}
              </p>
            </form>
            <p className="auth-switch">
              {register
                ? t("Уже есть кабинет?", "Already have an account?")
                : t("Впервые здесь?", "New here?")}{" "}
              <a href={`/${register ? "login" : "register"}?plan=${plan}`}>
                {register
                  ? t("Войти", "Sign in")
                  : t("Зарегистрироваться", "Create account")}
              </a>
            </p>
            <a href="mailto:info@eye-studio.ru" className="help-link">
              {t("Нужна помощь со входом?", "Need help signing in?")}
            </a>
          </section>
        </div>
      </main>
    );
  return (
    <main className="account-page wrap">
      <p className="eyebrow">CLIENT SPACE</p>
      <div className="account-heading">
        <h1>
          {account
            ? t(`Привет, ${account.user.name}.`, `Hello, ${account.user.name}.`)
            : t("Кабинет клиента", "Client account")}
        </h1>
        {account && (
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={logout}
          >
            {t("Выйти", "Sign out")} ↗
          </button>
        )}
      </div>
      {loading ? (
        <p role="status">{t("Загружаем кабинет…", "Loading your account…")}</p>
      ) : !account ? (
        <div className="empty-panel">
          <h2>{t("Давайте войдём.", "Let’s sign in.")}</h2>
          <p>
            {t(
              "Для управления подпиской нужен кабинет клиента.",
              "You need an account to manage your plan.",
            )}
          </p>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <a className="button dark" href={`/login?plan=${plan}`}>
            {t("Войти", "Sign in")} <Arrow />
          </a>
          <a className="text-link" href={`/register?plan=${plan}`}>
            {t("Создать кабинет", "Create account")}
          </a>
        </div>
      ) : (
        <>
          {path === "/payment/return" && (
            <div className="payment-banner">
              {t(
                "Вы вернулись с платёжной страницы. Нажмите «Проверить оплату» у заказа: статус уточняется напрямую в банке.",
                "You returned from checkout. Use Check payment on the order: its status is verified directly with the bank.",
              )}
            </div>
          )}
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <div className="dashboard-grid">
            <section className="subscription-panel lime">
              <span className="eyebrow">
                {t("ВАШЕ ОБСЛУЖИВАНИЕ", "YOUR SERVICE PLAN")}
              </span>
              <h2>
                {account.subscription
                  ? plans.find((p) => p.id === account.subscription?.planId)
                      ?.name || account.subscription.planId
                  : t("Давайте выберем команду.", "Let’s choose your team.")}
              </h2>
              <p>
                {account.subscription
                  ? `${status(account.subscription.status)} · ${t("до", "until")} ${new Date(account.subscription.currentPeriodEnd).toLocaleDateString(locale === "ru" ? "ru-RU" : "en-GB")}`
                  : t(
                      "Подписка пока не активна. Выберите подходящий план — оплатить его можно будет после подключения эквайринга.",
                      "No active plan yet. Choose a team setup; payment will be available once acquiring is connected.",
                    )}
              </p>
              <a className="text-link" href="/#plans">
                {t("Что входит в планы", "What each plan includes")} <Arrow />
              </a>
            </section>
            <section className="profile-panel">
              <span className="eyebrow">
                {t("ДАННЫЕ КЛИЕНТА", "CLIENT DETAILS")}
              </span>
              <h3>{account.user.name}</h3>
              <p>{account.user.email}</p>
              {account.user.company && <p>{account.user.company}</p>}
              {account.user.phone && <p>{account.user.phone}</p>}
              <a href="mailto:info@eye-studio.ru">
                {t("Написать студии", "Contact the studio")} ↗
              </a>
            </section>
          </div>
          <section className="billing-panel">
            <div>
              <span className="eyebrow">
                {t("СЛЕДУЮЩИЙ МЕСЯЦ", "NEXT MONTH")}
              </span>
              <h2>{t("Ваш состав команды", "Your team setup")}</h2>
              <label>
                {t("План обслуживания", "Service plan")}
                <select
                  value={plan}
                  onChange={(event) => setPlan(event.target.value)}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {planAmount(p, locale)}{" "}
                      {currencySymbol(locale)} / {t("месяц", "month")}
                    </option>
                  ))}
                </select>
              </label>
              <div className="role-chips">
                {currentPlan.roles.map((role) => (
                  <span key={role}>{role}</span>
                ))}
              </div>
              <p>{currentPlan.description[locale === "ru" ? 0 : 1]}</p>
            </div>
            <div className="checkout-box">
              <strong>
                {planAmount(currentPlan, locale)} {currencySymbol(locale)}
              </strong>
              <span>{t("за один месяц", "for one month")}</span>
              <button
                className="button dark"
                type="button"
                disabled={
                  busy || locale === "en" || !paymentConfig?.paymentsEnabled
                }
                onClick={pay}
              >
                {busy
                  ? t("Подождите…", "Please wait…")
                  : t("К оплате в Сбере", "Pay with Sber")}{" "}
                <Arrow />
              </button>
              <p className="form-note">
                {locale === "en"
                  ? "USD payments are not connected yet. Contact info@eye-studio.ru to discuss your plan."
                  : paymentConfig?.paymentsEnabled
                    ? t(
                        "СБП доступна на странице банка, если подключена студией. Автоматических списаний нет.",
                        "SBP is available on the bank page when enabled by the studio. No automatic charges.",
                      )
                    : paymentConfig
                      ? t(
                          "Оплата пока не подключена. Мы сообщим о запуске после настройки Сбера.",
                          "Payment is not connected yet. We will announce it after Sber setup.",
                        )
                      : t(
                          "Не удалось проверить доступность оплаты. Обновите страницу позже.",
                          "Could not check payment availability. Please refresh later.",
                        )}
              </p>
            </div>
          </section>
          <section className="orders-panel">
            <span className="eyebrow">{t("ПЛАТЕЖИ", "PAYMENTS")}</span>
            <h2>{t("История оплат", "Payment history")}</h2>
            {account.orders.length === 0 ? (
              <p className="empty-history">
                {t(
                  "Здесь появятся ваши заказы и подтверждённые оплаты.",
                  "Your orders and confirmed payments will appear here.",
                )}
              </p>
            ) : (
              <div className="orders-list">
                {account.orders.map((order) => (
                  <article key={order.id}>
                    <div>
                      <strong>
                        {plans.find((p) => p.id === order.planId)?.name ||
                          order.planId}
                      </strong>
                      <small>№ {order.id.slice(0, 8)}</small>
                    </div>
                    <strong>{money(order.amount / 100, locale)} ₽</strong>
                    <span className={`order-status status-${order.status}`}>
                      {status(order.status)}
                    </span>
                    {order.status !== "paid" && (
                      <button
                        className="text-button"
                        type="button"
                        disabled={busy}
                        onClick={() => refresh(order.id)}
                      >
                        {t("Проверить оплату", "Check payment")} ↗
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
export default App;
