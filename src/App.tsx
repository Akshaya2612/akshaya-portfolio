import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import cookiesImage from "./images/cookies.gif";
import booksImage from "./images/books.jpg";
import boardGameImage from "./images/board_game.jpg";
import readingImage from "./images/reading.jpg";
import travellingImage from "./images/travelling.jpg";
import amazonPhoto from "./images/amazon.jpg";
import portrait from "./images/portrait.jpg";
import {
  identity, story, writing, building, contact, offClock, earlierRoles,
  experience, systemsWork, Post, Experience, CaseStudy,
} from "./data/content";

// ================= tiny hash router for posts =================
function useRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const fn = () => setHash(window.location.hash);
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  const m = hash.match(/^#\/writing\/(.+)$/);
  return m ? m[1] : null;
}

// Single scrolling page: sections are anchors; this tracks which one is in view for the nav.
const SECTIONS = [["top", "Home"], ["work", "Work"], ["lab", "Rabbit holes"], ["experience", "Experience"], ["about", "About"]] as const;
function useActiveSection() {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-40% 0px -55% 0px" });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

// ================= pieces =================
// Case-study copy may mark emphasis with **double asterisks**; render those runs as <strong>.
function Emph({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((part, i) => part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>)}</>;
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

// ================= motion =================
// Splits text so each word (or letter) can rise in. Screen readers get the plain text once.
function Words({ text, by = "word" }: { text: string; by?: "word" | "char" }) {
  const parts = by === "char" ? Array.from(text) : text.split(" ");
  return (
    <span className="split">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {parts.map((part, i) => <span key={i}><span className="w-mask"><span className="w" style={{ "--i": i } as CSSProperties}>{part}</span></span>{by === "word" && i < parts.length - 1 ? " " : ""}</span>)}
      </span>
    </span>
  );
}

// Adds .is-in to every [data-reveal] element as it scrolls into view, and .scrolled to <html> past the hero.
// With reduced motion (or no IntersectionObserver) nothing is hidden: the .motion class is never added.
function useMotion(key: string | null) {
  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => root.classList.toggle("scrolled", window.scrollY > 140);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let io: IntersectionObserver | undefined;
    if (!reduce && "IntersectionObserver" in window) {
      root.classList.add("motion");
      io = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io?.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      document.querySelectorAll("[data-reveal]").forEach(el => io?.observe(el));
    }
    return () => { io?.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, [key]);
}

// The portrait leans a few degrees toward the cursor, on devices with a mouse only.
function TiltPortrait({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (!img || !window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = img.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
        img.style.transform = `perspective(900px) rotateY(${dx * 9}deg) rotateX(${-dy * 7}deg) translate(${dx * 6}px, ${dy * 6}px)`;
      });
    };
    window.addEventListener("pointermove", onMove);
    return () => { window.removeEventListener("pointermove", onMove); cancelAnimationFrame(frame); };
  }, []);
  return <img ref={ref} className="hero-portrait" src={src} alt={alt} width="640" height="640" />;
}

function ResumeLink({ className, children }: { className: string; children: ReactNode }) {
  // Until a résumé is set in content.ts, this falls back to LinkedIn so the button never leads nowhere.
  return identity.resume
    ? <a className={className} href={identity.resume} target="_blank" rel="noreferrer">{children}</a>
    : <a className={className} href={identity.linkedin} target="_blank" rel="noreferrer">View LinkedIn</a>;
}
const mailHref = identity.email ? `mailto:${identity.email}` : "#contact";

function Nav() {
  const active = useActiveSection();
  return (
    <nav className="nav">
      <a className="nav-name" href="#top">Akshaya</a>
      <div className="nav-links">
        {SECTIONS.filter(([id]) => id !== "top").map(([id, label]) => <a key={id} aria-current={active === id ? "page" : undefined} href={`#${id}`}>{label}</a>)}
      </div>
      <ResumeLink className="nav-cta">Download résumé</ResumeLink>
    </nav>
  );
}

function Hero() {
  return (
    <header className="hero hero-with-portrait" id="top">
      <div className="hero-copy">
        <p className="hero-hello">{identity.hello}</p>
        <h1 data-reveal><Words text={identity.headline} /></h1>
        <p className="hero-punch">{identity.punch}</p>
        <p className="hero-intro">{identity.intro}</p>
        <div className="hero-ctas">
          <ResumeLink className="btn-primary">Download résumé</ResumeLink>
          <a className="btn-sticky" href={mailHref}>Email me →</a>
        </div>
        <p className="hero-roles">{identity.roles}</p>
      </div>
      <div className="hero-photo">
        <TiltPortrait src={portrait} alt={identity.name} />
        <span className="hero-badge">{identity.badge}</span>
      </div>
    </header>
  );
}

function Logo({ stop }: { stop: Experience }) {
  // Logos live in public/logos/<file>; if the file is missing, fall back to a monogram so the layout holds.
  const [failed, setFailed] = useState(false);
  if (!stop.logo || failed) return <span className="track-logo track-logo-mono" aria-hidden="true">{stop.company.split(/[^A-Za-z]+/).filter(w => w && w[0] === w[0].toUpperCase()).slice(0, 2).map(w => w[0]).join("")}</span>;
  return <img className="track-logo" src={`logos/${stop.logo}`} alt={`${stop.company} logo`} loading="lazy" onError={() => setFailed(true)} />;
}

function ExperienceTrackRecord() {
  return <section id="experience" className="section track-record"><Eyebrow>The Route</Eyebrow><h2 data-reveal><Words text="Experience" /></h2><div className="track-list">{experience.stops.filter(stop => !["apple-internship", "ph-technologies"].includes(stop.id)).map(stop => <article className="track-card" key={stop.id} data-reveal="fade"><div className="track-meta"><Logo stop={stop} /><span className="track-dates">{stop.dates}</span><strong>{stop.title}</strong><b>{stop.company}</b><small>{stop.city}</small></div><div className="track-content"><h3>{stop.summary}</h3>{stop.id === "amazon-platforms" && <a className="role-work-link" href="#work">Read the case studies →</a>}</div></article>)}</div><p className="earlier-roles">{earlierRoles}</p></section>;
}

// Small hand-drawn before/after sketches for the case studies. Drawn inline so they use the page's handwriting font.
type SketchKind = "warehouse" | "gates" | "migration" | "medic" | "beats";
const INK = "#2b2d33", RED = "#b85a22", GREEN = "#1f8a4c", DGREEN = "#1f4a2e", YEL = "#fdf3b8", MINT = "#dcf3e3", BLUE = "#dcecfb";

function SketchBefore({ kind }: { kind: SketchKind }) {
  if (kind === "warehouse") {
    return <>{Array.from({ length: 13 }, (_, i) => {
      const x = 8 + (i % 5) * 25, y = 30 + Math.floor(i / 5) * 22, r = ((i * 37) % 7) - 3;
      return <g key={i} transform={`rotate(${r} ${x + 10} ${y + 8})`}><rect x={x} y={y} width="20" height="16" rx="2" fill={YEL} stroke={INK} strokeWidth="1.3" /><path d={`M${x + 4} ${y + 9} q3 -4 6 0 t6 0`} fill="none" stroke={RED} strokeWidth="1.2" strokeLinecap="round" /></g>;
    })}</>;
  }
  if (kind === "gates") {
    // a self-service workflow running straight into production, and breaking it
    return <>
      {[0, 1, 2].map(i => <rect key={i} x={10 + i * 30} y={50} width="22" height="18" rx="2" fill={YEL} stroke={INK} strokeWidth="1.3" />)}
      <path d="M32 59 h8 M62 59 h8 M92 59 h10" stroke={INK} strokeWidth="1.3" />
      <rect x="104" y="44" width="28" height="30" rx="3" fill="#fde2d6" stroke={RED} strokeWidth="1.5" />
      <text x="107" y="40" className="sk-tiny">prod</text>
      <path d="M112 50 l12 18 M124 50 l-12 18" stroke={RED} strokeWidth="2.6" strokeLinecap="round" />
    </>;
  }
  if (kind === "migration") {
    // a messy pile of code files
    return <>{[[12, 52, -8], [34, 40, 6], [58, 54, -3], [82, 38, 9], [104, 52, -6], [46, 66, 4], [72, 66, -9]].map(([x, y, r], i) =>
      <g key={i} transform={`rotate(${r} ${x + 11} ${y + 13})`}><path d={`M${x} ${y} h16 l6 6 v20 h-22 z`} fill="#fff" stroke={INK} strokeWidth="1.3" /><text x={x + 3} y={y + 18} className="sk-code">{"</>"}</text></g>)}
      <text x="22" y="34" className="sk-tiny">×40</text>
    </>;
  }
  if (kind === "beats") {
    // the same few big stars, served again and again
    return <>
      {[[14, 36, -6], [52, 30, 4], [90, 38, -3], [33, 66, 5], [71, 66, -5]].map(([x, y, r], i) =>
        <g key={i} transform={`rotate(${r} ${x + 14} ${y + 12})`}><rect x={x} y={y} width="28" height="24" rx="3" fill={YEL} stroke={INK} strokeWidth="1.3" /><path d={`M${x + 14} ${y + 5} l2.4 5 l5.4 .6 l-4 3.7 l1.1 5.3 l-4.9 -2.7 l-4.9 2.7 l1.1 -5.3 l-4 -3.7 l5.4 -.6 z`} fill={RED} stroke={RED} strokeWidth=".6" strokeLinejoin="round" /></g>)}
      <text x="108" y="84" className="sk-tiny">↻</text>
    </>;
  }
  // medic: corrections bouncing back and forth by email
  return <>
    {[[14, 40], [80, 66]].map(([x, y], i) => <g key={i}><rect x={x} y={y} width="34" height="22" rx="2" fill="#fff" stroke={INK} strokeWidth="1.3" /><path d={`M${x} ${y} l17 12 l17 -12`} fill="none" stroke={INK} strokeWidth="1.3" /></g>)}
    <path d="M50 46 C 72 40, 86 46, 94 62" fill="none" stroke={RED} strokeWidth="1.5" strokeLinecap="round" markerEnd="url(#sk-arrow-red)" />
    <path d="M78 84 C 56 92, 38 86, 30 66" fill="none" stroke={RED} strokeWidth="1.5" strokeLinecap="round" markerEnd="url(#sk-arrow-red)" />
    <text x="54" y="74" className="sk-tiny">↻</text>
  </>;
}

function SketchAfter({ kind }: { kind: SketchKind }) {
  if (kind === "warehouse") {
    return <g transform="rotate(-2 240 62)"><rect x="204" y="34" width="72" height="54" rx="3" fill={MINT} stroke={DGREEN} strokeWidth="1.5" /><path d="M222 62 l10 10 l22 -24" fill="none" stroke={GREEN} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></g>;
  }
  if (kind === "gates") {
    // the same workflow, with two approval stamps on it
    return <>
      <rect x="206" y="44" width="68" height="36" rx="3" fill={MINT} stroke={DGREEN} strokeWidth="1.5" />
      {[[222, 62], [258, 62]].map(([cx, cy], i) => <g key={i} transform={`rotate(${i ? 8 : -10} ${cx} ${cy})`}><circle cx={cx} cy={cy} r="12" fill="#fff" stroke={GREEN} strokeWidth="2" /><path d={`M${cx - 6} ${cy} l4 5 l8 -9`} fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></g>)}
    </>;
  }
  if (kind === "migration") {
    // a tidy stack of config cards, plus the manual
    return <>
      {[0, 1, 2].map(i => <rect key={i} x={206 + i * 3} y={40 + i * 6} width="40" height="30" rx="2" fill={i === 2 ? MINT : "#fff"} stroke={DGREEN} strokeWidth="1.4" />)}
      <path d="M218 62 h22 M218 68 h16" stroke={DGREEN} strokeWidth="1.3" strokeLinecap="round" />
      <g transform="rotate(6 268 62)"><rect x="256" y="44" width="22" height="30" rx="2" fill={BLUE} stroke={INK} strokeWidth="1.4" /><path d="M261 52 h12 M261 58 h12 M261 64 h8" stroke={INK} strokeWidth="1.1" strokeLinecap="round" /></g>
    </>;
  }
  if (kind === "beats") {
    // two waveforms that match, with a check
    return <>
      <path d="M204 48 l6 -8 l6 14 l6 -18 l6 22 l6 -14 l6 8 l6 -6" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M204 72 l6 -8 l6 14 l6 -18 l6 22 l6 -14 l6 8 l6 -6" fill="none" stroke={GREEN} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(6 268 60)"><circle cx="268" cy="60" r="11" fill={MINT} stroke={GREEN} strokeWidth="2" /><path d="M262 60 l4 5 l8 -9" fill="none" stroke={GREEN} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>;
  }
  // medic: a signed change landing on a health worker's phone
  return <>
    <rect x="232" y="32" width="30" height="54" rx="5" fill="#fff" stroke={INK} strokeWidth="1.5" />
    <path d="M241 60 l5 6 l11 -13" fill="none" stroke={GREEN} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M204 72 c4 -10 8 8 12 -2 s6 -8 10 0" fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M204 80 h22" stroke={INK} strokeWidth="1" />
  </>;
}

const SKETCH_TEXT: Record<SketchKind, { aria: string; before: [string, string]; after: [string, string] }> = {
  warehouse: { aria: "Before: 13 services, each edited by hand. After: one small review to approve.", before: ["13 hand edits,", "7–8 h deploy each"], after: ["1 short review,", "then go"] },
  gates: { aria: "Before: a workflow went straight to production and broke it. After: the same workflow with two approval stamps.", before: ["straight to prod,", "and it broke"], after: ["two quick", "sign-offs"] },
  migration: { aria: "Before: a messy pile of about 40 workflows written as code. After: tidy configuration cards and a manual.", before: ["~40 workflows", "stuck in code"], after: ["config + a", "manual"] },
  beats: { aria: "Before: the same few popular artists, served again and again. After: two waveforms that match, picked by sound alone.", before: ["the same big", "artists, again"], after: ["matched by", "sound alone"] },
  medic: { aria: "Before: corrections bouncing back and forth by email for weeks. After: a clinician signs and the change ships.", before: ["email loops,", "weeks to months"], after: ["clinician signs,", "then it ships"] },
};

function CaseSketch({ kind }: { kind: SketchKind }) {
  const t = SKETCH_TEXT[kind];
  return (
    <svg className="case-sketch" viewBox="0 0 290 150" role="img" aria-label={t.aria}>
      <defs>
        <filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="1.6" /></filter>
        <marker id="sk-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 L9 5 L1 9" fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" /></marker>
        <marker id="sk-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L9 5 L1 9" fill="none" stroke={RED} strokeWidth="1.8" strokeLinecap="round" /></marker>
      </defs>
      <text x="8" y="18" className="sk-label">before</text>
      <text x="206" y="18" className="sk-label">after</text>
      <g filter="url(#wobble)"><SketchBefore kind={kind} /></g>
      <path d="M140 62 C 158 48, 176 48, 194 60" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" markerEnd="url(#sk-arrow)" filter="url(#wobble)" />
      <g filter="url(#wobble)"><SketchAfter kind={kind} /></g>
      <text x="8" y="116" className="sk-note">{t.before[0]}</text>
      <text x="8" y="134" className="sk-note">{t.before[1]}</text>
      <text x="206" y="116" className="sk-note">{t.after[0]}</text>
      <text x="206" y="134" className="sk-note">{t.after[1]}</text>
    </svg>
  );
}

function CaseStudyCard({ card, index }: { card: CaseStudy; index: number }) {
  const sh = card.short;
  return (
    <article className="case-study" id={card.id} key={card.id} data-reveal>
      <div className="case-study-index">0{index + 1}</div>
      <div className="case-study-main">
        <div className="case-head">
          <div>
            <p className="system-label">{card.label}</p>
            <h3>{sh.title}</h3>
            <p className="case-who">For: {sh.who}</p>
          </div>
          {sh.sketch && <CaseSketch kind={sh.sketch} />}
        </div>
        <div className="sticky-row">
          <div className="sticky sticky-yellow"><span className="sticky-label">Before</span><p>{sh.before}</p></div>
          <div className="sticky sticky-blue"><span className="sticky-label">What I changed</span><p>{sh.change}</p></div>
          <div className="sticky sticky-green"><span className="sticky-label">After</span><p className="sticky-big">{sh.result.value}</p><p>{sh.result.label}</p></div>
        </div>
        {card.doc && <a className="case-doc-link" href={card.doc.url} target="_blank" rel="noreferrer">{card.doc.label} →</a>}
        <details className="case-details">
          <summary>Under the hood</summary>
          <div className="case-details-body">
            <p className="case-full-title">{card.title}</p>
            {card.context && <p className="case-study-context"><span className="case-label">TEAM CONTEXT</span><Emph text={card.context} /></p>}
            <div className="case-built"><span className="case-label">THE CONSTRAINT</span><p><Emph text={card.problem} /></p></div>
            <div className="case-built"><span className="case-label">THE HARD CALL</span><p><Emph text={card.hardCall} /></p></div>
            {card.tradeoff && <div className="case-built"><span className="case-label">THE TRADEOFF</span><p><Emph text={card.tradeoff} /></p></div>}
            {card.cut && <div className="case-built"><span className="case-label">WHAT WE CUT</span><p><Emph text={card.cut} /></p></div>}
            <div className="case-built"><span className="case-label">WHAT I BUILT</span><p><Emph text={card.contribution} /></p></div>
            <div className="case-built"><span className="case-label">THE RESULT</span><p><Emph text={card.outcome} /></p></div>
            {card.aside && <aside className="case-study-aside"><span className="case-label">{card.aside.label}</span><p><Emph text={card.aside.text} /></p></aside>}
            {card.image && <figure className="case-study-figure"><img src={card.image.src} alt={card.image.alt} loading="lazy" /></figure>}
            <div className="case-tags">{card.pattern.split(" · ").map(tag => <span key={tag}>{tag}</span>)}</div>
            {card.related && <a className="role-work-link" href={card.related.url} target="_blank" rel="noreferrer">Read the write-up: {card.related.title} ↗</a>}
          </div>
        </details>
      </div>
    </article>
  );
}

function FeaturedCaseStudies() {
  return <section id="work" className="section featured-case-studies"><Eyebrow>{systemsWork.chapter}</Eyebrow><h2 data-reveal><Words text={systemsWork.title} /></h2><p className="section-sub">{systemsWork.sub}</p><div className="case-study-list">{systemsWork.cards.map((card, i) => <CaseStudyCard card={card} index={i} key={card.id} />)}</div><div className="also"><span className="case-label">Also</span><ul className="also-list">{systemsWork.also.map(item => <li key={item.title}><strong>{item.title}</strong><span>{item.line}</span></li>)}</ul></div></section>;
}

function Story() {
  return (
    <section id="about" className="section">
      <Eyebrow>{story.chapter}</Eyebrow>
      <h2 data-reveal><Words text={story.title} /></h2>
      <div className="story-split" data-reveal="fade">
        <div>{story.paras.map((p, i) => <p key={i} className="prose">{p}</p>)}</div>
        <figure className="story-photo"><img src={amazonPhoto} alt={story.photo.alt} loading="lazy" /><figcaption>{story.photo.caption}</figcaption></figure>
      </div>
    </section>
  );
}

function Writing() {
  const published = writing.posts.filter(p => !p.draft);
  return (
    <section id="writing" className="section">
      <Eyebrow>{writing.chapter}</Eyebrow>
      <h2 data-reveal><Words text={writing.title} /></h2>
      <p className="section-sub">{writing.sub}</p>
      <div className="post-list">
        {published.map(p => (
          <a key={p.slug} className="post-row"
             href={p.external ? p.external : `#/writing/${p.slug}`}
             {...(p.external ? { target: "_blank", rel: "noreferrer" } : {})}>
            <h3>{p.title}{p.external && <span className="ext"> ↗</span>}</h3>
            <p>{p.teaser}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function PostPage({ post }: { post: Post }) {
  useEffect(() => { window.scrollTo(0, 0); }, [post.slug]);
  return (
    <article className="section post-page">
      <a href="#lab" className="back">← All writing</a>
      <h1 className="post-title">{post.title}</h1>
      {(post.body ?? []).map((p, i) => <p key={i} className="prose">{p}</p>)}
    </article>
  );
}

function Building() {
  return (
    <section id="lab" className="section">
      <Eyebrow>{building.chapter}</Eyebrow>
      <h2 data-reveal><Words text={building.title} /></h2>
      <div className="grid grid-2">
        {building.cards.map(c => (
          <article key={c.name} className="card" data-reveal="fade">
            <div className="tags">{c.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>
            <h3>{c.name}</h3>
            <p>{c.desc}</p>
            <p className="how">{c.how}</p>
            {"embed" in c && c.embed && <iframe className="project-preview" src={c.embed} title={`${c.name} interactive preview`} loading="lazy" allow="clipboard-write; microphone" />}
            <div className="links">
              {c.links.map(l => <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Contact() {
  return (
    <footer id="contact" className="section contact">
      <Eyebrow>{contact.chapter}</Eyebrow>
      <h2 data-reveal><Words text={contact.title} /></h2>
      <p className="section-sub center">{contact.line}</p>
      <div className="links contact-links">
        {identity.email && <a className="btn-sticky" href={mailHref}>Email me →</a>}
        {identity.resume && <ResumeLink className="btn-primary">Download résumé</ResumeLink>}
        <a href={identity.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
        <a href={identity.github} target="_blank" rel="noreferrer">GitHub ↗</a>
      </div>
      <p className="closing">{contact.closing}</p>
      <p className="giant-name" data-reveal aria-hidden="true"><Words text="Akshaya" by="char" /></p>
    </footer>
  );
}

function OffClock() {
  const images: Record<string, string> = { cookies: cookiesImage, travelling: travellingImage, books: booksImage, board_game: boardGameImage, reading: readingImage };
  return (
    <section id="off-clock" className="section off-clock">
      <Eyebrow>{offClock.chapter}</Eyebrow>
      <h2 data-reveal><Words text={offClock.title} /></h2>
      <p className="section-sub">{offClock.sub}</p>
      <div className="off-clock-grid">
        {offClock.cards.map(card => (
          <article className="off-clock-card" key={card.title} data-reveal="fade">
            {"image" in card && card.image && <div className="image-slot"><img src={images[card.image]} alt="" /></div>}
            <span className="off-clock-symbol" aria-hidden="true">{card.symbol}</span>
            <h3>{card.title}</h3>
            <p>{card.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const slug = useRoute();
  useMotion(slug);
  const post = slug ? writing.posts.find(p => p.slug === slug && !p.external) : null;
  useEffect(() => {
    // After the page renders, honour a deep link like #governance or #/writing/<slug>.
    const id = window.location.hash.replace(/^#/, "");
    const el = id && !id.startsWith("/") ? document.getElementById(id) : null;
    if (el) { el.scrollIntoView(); window.addEventListener("load", () => el.scrollIntoView(), { once: true }); }
  }, [post]);
  if (post) return <><Nav /><PostPage post={post} /></>;
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <FeaturedCaseStudies />
        <Building />
        <ExperienceTrackRecord />
        <Writing />
        <Story />
        <OffClock />
      </main>
      <Contact />
    </>
  );
}
