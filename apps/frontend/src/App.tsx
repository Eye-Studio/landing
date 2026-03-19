import { useEffect, useState } from 'react';
import './App.css';

type Locale = 'ru' | 'en';
type ProjectId = 'whoisit' | 'watch' | 'balls';

const content = {
  ru: {
    nav: [
      { href: '#services', label: 'Услуги' },
      { href: '#portfolio', label: 'Портфолио' },
      { href: '#contact', label: 'Контакты' },
    ],
    hero: {
      kicker: 'Цифровая студия полного цикла',
      title: 'Создаём и развиваем цифровые продукты.',
      description:
        'Делаем сайты, мобильные приложения, дизайн-системы, инфраструктуру и усиливаем команды через аутстаф. Берём как запуск под ключ, так и развитие существующих проектов.',
      primaryCta: 'Обсудить проект',
      secondaryCta: 'Смотреть услуги',
    },
    servicesTitle: 'Что мы предлагаем',
    services: [
      {
        icon: 'WEB',
        title: 'Сайты под ключ',
        description: 'Лендинги, корпоративные сайты, промо и продуктовые веб-платформы от идеи до релиза.',
      },
      {
        icon: 'DEV',
        title: 'Поддержка существующего кода',
        description: 'Фронтенд- и бэкенд-разработка, рефакторинг, развитие функциональности и стабилизация проектов.',
      },
      {
        icon: 'APP',
        title: 'Мобильные приложения',
        description: 'Разработка под ключ и сопровождение существующих приложений на Swift, Kotlin и React Native.',
      },
      {
        icon: 'OPS',
        title: 'Инфраструктура и CI/CD',
        description: 'Настройка VPS, AWS, окружений, GitHub Actions, GitLab CI и автоматизированных поставок.',
      },
      {
        icon: 'ART',
        title: 'Дизайн и фирменный стиль',
        description: 'Логотипы, айдентика, интерфейсы, дизайн-системы и качественная вёрстка.',
      },
      {
        icon: 'TEAM',
        title: 'Аутстаф разработчиков',
        description: 'Подключаем специалистов в вашу команду под конкретные задачи и этапы проекта.',
      },
    ],
    expertiseTitle: 'Технологии и форматы работы',
    expertise: [
      'Frontend development',
      'Backend development',
      'Swift',
      'Kotlin',
      'React Native',
      'VPS / AWS',
      'GitHub Actions',
      'GitLab CI',
      'Design systems',
      'Outstaff',
    ],
    portfolioTitle: 'Портфолио',
    portfolioLead: 'У нас уже есть готовые проекты и опыт в разных форматах цифровых продуктов.',
    portfolioCta: 'Обсудить похожий проект',
    projectAction: 'Подробнее',
    aboutTitle: 'Как мы работаем',
    aboutDescription:
      'Собираем понятный процесс вокруг продукта: исследуем задачу, проектируем решение, разрабатываем, настраиваем поставку и сопровождаем после запуска.',
    process: [
      {
        step: '01',
        title: 'Старт и планирование',
        description: 'Помогаем определить объём работ, архитектуру, сроки и понятную точку запуска.',
      },
      {
        step: '02',
        title: 'Производство',
        description: 'Дизайн, разработка, инфраструктура и регулярные поставки без хаоса в коммуникации.',
      },
      {
        step: '03',
        title: 'Поддержка и рост',
        description: 'Остаёмся рядом: поддерживаем кодовую базу, дорабатываем функциональность и масштабируем продукт.',
      },
    ],
    testimonialsTitle: 'Отзывы клиентов',
    contactTitle: 'Контакты',
    contactText:
      'Если нужен запуск с нуля, развитие текущего продукта или подключение разработчиков в команду, напишите нам.',
  },
  en: {
    nav: [
      { href: '#services', label: 'Services' },
      { href: '#portfolio', label: 'Portfolio' },
      { href: '#contact', label: 'Contact' },
    ],
    hero: {
      kicker: 'Full-cycle digital studio',
      title: 'We build and grow digital products.',
      description:
        'We deliver websites, mobile apps, design systems, infrastructure and team augmentation. We handle both greenfield launches and ongoing product support.',
      primaryCta: 'Discuss a project',
      secondaryCta: 'View services',
    },
    servicesTitle: 'What we offer',
    services: [
      {
        icon: 'WEB',
        title: 'Turnkey websites',
        description: 'Landing pages, corporate websites, promo pages and product platforms from concept to launch.',
      },
      {
        icon: 'DEV',
        title: 'Existing code maintenance',
        description: 'Frontend and backend development, refactoring, feature growth and codebase stabilization.',
      },
      {
        icon: 'APP',
        title: 'Mobile applications',
        description: 'New mobile products and support for existing apps in Swift, Kotlin and React Native.',
      },
      {
        icon: 'OPS',
        title: 'Infrastructure and CI/CD',
        description: 'VPS and AWS setup, environments, GitHub Actions, GitLab CI and reliable delivery pipelines.',
      },
      {
        icon: 'ART',
        title: 'Design and brand identity',
        description: 'Logos, visual identity, interfaces, design systems and polished front-end implementation.',
      },
      {
        icon: 'TEAM',
        title: 'Developer outstaffing',
        description: 'We plug experienced specialists into your team for specific stages, scopes and delivery goals.',
      },
    ],
    expertiseTitle: 'Technologies and engagement models',
    expertise: [
      'Frontend development',
      'Backend development',
      'Swift',
      'Kotlin',
      'React Native',
      'VPS / AWS',
      'GitHub Actions',
      'GitLab CI',
      'Design systems',
      'Outstaff',
    ],
    portfolioTitle: 'Portfolio',
    portfolioLead: 'We already have shipped products across several digital formats and user scenarios.',
    portfolioCta: 'Discuss a similar project',
    projectAction: 'Learn more',
    aboutTitle: 'How we work',
    aboutDescription:
      'We build a clear delivery process around the product: shape the task, design the solution, ship the code, set up deployment and support the result after launch.',
    process: [
      {
        step: '01',
        title: 'Kickoff and planning',
        description: 'We help define scope, architecture, timelines and a clear launch target.',
      },
      {
        step: '02',
        title: 'Production',
        description: 'Design, development, infrastructure and regular delivery without communication chaos.',
      },
      {
        step: '03',
        title: 'Support and growth',
        description: 'We stay involved: maintain the codebase, expand functionality and scale the product further.',
      },
    ],
    testimonialsTitle: 'Client testimonials',
    contactTitle: 'Contact',
    contactText:
      'If you need a product from scratch, ongoing development or extra engineers in your team, get in touch.',
  },
} satisfies Record<
  Locale,
  {
    nav: Array<{ href: string; label: string }>;
    hero: {
      kicker: string;
      title: string;
      description: string;
      primaryCta: string;
      secondaryCta: string;
    };
    servicesTitle: string;
    services: Array<{ icon: string; title: string; description: string }>;
    expertiseTitle: string;
    expertise: string[];
    portfolioTitle: string;
    portfolioLead: string;
    portfolioCta: string;
    projectAction: string;
    aboutTitle: string;
    aboutDescription: string;
    process: Array<{ step: string; title: string; description: string }>;
    testimonialsTitle: string;
    contactTitle: string;
    contactText: string;
  }
>;

const projects = {
  ru: [
    {
      id: 'whoisit' as const,
      title: 'Кто Там',
      description: 'Приложение для анонимного общения и распознавания пользователей.',
      accent: 'project-visual project-visual-chat',
    },
    {
      id: 'watch' as const,
      title: 'Watch',
      description: 'Интерфейс умных часов и мобильное приложение с кастомной визуальной системой.',
      accent: 'project-visual project-visual-watch',
    },
    {
      id: 'balls' as const,
      title: 'Шарики',
      description: 'Яркая 3D casual-игра с упором на motion и визуальную простоту.',
      accent: 'project-visual project-visual-balls',
    },
  ],
  en: [
    {
      id: 'whoisit' as const,
      title: 'WhoIsIt',
      description: 'An anonymous chat and recognition-based social product.',
      accent: 'project-visual project-visual-chat',
    },
    {
      id: 'watch' as const,
      title: 'Watch',
      description: 'A smartwatch interface and companion mobile app with a custom visual system.',
      accent: 'project-visual project-visual-watch',
    },
    {
      id: 'balls' as const,
      title: 'Bubbles',
      description: 'A bright 3D casual game focused on motion, color and clean interaction.',
      accent: 'project-visual project-visual-balls',
    },
  ],
} satisfies Record<
  Locale,
  Array<{ id: ProjectId; title: string; description: string; accent: string }>
>;

const testimonials = {
  ru: [
    {
      name: 'Ekatteria Ivanowa',
      role: 'Founder, WholsIt',
      quote:
        'Работать с Eye Studio было очень комфортно. Команда аккуратно собрала продукт, помогла с деталями и довела всё до качественного релиза.',
      avatarClass: 'avatar avatar-ekaterina',
    },
    {
      name: 'Andrey Petrov',
      role: 'CEO, Reflecta',
      quote:
        'Ребята усилили нашу команду и закрыли не только разработку, но и вопросы инфраструктуры. Всё было прозрачно и по делу.',
      avatarClass: 'avatar avatar-andrey',
    },
  ],
  en: [
    {
      name: 'Ekatteria Ivanowa',
      role: 'Founder, WholsIt',
      quote:
        'Working with Eye Studio felt smooth and reliable. The team shaped the product carefully and brought it to a polished launch.',
      avatarClass: 'avatar avatar-ekaterina',
    },
    {
      name: 'Andrey Petrov',
      role: 'CEO, Reflecta',
      quote:
        'They strengthened our team and handled not only implementation, but also infrastructure and delivery. Clear process, strong execution.',
      avatarClass: 'avatar avatar-andrey',
    },
  ],
} satisfies Record<
  Locale,
  Array<{ name: string; role: string; quote: string; avatarClass: string }>
>;

function App() {
  const [locale, setLocale] = useState<Locale>('ru');
  const [scrollY, setScrollY] = useState(0);
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || 'hello@eye-studio.ru';
  const t = content[locale];
  const localeProjects = projects[locale];
  const localeTestimonials = testimonials[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const headerBrandVisible = scrollY > 72;
  const heroProgress = Math.min(scrollY / 260, 1);
  const heroScale = 1 - heroProgress * 0.28;
  const heroTranslate = -heroProgress * 28;
  const heroOpacity = 1 - heroProgress * 0.14;

  return (
    <div className="page-shell">
      <header className={`site-header ${headerBrandVisible ? 'is-scrolled' : ''}`}>
        <a
          className={`site-header-brand ${headerBrandVisible ? 'visible' : ''}`}
          href="#top"
          aria-label="Eye Studio home"
        >
          <img src="/eye-logo.png" alt="" />
        </a>

        <nav className="site-nav" aria-label="Primary">
          {t.nav.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="lang-switcher" aria-label="Language switcher">
          <button
            className={`lang-button ${locale === 'ru' ? 'active' : ''}`}
            onClick={() => setLocale('ru')}
            type="button"
          >
            RU
          </button>
          <button
            className={`lang-button ${locale === 'en' ? 'active' : ''}`}
            onClick={() => setLocale('en')}
            type="button"
          >
            EN
          </button>
        </div>
      </header>

      <main id="top">
        <section className="section hero-section">
          <img
            className="hero-logo"
            src="/eye-logo.png"
            alt="Eye Studio logo"
            style={{
              transform: `translateY(${heroTranslate}px) scale(${heroScale})`,
              opacity: heroOpacity,
            }}
          />
          <div className="hero-copy">
            <p className="hero-kicker">{t.hero.kicker}</p>
            <h1>{t.hero.title}</h1>
            <p>{t.hero.description}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#contact">
                {t.hero.primaryCta}
              </a>
              <a className="button button-secondary" href="#services">
                {t.hero.secondaryCta}
              </a>
            </div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-heading section-heading-left">
            <h2>{t.servicesTitle}</h2>
          </div>
          <div className="services-grid">
            {t.services.map((service) => (
              <article key={service.title} className="service-card">
                <div className="service-card-top">
                  <span className="service-icon" aria-hidden="true">
                    {service.icon}
                  </span>
                  <span className="service-line" aria-hidden="true" />
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section expertise-section" id="about">
          <div className="section-copy section-copy-wide">
            <h2>{t.aboutTitle}</h2>
            <p>{t.aboutDescription}</p>
          </div>

          <div className="process-grid">
            {t.process.map((step) => (
              <article key={step.title} className="process-card">
                <span className="process-step">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>

          <div className="section-heading section-heading-left section-heading-tight">
            <h2>{t.expertiseTitle}</h2>
          </div>
          <div className="expertise-tags">
            {t.expertise.map((item) => (
              <span key={item} className="expertise-tag">
                {item}
              </span>
            ))}
          </div>
        </section>

        <section className="section portfolio-section" id="portfolio">
          <div className="section-heading section-heading-left">
            <h2>{t.portfolioTitle}</h2>
            <p className="section-lead">{t.portfolioLead}</p>
          </div>

          <div className="projects-grid">
            {localeProjects.map((project) => (
              <article key={project.id} className="project">
                <ProjectVisual id={project.id} accent={project.accent} />
                <div className="project-body">
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <a href="#contact">{t.projectAction}</a>
                </div>
              </article>
            ))}
          </div>

          <div className="portfolio-cta">
            <a className="button button-secondary" href="#contact">
              {t.portfolioCta}
            </a>
          </div>
        </section>

        <section className="section testimonials-section">
          <div className="section-heading section-heading-left">
            <h2>{t.testimonialsTitle}</h2>
          </div>

          <div className="testimonials-grid">
            {localeTestimonials.map((testimonial, index) => (
              <article key={testimonial.name} className="testimonial">
                <div className="testimonial-header">
                  <div className={testimonial.avatarClass} aria-hidden="true" />
                  <div className="testimonial-meta">
                    <h3>{testimonial.name}</h3>
                    <p>{testimonial.role}</p>
                  </div>
                </div>
                <p>{testimonial.quote}</p>
                {index === 1 ? <div className="testimonial-accent" aria-hidden="true" /> : null}
              </article>
            ))}
          </div>
        </section>

        <section className="section contact-section" id="contact">
          <div className="contact-card">
            <h2>{t.contactTitle}</h2>
            <p>{t.contactText}</p>
            <a className="contact-link" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}

function ProjectVisual({ id, accent }: { id: ProjectId; accent: string }) {
  return (
    <div className={accent} aria-hidden="true">
      {id === 'whoisit' ? (
        <div className="chat-preview">
          <div className="chat-sheet chat-sheet-back" />
          <div className="chat-sheet chat-sheet-front">
            <div className="chat-toolbar" />
            <div className="chat-avatars">
              <span className="face face-left" />
              <span className="face face-right" />
            </div>
          </div>
        </div>
      ) : null}

      {id === 'watch' ? (
        <div className="watch-preview">
          <div className="watch-body">
            <div className="watch-face">
              <div className="watch-core" />
            </div>
          </div>
        </div>
      ) : null}

      {id === 'balls' ? (
        <div className="balls-preview">
          <span className="ball ball-pink" />
          <span className="ball ball-yellow" />
          <span className="ball ball-blue" />
          <span className="ball ball-green" />
          <span className="ball ball-lilac" />
          <span className="ball ball-orange" />
        </div>
      ) : null}
    </div>
  );
}

export default App;
