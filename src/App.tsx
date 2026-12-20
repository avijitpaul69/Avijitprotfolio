import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowRight, ArrowUp, Globe, Mail } from 'lucide-react';
import { auth } from './firebase';
import { fetchSiteContentFromFirestore } from './services/firebaseCms';
import { DEFAULT_SITE_CONTENT } from './data/defaultSiteContent';
import type {
  BlogPost,
  ContactMessage,
  ProjectItem,
  SiteContent,
} from './types/cms';
import {
  AboutStudioIllustration,
  HeroStudioIllustration,
  ProjectIllustration,
  SayHelloIllustration,
} from './components/InkIllustrations';
import { Navbar, NavSection } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { BlogModal } from './components/BlogModal';
import { ContactModal } from './components/ContactModal';
import { AdminPanel } from './components/AdminPanel';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [isAdminView, setIsAdminView] = useState<boolean>(() => isAdminPath());
  // Auth bearer token held strictly in memory (never in localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('portfolio');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactSubject, setContactSubject] = useState('');
  const [sessionSentCount, setSessionSentCount] = useState(0);
  const [brokenProjectImages, setBrokenProjectImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setFirebaseAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialContent() {
      const firestoreContent = await fetchSiteContentFromFirestore();
      if (active && firestoreContent) {
        setContent(firestoreContent);
        return;
      }

      try {
        const res = await fetch('/api/content');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = (await res.json()) as SiteContent;
          if (active && data && data.brand && data.hero) {
            setContent(data);
          }
        }
      } catch {
        // Fallback to DEFAULT_SITE_CONTENT
      }
    }
    void loadInitialContent();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (content.brand.pageTitle) {
      document.title = content.brand.pageTitle;
    }
  }, [content.brand.pageTitle]);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminView(isAdminPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(content.projects.map((p) => p.category).filter(Boolean))
    );
    return ['All', ...unique];
  }, [content.projects]);

  useEffect(() => {
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return content.projects;
    return content.projects.filter((p) => p.category === selectedCategory);
  }, [content.projects, selectedCategory]);

  useEffect(() => {
    if (isAdminView) return;
    const sections: NavSection[] = [
      'portfolio',
      'blog',
      'testimonials',
      'about',
      'contact',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as NavSection;
            if (sections.includes(id)) {
              setActiveSection(id);
            }
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 }
    );

    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isAdminView]);

  const openAdminView = () => {
    if (!isAdminPath()) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const exitAdminView = () => {
    if (isAdminPath()) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminView(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    const target = document.getElementById(section);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdjacentProject = (direction: 'prev' | 'next') => {
    if (!activeProject || content.projects.length === 0) return;
    const index = content.projects.findIndex((p) => p.id === activeProject.id);
    if (index === -1) return;
    const nextIndex =
      direction === 'next'
        ? (index + 1) % content.projects.length
        : (index - 1 + content.projects.length) % content.projects.length;
    setActiveProject(content.projects[nextIndex]);
  };

  const handleNextPost = () => {
    if (!activePost || content.posts.length === 0) return;
    const index = content.posts.findIndex((p) => p.id === activePost.id);
    if (index === -1) return;
    setActivePost(content.posts[(index + 1) % content.posts.length]);
  };

  const handleSaveMessage = (_entry: ContactMessage) => {
    setSessionSentCount((c) => c + 1);
  };

  const handleOpenContact = (subject = '') => {
    setContactSubject(subject);
    setContactOpen(true);
  };

  if (isAdminView) {
    return (
      <AdminPanel
        content={content}
        token={adminToken}
        firebaseUser={firebaseUser}
        firebaseAuthReady={firebaseAuthReady}
        onTokenChange={setAdminToken}
        onContentSaved={(updated) => {
          setContent(updated);
          setBrokenProjectImages({});
        }}
        onExitAdmin={exitAdminView}
      />
    );
  }

  return (
    <div
      id="top"
      className="min-h-screen bg-[#EFEFEF] py-6 sm:py-10 px-4 sm:px-8 lg:px-12 text-[#141414]"
    >
      <main className="max-w-[1160px] mx-auto space-y-8">
        {/* 1. Opening Studio Hero Card */}
        <section
          aria-label="Introduction"
          className="rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] overflow-hidden"
        >
          <Navbar
            brand={content.brand}
            ctaLabel={content.hero.primaryCtaLabel}
            activeSection={activeSection}
            onNavigate={handleNavigate}
            onOpenContact={() => handleOpenContact()}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center pt-4 lg:pt-2">
            <div className="lg:col-span-5 flex items-end justify-start order-2 lg:order-1 pt-4 lg:pt-6">
              <HeroStudioIllustration className="w-[270px] sm:w-[320px] lg:w-[350px] h-auto -ml-1 select-none" />
            </div>

            <div className="lg:col-span-7 px-6 sm:px-10 lg:px-12 py-8 lg:py-14 order-1 lg:order-2">
              <p className="text-xs sm:text-sm font-medium text-[#757575]">
                {content.hero.kicker}
              </p>

              <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#111111] leading-[1.08] text-balance">
                {content.hero.headline}
              </h1>

              <p className="mt-5 text-[15px] sm:text-base leading-[1.65] text-[#4A4A4A] max-w-xl">
                {content.hero.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleOpenContact()}
                  className="inline-flex items-center justify-center rounded-full border border-[#141414] px-8 py-2.5 text-sm font-medium text-[#141414] whitespace-nowrap transition-colors duration-150 hover:bg-[#141414] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                >
                  {content.hero.primaryCtaLabel}
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate('portfolio')}
                  className="inline-flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-[#555555] hover:text-[#111111] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {content.hero.secondaryCtaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Full-width quiet studio metrics row */}
          {content.hero.stats.length > 0 && (
            <div className="border-t border-black/8 px-6 sm:px-10 lg:px-14 py-5 grid grid-cols-2 sm:grid-cols-4 gap-6 bg-[#FCFCFC]">
              {content.hero.stats.map((stat) => (
                <div key={stat.id}>
                  <p className="font-display text-lg font-bold text-[#111111] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#6E6E6E] mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Portfolio Showcase Card */}
        <section
          id="portfolio"
          aria-labelledby="portfolio-heading"
          className="scroll-mt-6 rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] px-6 sm:px-10 lg:px-14 py-12 sm:py-14"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2
                id="portfolio-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]"
              >
                {content.portfolioHeading}
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-[#555555] max-w-md">
                {content.portfolioSubheading}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter projects by discipline"
              className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F3F3F3] p-1 self-start md:self-auto"
            >
              {categories.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#111111] shadow-xs'
                        : 'text-[#666666] hover:text-[#111111]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => {
              const showCustomImage =
                Boolean(project.imageUrl) && !brokenProjectImages[project.id];
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setActiveProject(project)}
                  className="group text-left rounded-2xl border border-black/8 bg-white p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-black/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <div className="rounded-xl bg-[#F7F7F7] p-5 flex items-center justify-center aspect-[16/10] overflow-hidden">
                    {showCustomImage ? (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenProjectImages((prev) => ({
                            ...prev,
                            [project.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover rounded-lg transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <ProjectIllustration
                        kind={project.illustration}
                        className="w-full max-w-[220px] h-auto transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  <div className="mt-4 px-1 pb-1">
                    <div className="flex items-center gap-2 text-xs text-[#757575]">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-bold text-[#111111] group-hover:underline decoration-1 underline-offset-4">
                      {project.title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#525252] line-clamp-2">
                      {project.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Blog / Studio Journal Card */}
        <section
          id="blog"
          aria-labelledby="blog-heading"
          className="scroll-mt-6 rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] px-6 sm:px-10 lg:px-14 py-12 sm:py-14"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2
                id="blog-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]"
              >
                {content.blogHeading}
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-[#555555]">
                {content.blogSubheading}
              </p>
            </div>
            <span className="text-xs font-medium text-[#757575] tabular-nums">
              {content.posts.length} published notes
            </span>
          </div>

          <div className="mt-8 divide-y divide-black/8 border-t border-black/8">
            {content.posts.map((post) => (
              <div
                key={post.id}
                className="py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#757575]">
                    <span>{post.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.readTime}</span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-bold text-[#111111] text-balance">
                    <button
                      type="button"
                      onClick={() => setActivePost(post)}
                      className="text-left hover:underline decoration-1 underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-sm"
                    >
                      {post.title}
                    </button>
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#525252]">
                    {post.excerpt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePost(post)}
                  className="self-start md:self-center inline-flex items-center gap-2 rounded-full border border-[#D4D4D4] px-5 py-2 text-xs font-medium text-[#141414] whitespace-nowrap shrink-0 hover:border-[#141414] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
                >
                  Read note
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Testimonials Card */}
        {content.testimonials.length > 0 && (
          <section
            id="testimonials"
            aria-labelledby="testimonials-heading"
            className="scroll-mt-6 rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] px-6 sm:px-10 lg:px-14 py-12 sm:py-14"
          >
            <div>
              <h2
                id="testimonials-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]"
              >
                {content.testimonialsHeading}
              </h2>
              <p className="mt-2 text-sm sm:text-[15px] text-[#555555]">
                {content.testimonialsSubheading}
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {content.testimonials.map((item) => (
                <figure
                  key={item.id}
                  className="rounded-2xl border border-black/8 bg-[#FAFAFA] p-6 flex flex-col justify-between gap-6"
                >
                  <blockquote className="text-sm sm:text-[15px] leading-relaxed text-[#262626]">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>

                  <figcaption className="pt-4 border-t border-black/8">
                    <p className="font-display text-sm font-bold text-[#111111]">
                      {item.authorName}
                    </p>
                    <p className="text-xs text-[#666666] mt-0.5">
                      {item.authorRole} · {item.company}
                    </p>
                    {item.outcome && (
                      <p className="text-xs font-medium text-[#141414] mt-2 tabular-nums">
                        {item.outcome}
                      </p>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* 5. About & Capabilities Card */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="scroll-mt-6 rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] px-6 sm:px-10 lg:px-14 py-12 sm:py-14"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5">
              <h2
                id="about-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]"
              >
                {content.about.heading}
              </h2>
              <p className="mt-4 text-[15px] leading-[1.7] text-[#4A4A4A]">
                {content.about.bio}
              </p>
              <div className="mt-8 rounded-2xl bg-[#F8F8F8] border border-black/6 p-6 flex items-center justify-center">
                <AboutStudioIllustration className="w-full max-w-[240px] h-auto" />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-10">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#757575]">
                  Capabilities
                </h3>
                <div className="mt-4 divide-y divide-black/8 border-t border-black/8">
                  {content.about.capabilities.map((cap) => (
                    <div
                      key={cap.id}
                      className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4"
                    >
                      <span className="sm:col-span-1 font-display text-xs font-bold text-[#757575] tabular-nums pt-0.5">
                        {cap.index}.
                      </span>
                      <div className="sm:col-span-11">
                        <h4 className="font-display text-base font-bold text-[#111111]">
                          {cap.title}
                        </h4>
                        <p className="mt-1 text-sm leading-relaxed text-[#525252]">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#757575]">
                  Background
                </h3>
                <div className="mt-4 divide-y divide-black/8 border-t border-black/8">
                  {content.about.experience.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#111111]">{item.role}</p>
                        <p className="text-xs text-[#666666]">
                          {item.studio} · {item.location}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#757575] tabular-nums shrink-0">
                        {item.period}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Signature "Say hello!" Contact Card */}
        <section
          id="contact"
          aria-labelledby="say-hello-heading"
          className="scroll-mt-6 relative rounded-[28px] bg-white shadow-[0_4px_28px_rgba(0,0,0,0.03)] overflow-hidden min-h-[460px] flex flex-col justify-between"
        >
          <div className="flex items-center justify-between px-6 sm:px-10 lg:px-14 pt-7">
            <span className="text-xs font-medium text-[#8B8B8B]">
              {sessionSentCount > 0
                ? `${sessionSentCount} ${sessionSentCount === 1 ? 'note' : 'notes'} sent`
                : content.contact.availabilityNote}
            </span>

            <div className="flex items-center gap-3 text-[#B5B5B5]">
              <button
                type="button"
                onClick={() => handleNavigate('portfolio')}
                aria-label="Jump to portfolio"
                className="p-1.5 rounded-full hover:text-[#111111] transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleOpenContact()}
                aria-label="Open contact form"
                className="p-1.5 rounded-full hover:text-[#111111] transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 items-center pt-4 pb-10">
            <div className="md:col-span-5 flex items-end justify-start order-2 md:order-1 pt-6 md:pt-0">
              <SayHelloIllustration className="w-[260px] sm:w-[310px] lg:w-[340px] h-auto -ml-1 select-none" />
            </div>

            <div className="md:col-span-7 px-6 sm:px-10 lg:px-12 py-6 md:py-12 order-1 md:order-2">
              <h2
                id="say-hello-heading"
                className="font-display text-4xl sm:text-[46px] font-extrabold tracking-tight text-[#111111] leading-[1.1]"
              >
                {content.contact.heading}
              </h2>

              <p className="mt-4 text-[15px] sm:text-base leading-[1.65] text-[#4A4A4A] max-w-[340px]">
                {content.contact.description}
              </p>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => handleOpenContact()}
                  className="inline-flex items-center justify-center rounded-full border border-[#141414] px-9 py-2.5 text-sm font-medium text-[#141414] whitespace-nowrap transition-colors duration-150 hover:bg-[#141414] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
                >
                  {content.contact.ctaLabel}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleScrollToTop}
            aria-label="Scroll back to top"
            className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 w-10 h-10 rounded-full bg-[#EDEDED] text-[#666666] flex items-center justify-center hover:bg-[#141414] hover:text-white transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </section>

        {/* Quiet Editorial Footer with discreet Admin Panel link */}
        <footer className="px-2 py-2 flex flex-wrap items-center justify-between gap-4 text-xs text-[#757575]">
          <p>{content.brand.footerCopyright}</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('portfolio')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('blog')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Blog
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('testimonials')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              Testimonials
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleOpenContact()}
              className="hover:text-[#111111] transition-colors cursor-pointer"
            >
              {content.brand.studioEmail}
            </button>
            <button
              type="button"
              onClick={openAdminView}
              className="font-medium text-[#555555] hover:text-[#111111] transition-colors cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </footer>
      </main>

      {/* Modals */}
      <ProjectModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
        onSelectAdjacent={handleAdjacentProject}
        onOpenContactWithProject={(title) => {
          setActiveProject(null);
          handleOpenContact(title);
        }}
      />

      <BlogModal
        post={activePost}
        onClose={() => setActivePost(null)}
        onNextPost={handleNextPost}
      />

      <ContactModal
        isOpen={contactOpen}
        studioEmail={content.brand.studioEmail}
        ctaTitle={content.contact.ctaLabel}
        initialSubject={contactSubject}
        onClose={() => setContactOpen(false)}
        onMessageSaved={handleSaveMessage}
      />
    </div>
  );
}
