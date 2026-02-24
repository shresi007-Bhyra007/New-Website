"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Role = "student" | "institution" | "recruiter";

type RoleContent = {
  label: string;
  eyebrow: string;
  headline: string;
  summary: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  points: string[];
};

const roleContent: Record<Role, RoleContent> = {
  student: {
    label: "Students",
    eyebrow: "Career Momentum",
    headline: "Get hired faster with proof, not just promises.",
    summary:
      "Build your profile, unlock matching jobs and internships, and move from campus to career with confidence.",
    primaryCtaLabel: "Get App",
    primaryCtaHref: "/get-app",
    secondaryCtaLabel: "Start Registration",
    secondaryCtaHref: "/login",
    points: [
      "AI-matched opportunities for your profile",
      "Skill credibility built through real proof",
      "Events, certifications, and hiring tracks"
    ]
  },
  institution: {
    label: "Institutions",
    eyebrow: "Placement Transformation",
    headline: "Run placement operations like a world-class system.",
    summary:
      "Centralize student readiness, recruiter engagement, and placement outcomes in one platform built for scale.",
    primaryCtaLabel: "Request Demo",
    primaryCtaHref: "/demo",
    secondaryCtaLabel: "Talk To Team",
    secondaryCtaHref: "/contact",
    points: [
      "Track readiness and outcomes at cohort level",
      "Drive stronger recruiter relationships",
      "Automate workflows across placement teams"
    ]
  },
  recruiter: {
    label: "Recruiters",
    eyebrow: "Hiring Precision",
    headline: "Source verified talent pipelines from top campuses.",
    summary:
      "Identify high-intent candidates faster, run structured campus campaigns, and reduce hiring noise.",
    primaryCtaLabel: "Request Demo",
    primaryCtaHref: "/demo",
    secondaryCtaLabel: "Explore Talent Pool",
    secondaryCtaHref: "/jobs-internships",
    points: [
      "Role-fit matching with data-backed profiles",
      "Faster screening and shortlist quality",
      "One place for campus hiring execution"
    ]
  }
};

const metricItems = [
  { value: "3x", label: "Higher response intent from role-personalized journeys" },
  { value: "50+", label: "Campus workflows automated in one operating layer" },
  { value: "24/7", label: "Student acquisition and employer demand engine" },
  { value: "100x", label: "Design and conversion ambition vs market standard" }
];

const featureCards = [
  {
    title: "Persona-Adaptive Experience",
    text: "Landing journeys instantly adapt messaging and CTA depth by user type."
  },
  {
    title: "Proof-Driven Profiles",
    text: "Students showcase verified capability signals that improve hiring confidence."
  },
  {
    title: "Outcome Analytics",
    text: "Institutions monitor readiness, participation, and placement performance in real time."
  },
  {
    title: "Recruiter Workspace",
    text: "Recruiters manage sourcing, campaigns, and campus collaboration from one command center."
  },
  {
    title: "Event + Opportunity Graph",
    text: "Unify events, jobs, internships, certifications, and applications inside one growth loop."
  },
  {
    title: "Conversion Infrastructure",
    text: "Every key screen is structured to move users toward registration, demo, or engagement."
  }
];

const navLinks = [
  { label: "Students", href: "/students" },
  { label: "Institutions", href: "/institutions" },
  { label: "Recruiters", href: "/employers" },
  { label: "Events", href: "/events" },
  { label: "Jobs/Internships", href: "/jobs-internships" },
  { label: "Blogs", href: "/blogs" }
];

const quickItems = [
  {
    title: "Events Engine",
    text: "Launch campus hiring events with measurable conversion funnels from invite to offer.",
    href: "/events"
  },
  {
    title: "Jobs + Internships",
    text: "Single marketplace for discovery, application, and pipeline tracking.",
    href: "/jobs-internships"
  },
  {
    title: "Movement Stories",
    text: "Narrative-led content to build a cult brand around talent revolution in India.",
    href: "/blogs"
  }
];

export default function HomePage() {
  const [activeRole, setActiveRole] = useState<Role>("student");
  const current = useMemo(() => roleContent[activeRole], [activeRole]);

  return (
    <div className="site-shell">
      <header className="tp-nav container">
        <Link className="brand" href="/">
          TALENT<span>PROOF</span>
        </Link>
        <nav className="main-nav" aria-label="Primary">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          <Link className="btn btn-ghost" href="/login">
            Log In
          </Link>
          <Link className="btn btn-solid" href="/get-app">
            Get App
          </Link>
        </div>
      </header>

      <main>
        <section className="hero container">
          <p className="eyebrow reveal">The Talent Revolution, Engineered</p>
          <h1 className="hero-title reveal delay-1">
            India&apos;s most conversion-focused career network for
            <span> students, institutions, and recruiters.</span>
          </h1>
          <p className="hero-copy reveal delay-2">
            Built with ruthless product clarity, premium design craft, and measurable acquisition
            systems that transform visits into active users.
          </p>

          <div className="role-switch reveal delay-3" role="tablist" aria-label="Select persona">
            {(Object.keys(roleContent) as Role[]).map((role) => (
              <button
                key={role}
                type="button"
                className={`role-pill ${role === activeRole ? "active" : ""}`}
                onClick={() => setActiveRole(role)}
              >
                {roleContent[role].label}
              </button>
            ))}
          </div>

          <article className="persona-card reveal delay-4">
            <p className="persona-eyebrow">{current.eyebrow}</p>
            <h2>{current.headline}</h2>
            <p>{current.summary}</p>
            <ul>
              {current.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="persona-actions">
              <Link className="btn btn-solid" href={current.primaryCtaHref}>
                {current.primaryCtaLabel}
              </Link>
              <Link className="btn btn-ghost" href={current.secondaryCtaHref}>
                {current.secondaryCtaLabel}
              </Link>
            </div>
          </article>
        </section>

        <section className="metrics container">
          {metricItems.map((metric) => (
            <article key={metric.label} className="metric-card reveal">
              <p className="metric-value">{metric.value}</p>
              <p className="metric-label">{metric.label}</p>
            </article>
          ))}
        </section>

        <section className="features container">
          <div className="section-head reveal">
            <p className="eyebrow">Platform Architecture</p>
            <h2>Designed to convert. Built to scale. Crafted to lead.</h2>
          </div>
          <div className="feature-grid">
            {featureCards.map((feature, index) => (
              <article
                key={feature.title}
                className="feature-card reveal"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="journey container">
          <div className="section-head reveal">
            <p className="eyebrow">How Talentproof Wins</p>
            <h2>One system. Three growth loops. Continuous momentum.</h2>
          </div>
          <div className="journey-grid">
            <article className="journey-step reveal">
              <span>01</span>
              <h3>Acquire</h3>
              <p>Drive high-intent user acquisition with role-led storytelling and clear action paths.</p>
            </article>
            <article className="journey-step reveal">
              <span>02</span>
              <h3>Activate</h3>
              <p>Convert visitors into active users through guided onboarding and proof-first workflows.</p>
            </article>
            <article className="journey-step reveal">
              <span>03</span>
              <h3>Accelerate</h3>
              <p>Reinforce engagement with opportunities, events, and measurable career outcomes.</p>
            </article>
          </div>
        </section>

        <section className="quick-links container">
          {quickItems.map((item, index) => (
            <article key={item.title} className="quick-card reveal" style={{ animationDelay: `${index * 90}ms` }}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <Link href={item.href}>Explore</Link>
            </article>
          ))}
        </section>

        <section className="movement container reveal">
          <p className="eyebrow">Not Just A Product</p>
          <h2>We are building India&apos;s most trusted talent movement.</h2>
          <p>
            Talentproof is a category-defining platform for students, institutions, and recruiters
            who want performance over noise. This is infrastructure for the next decade of career
            mobility.
          </p>
          <div className="movement-actions">
            <Link className="btn btn-solid" href="/demo">
              Request Demo
            </Link>
            <Link className="btn btn-ghost" href="/contact">
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      <footer className="footer container">
        <p>Talentproof. Proof over promises.</p>
        <div>
          <Link href="/faq">FAQ</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/contact">Contact</Link>
        </div>
      </footer>
    </div>
  );
}
