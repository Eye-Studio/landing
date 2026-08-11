import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import './App.css';

type Locale = 'ru' | 'en';
type ProjectId = 'whoisit' | 'watch' | 'airengine';

type LocaleContent = {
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
  form: {
    title: string;
    name: string;
    company: string;
    email: string;
    phone: string;
    message: string;
    submit: string;
    note: string;
  };
};

type ProjectCard = {
  id: ProjectId;
  title: string;
  description: string;
  image: string;
  domain: string;
  meta: string;
  logo?: string;
};

const content: Record<Locale, LocaleContent> = {
  ru: {
    nav: [
      { href: '#services', label: 'Услуги' },
      { href: '#portfolio', label: 'Портфолио' },
      { href: '#contact', label: 'Контакты' },
    ],
    hero: {
      kicker: 'Цифровая студия полного цикла',
      title: 'Создаём, развиваем и поддерживаем цифровые продукты.',
      description:
        'Запускаем сайты и приложения под ключ, подключаем фронтенд- и бэкенд-разработку, настраиваем инфраструктуру и CI/CD, берём дизайн и можем усиливать команды отдельными специалистами или мини-командами.',
      primaryCta: 'Обсудить проект',
      secondaryCta: 'Посмотреть услуги',
    },
    servicesTitle: 'Что мы предлагаем',
    services: [
      {
        icon: 'WEB',
        title: 'Сайты под ключ',
        description: 'Лендинги, корпоративные сайты, промо и продуктовые веб-платформы от идеи и дизайна до релиза и сопровождения.',
      },
      {
        icon: 'DEV',
        title: 'Поддержка существующего кода',
        description: 'Фронтенд- и бэкенд-разработка, рефакторинг, стабилизация текущей кодовой базы, новые фичи и регулярные поставки.',
      },
      {
        icon: 'APP',
        title: 'Мобильные приложения',
        description: 'Нативная iOS и Android-разработка на Swift и Kotlin, React Native, а также развитие уже запущенных приложений.',
      },
      {
        icon: 'OPS',
        title: 'Инфраструктура и CI/CD',
        description: 'VPS, AWS, окружения, домены, сборки, GitHub Actions, GitLab CI и удобный деплой без ручной рутины.',
      },
      {
        icon: 'ART',
        title: 'Дизайн и айдентика',
        description: 'Логотипы, фирменный стиль, интерфейсы, дизайн-системы, баннеры и аккуратная вёрстка для запуска продукта.',
      },
      {
        icon: 'TEAM',
        title: 'Аутстаф',
        description: 'Подключаем отдельных разработчиков, проектные мини-команды и full-time ресурсы под конкретную задачу или этап роста.',
      },
    ],
    expertiseTitle: 'Технологии и форматы работы',
    expertise: [
      'iOS / Swift',
      'Android / Kotlin',
      'React Native',
      'Web / Frontend',
      'Backend',
      'VPS / AWS',
      'GitHub Actions',
      'GitLab CI',
      'Design systems',
      'Outstaff / teams',
    ],
    portfolioTitle: 'Портфолио',
    portfolioLead: 'Ниже не абстрактные заглушки, а живые продукты и эксперименты, которые уже можно открыть и посмотреть.',
    portfolioCta: 'Нужен похожий проект',
    projectAction: 'Обсудить похожий кейс',
    aboutTitle: 'Как мы работаем',
    aboutDescription:
      'Собираем вокруг проекта понятный процесс: формулируем задачу, проектируем решение, делаем дизайн и код, настраиваем поставку и остаёмся на поддержке после запуска.',
    process: [
      {
        step: '01',
        title: 'Определяем объём',
        description: 'Разбираем цель продукта, подбираем стек, оцениваем сроки, команду и состав результата.',
      },
      {
        step: '02',
        title: 'Производим',
        description: 'Дизайн, разработка, инфраструктура, тестирование и регулярные поставки без потери темпа.',
      },
      {
        step: '03',
        title: 'Поддерживаем',
        description: 'Остаёмся рядом после релиза: развиваем продукт, стабилизируем код и масштабируем систему.',
      },
    ],
    testimonialsTitle: 'Отзывы клиентов',
    contactTitle: 'Контакты',
    contactText:
      'Если нужен запуск нового продукта, развитие текущего проекта или усиление команды конкретными специалистами, напишите нам.',
    form: {
      title: 'Запрос на проект',
      name: 'Имя',
      company: 'Компания / проект',
      email: 'Email',
      phone: 'Телефон',
      message: 'Коротко о задаче',
      submit: 'Отправить запрос',
      note: 'Форма соберёт письмо в ваш почтовый клиент с контактами и описанием задачи.',
    },
  },
  en: {
    nav: [
      { href: '#services', label: 'Services' },
      { href: '#portfolio', label: 'Portfolio' },
      { href: '#contact', label: 'Contact' },
    ],
    hero: {
      kicker: 'Full-cycle digital studio',
      title: 'We build, support and scale digital products.',
      description:
        'We launch websites and apps, strengthen existing frontend and backend codebases, set up infrastructure and CI/CD, handle design, and provide individual specialists or compact delivery teams.',
      primaryCta: 'Discuss a project',
      secondaryCta: 'View services',
    },
    servicesTitle: 'What we offer',
    services: [
      {
        icon: 'WEB',
        title: 'Turnkey websites',
        description: 'Landing pages, corporate websites, promo pages and product web platforms from concept and design to launch and support.',
      },
      {
        icon: 'DEV',
        title: 'Existing code maintenance',
        description: 'Frontend and backend development, refactoring, stabilization of the current codebase, new features and regular delivery.',
      },
      {
        icon: 'APP',
        title: 'Mobile applications',
        description: 'Native iOS and Android development in Swift and Kotlin, React Native, and support for already launched apps.',
      },
      {
        icon: 'OPS',
        title: 'Infrastructure and CI/CD',
        description: 'VPS, AWS, environments, domains, builds, GitHub Actions, GitLab CI and deployment pipelines without manual routine.',
      },
      {
        icon: 'ART',
        title: 'Design and identity',
        description: 'Logos, brand identity, interfaces, design systems, banners and polished implementation ready for launch.',
      },
      {
        icon: 'TEAM',
        title: 'Outstaffing',
        description: 'We provide individual developers, compact product teams and full-time delivery capacity for a specific stage or scope.',
      },
    ],
    expertiseTitle: 'Technologies and engagement models',
    expertise: [
      'iOS / Swift',
      'Android / Kotlin',
      'React Native',
      'Web / Frontend',
      'Backend',
      'VPS / AWS',
      'GitHub Actions',
      'GitLab CI',
      'Design systems',
      'Outstaff / teams',
    ],
    portfolioTitle: 'Portfolio',
    portfolioLead: 'These are real products and experiments you can actually open and explore, not placeholder cards.',
    portfolioCta: 'Need a similar project',
    projectAction: 'Discuss a similar case',
    aboutTitle: 'How we work',
    aboutDescription:
      'We build a clear process around the project: define the task, design the solution, produce the code and visuals, set up delivery and stay on support after launch.',
    process: [
      {
        step: '01',
        title: 'Define scope',
        description: 'We map the product goal, choose the stack and estimate timing, team composition and final deliverables.',
      },
      {
        step: '02',
        title: 'Produce',
        description: 'Design, engineering, infrastructure, testing and regular delivery without losing momentum.',
      },
      {
        step: '03',
        title: 'Support',
        description: 'We stay involved after release: expand the product, stabilize the code and scale the system further.',
      },
    ],
    testimonialsTitle: 'Client testimonials',
    contactTitle: 'Contact',
    contactText:
      'If you need a new product, ongoing product development or extra specialists inside your team, reach out to us.',
    form: {
      title: 'Project request',
      name: 'Name',
      company: 'Company / project',
      email: 'Email',
      phone: 'Phone',
      message: 'Tell us about the task',
      submit: 'Send request',
      note: 'The form prepares an email in your mail client with all contact details and project notes.',
    },
  },
};

const projects: Record<Locale, ProjectCard[]> = {
  ru: [
    {
      id: 'whoisit',
      title: 'Кто Там',
      description: 'Продукт для анонимного общения с быстрым видеоматчингом и собственной веб-платформой.',
      image: '/project-whoisit-shot.jpg',
      logo: '/project-whoisit.png',
      domain: 'whoisit.site',
      meta: 'Web product',
    },
    {
      id: 'watch',
      title: 'Watch',
      description: 'Social video player для совместного просмотра на web, mobile и TV с приложениями под iOS и Android.',
      image: '/project-watch-shot.jpg',
      logo: '/project-watch.svg',
      domain: 'watch.net.ru',
      meta: 'iOS / Android / Web',
    },
    {
      id: 'airengine',
      title: 'Air Engine',
      description: '3D-движок и WebGPU playground с ray tracing, физикой, DOF и интерактивными сценами.',
      image: '/project-airengine-shot.jpg',
      domain: 'airengine.tech',
      meta: 'WebGPU / 3D engine',
    },
  ],
  en: [
    {
      id: 'whoisit',
      title: 'WhoIsIt',
      description: 'An anonymous communication product with fast video matching and its own web platform.',
      image: '/project-whoisit-shot.jpg',
      logo: '/project-whoisit.png',
      domain: 'whoisit.site',
      meta: 'Web product',
    },
    {
      id: 'watch',
      title: 'Watch',
      description: 'A social video player for watching together across web, mobile and TV with iOS and Android apps.',
      image: '/project-watch-shot.jpg',
      logo: '/project-watch.svg',
      domain: 'watch.net.ru',
      meta: 'iOS / Android / Web',
    },
    {
      id: 'airengine',
      title: 'Air Engine',
      description: 'A 3D engine and WebGPU playground with ray tracing, physics, DOF and interactive scenes.',
      image: '/project-airengine-shot.jpg',
      domain: 'airengine.tech',
      meta: 'WebGPU / 3D engine',
    },
  ],
};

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
} satisfies Record<Locale, Array<{ name: string; role: string; quote: string; avatarClass: string }>>;

function App() {
  const [locale, setLocale] = useState<Locale>('ru');
  const [scrollY, setScrollY] = useState(0);
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || 'info@eye-studio.ru';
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

  function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const company = String(data.get('company') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const message = String(data.get('message') || '').trim();
    const subject =
      locale === 'ru'
        ? `Запрос на проект от ${name || company || 'сайта'}`
        : `Project request from ${name || company || 'website'}`;
    const body = [
      locale === 'ru' ? 'Имя' : 'Name',
      name,
      '',
      locale === 'ru' ? 'Компания / проект' : 'Company / project',
      company,
      '',
      'Email',
      email,
      '',
      locale === 'ru' ? 'Телефон' : 'Phone',
      phone,
      '',
      locale === 'ru' ? 'Задача' : 'Task',
      message,
    ].join('\n');

    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <div className="page-shell">
      <header className="site-header">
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
                <ProjectVisual project={project} />
                <div className="project-body">
                  <div className="project-meta">{project.meta}</div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <div className="project-links">
                    <a href={`https://${project.domain}`} target="_blank" rel="noreferrer">
                      {project.domain}
                    </a>
                    <a href="#contact">{t.projectAction}</a>
                  </div>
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
          <div className="contact-layout">
            <div className="contact-card">
              <h2>{t.contactTitle}</h2>
              <p>{t.contactText}</p>
              <a className="contact-link" href={`mailto:${contactEmail}`}>
                {contactEmail}
              </a>
            </div>

            <form className="contact-form" onSubmit={handleContactSubmit}>
              <h3>{t.form.title}</h3>
              <div className="contact-fields">
                <label className="field">
                  <span>{t.form.name}</span>
                  <input name="name" type="text" required />
                </label>
                <label className="field">
                  <span>{t.form.company}</span>
                  <input name="company" type="text" />
                </label>
                <label className="field">
                  <span>{t.form.email}</span>
                  <input name="email" type="email" required />
                </label>
                <label className="field">
                  <span>{t.form.phone}</span>
                  <input name="phone" type="tel" required />
                </label>
                <label className="field field-wide">
                  <span>{t.form.message}</span>
                  <textarea name="message" rows={5} required />
                </label>
              </div>
              <button className="button button-primary contact-submit" type="submit">
                {t.form.submit}
              </button>
              <p className="contact-note">{t.form.note}</p>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

function ProjectVisual({ project }: { project: ProjectCard }) {
  return (
    <div className={`project-visual ${project.id === 'airengine' ? 'project-visual-airengine' : ''}`}>
      <img className="project-shot" src={project.image} alt={`${project.title} preview`} />
      <div className="project-overlay">
        {project.logo ? (
          <div className="project-logo-badge">
            <img src={project.logo} alt={`${project.title} logo`} />
          </div>
        ) : (
          <div className="project-logo-badge project-logo-badge-text">
            <span>{project.title}</span>
          </div>
        )}
        <div className="project-domain-chip">{project.domain}</div>
        {project.id === 'airengine' ? (
          <div className="project-highlight">
            <span>WebGPU</span>
            <span>Ray tracing</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default App;
