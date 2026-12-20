export type ProjectCategory = 'Product Design' | 'Illustration' | 'Brand Identity';

export type IllustrationKey =
  | 'wayfinder'
  | 'koto'
  | 'loomis'
  | 'fieldnotes'
  | 'verve'
  | 'monotype';

export type LogoStyle = 'wordmark' | 'monogram' | 'image';

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  client: string;
  summary: string;
  illustration: IllustrationKey;
  imageUrl?: string;
  featured?: boolean;
  role: string;
  deliverables: string[];
  outcomeMetric: string;
  challenge: string;
  solution: string;
}

export interface BlogPost {
  id: string;
  title: string;
  topic: string;
  date: string;
  readTime: string;
  excerpt: string;
  paragraphs: string[];
  keyTakeaway: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  outcome: string;
  avatarUrl?: string;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  studio: string;
  location: string;
}

export interface CapabilityItem {
  id: string;
  index: string;
  title: string;
  description: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

export interface BrandSettings {
  siteName: string;
  pageTitle: string;
  logoStyle: LogoStyle;
  logoText: string;
  logoMonogram: string;
  logoImageUrl: string;
  studioEmail: string;
  locationLabel: string;
  footerCopyright: string;
}

export interface HeroSettings {
  kicker: string;
  headline: string;
  description: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  stats: StatItem[];
}

export interface AboutSettings {
  heading: string;
  bio: string;
  capabilities: CapabilityItem[];
  experience: ExperienceItem[];
}

export interface ContactSettings {
  heading: string;
  description: string;
  ctaLabel: string;
  availabilityNote: string;
}

export interface SiteContent {
  brand: BrandSettings;
  hero: HeroSettings;
  portfolioHeading: string;
  portfolioSubheading: string;
  projects: ProjectItem[];
  blogHeading: string;
  blogSubheading: string;
  posts: BlogPost[];
  testimonialsHeading: string;
  testimonialsSubheading: string;
  testimonials: TestimonialItem[];
  about: AboutSettings;
  contact: ContactSettings;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  sentAt: string;
}
