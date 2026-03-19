import './App.css';

const navItems = [
  { href: '#about', label: 'About' },
  { href: '#portfolio', label: 'Portfolio' },
  { href: '#contact', label: 'Contact' },
];

const projects = [
  {
    title: 'Кто Там',
    description: 'Recognition app for anonymous chat.',
    accent: 'project-card project-card-soft',
  },
  {
    title: 'Watch',
    description: 'Smartwatch UI and app development.',
    accent: 'project-card project-card-dark',
  },
  {
    title: 'Шарики',
    description: '3D ball popping game with vivid motion design.',
    accent: 'project-card project-card-bright',
  },
];

const testimonials = [
  {
    name: 'Ekatteria Ivanowa',
    role: 'Founder, WholsIt',
    quote:
      'Working with Eye Studio was a fantastic experience. They brought our vision to life with creativity and precision.',
  },
  {
    name: 'Andrey Petrov',
    role: 'CEO, Reflecta',
    quote:
      'The team delivered beyond our expectations with innovative solutions, on time and with a clean production process.',
  },
];

function App() {
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL || 'hello@eyestudio.dev';

  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand-mark" href="#top" aria-label="Eye Studio home">
          <img src="/eye-logo.png" alt="Eye Studio" />
        </a>

        <nav className="site-nav" aria-label="Primary">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-logo-wrap">
            <img className="hero-logo" src="/eye-logo.png" alt="Eye Studio logo" />
          </div>
          <p className="hero-kicker">Digital product design and frontend development</p>
          <h1>Eye Studio</h1>
          <p className="hero-copy">
            We create clean, memorable interfaces for startups, products and playful digital
            experiences.
          </p>
          <a className="button button-primary" href="#portfolio">
            View projects
          </a>
        </section>

        <section className="section about-section" id="about">
          <div className="section-copy">
            <p className="section-eyebrow">About Our Work</p>
            <h2>We design digital products that feel simple, elegant and alive.</h2>
            <p>
              Our expertise spans app development, game design and product websites tailored to
              your needs. From concept to launch, we focus on clarity, motion and memorable visual
              systems.
            </p>
            <a className="button button-secondary" href="#contact">
              Learn more
            </a>
          </div>
        </section>

        <section className="section portfolio-section" id="portfolio">
          <div className="section-heading">
            <p className="section-eyebrow">Our Projects</p>
            <h2>Selected work</h2>
          </div>

          <div className="projects-grid">
            {projects.map((project) => (
              <article key={project.title} className="project">
                <div className={project.accent} aria-hidden="true" />
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <a href="#contact">View project</a>
              </article>
            ))}
          </div>
        </section>

        <section className="section testimonials-section">
          <div className="section-heading">
            <p className="section-eyebrow">Client Testimonials</p>
            <h2>What clients say</h2>
          </div>

          <div className="testimonials-grid">
            {testimonials.map((testimonial, index) => (
              <article key={testimonial.name} className="testimonial">
                <div className="testimonial-header">
                  <div className="testimonial-avatar" aria-hidden="true">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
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
            <p className="section-eyebrow">Contact</p>
            <h2>Let&apos;s build your next product.</h2>
            <p>
              Need a landing page, polished frontend or a product concept with strong visual
              identity? Eye Studio is ready to help.
            </p>
            <div className="contact-actions">
              <a className="button button-primary" href={`mailto:${contactEmail}`}>
                {contactEmail}
              </a>
              <a className="button button-ghost" href="#top">
                Back to top
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
