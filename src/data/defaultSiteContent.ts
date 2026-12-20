import type { SiteContent } from '../types/cms.ts';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brand: {
    siteName: 'Mila Vance',
    pageTitle: 'Mila Vance | Product Designer & Illustrator',
    logoStyle: 'wordmark',
    logoText: 'Mila Vance',
    logoMonogram: 'MV',
    logoImageUrl: '',
    studioEmail: 'hello@milavance.studio',
    locationLabel: 'London, UK',
    footerCopyright: '© 2026 Mila Vance Studio',
  },
  hero: {
    kicker: 'Product Designer & Ink Illustrator',
    headline: 'Design with human character.',
    description:
      'I partner with product teams and independent studios to shape calm digital interfaces, bespoke monochrome ink illustrations, and clear typographic systems.',
    primaryCtaLabel: 'Say hey!',
    secondaryCtaLabel: 'Explore portfolio',
    stats: [
      { id: 'stat-1', value: '8+ Years', label: 'Independent Practice' },
      { id: 'stat-2', value: '34 Projects', label: 'Shipped Since 2018' },
      { id: 'stat-3', value: '120+ Works', label: 'Editorial Ink Drawings' },
      { id: 'stat-4', value: 'London, UK', label: 'Working Worldwide' },
    ],
  },
  portfolioHeading: 'Portfolio',
  portfolioSubheading:
    'Selected interface systems, brand identities, and custom editorial illustration commissions.',
  projects: [
    {
      id: 'wayfinder-transit',
      title: 'Wayfinder City Transit',
      category: 'Product Design',
      year: '2026',
      client: 'Wayfinder Mobility',
      summary:
        'Simplified commuter route planning with quiet monochrome mapping and high-contrast departure boards.',
      illustration: 'wayfinder',
      imageUrl: '',
      featured: true,
      role: 'Lead Product Designer',
      deliverables: ['iOS & Android Interface', 'Station Kiosk System', 'Custom Icon Set'],
      outcomeMetric: '38% faster ticket lookup across 140 stations',
      challenge:
        'Daily commuters struggled with dense multi-colored maps and buried transfer alerts while rushing through underground platforms.',
      solution:
        'Stripped the interface down to high-contrast ink linework, single-tap live departures, and clear directional arrows legible at arm length.',
    },
    {
      id: 'koto-editorial',
      title: 'Koto Editorial Reader',
      category: 'Illustration',
      year: '2025',
      client: 'Koto Press',
      summary:
        'Bespoke ink spot illustrations and reading typography for an independent quarterly essay publication.',
      illustration: 'koto',
      imageUrl: '',
      featured: true,
      role: 'Editorial Illustrator & Art Director',
      deliverables: ['24 Hand-Drawn Spot Illustrations', 'Print & Web Layout', 'Cover Series'],
      outcomeMetric: '18,000 print and digital subscriber copies',
      challenge:
        'Koto wanted an unmistakable human warmth across essays on urban architecture and slow craft without relying on stock photography.',
      solution:
        'Created a unified monochrome ink character system paired with generous paper margins and clean geometric grotesques.',
    },
    {
      id: 'loomis-audio',
      title: 'Loomis Studio Acoustics',
      category: 'Brand Identity',
      year: '2025',
      client: 'Loomis Audio Lab',
      summary:
        'Minimalist packaging, hardware dials, and web storefront for handcrafted desktop studio monitors.',
      illustration: 'loomis',
      imageUrl: '',
      role: 'Brand & Visual Designer',
      deliverables: ['Visual Identity', 'Packaging Blueprints', 'E-Commerce Direction'],
      outcomeMetric: 'Sold out initial batch of 1,200 units in 9 days',
      challenge:
        'Audio hardware brands often default to aggressive dark neon visuals that alienate minimalist home studios.',
      solution:
        'Built a calm tactile aesthetic inspired by vintage technical manuals, warm paper stock, and crisp ink line diagrams.',
    },
    {
      id: 'fieldnotes-writer',
      title: 'Fieldnotes Manuscript App',
      category: 'Product Design',
      year: '2024',
      client: 'Fieldnotes Collective',
      summary:
        'Distraction-free outline and drafting workspace tailored for novelists, researchers, and essayists.',
      illustration: 'fieldnotes',
      imageUrl: '',
      role: 'Principal UI Designer',
      deliverables: ['Desktop Web App', 'Typography Engine', 'Onboarding Illustrations'],
      outcomeMetric: '4.9/5 average writer satisfaction across 6,400 users',
      challenge:
        'Writers wanted structural outlining tools without losing the peaceful stillness of a blank sheet of paper.',
      solution:
        'Designed an adaptive margin outline that tucks away during active typing and surfaces crisp chapter cards on demand.',
    },
    {
      id: 'verve-roastery',
      title: 'Verve Neighborhood Roastery',
      category: 'Illustration',
      year: '2024',
      client: 'Verve Coffee Co.',
      summary:
        'Expressive character illustrations for seasonal coffee bags, ceramic mugs, and sidewalk A-frame boards.',
      illustration: 'verve',
      imageUrl: '',
      role: 'Illustrator',
      deliverables: ['Character Mascots', 'Bag Sleeve Packaging', 'Merchandise Prints'],
      outcomeMetric: '42% lift in whole-bean retail bag sales',
      challenge:
        'Needed playful neighborhood personality that prints cleanly in single-color screen ink on recycled kraft bags.',
      solution:
        'Developed bold silhouette hair shapes and cheerful hand-drawn characters that hold crisp edges at every print size.',
    },
    {
      id: 'mono-specimen',
      title: 'Paper & Ink Type Specimen',
      category: 'Brand Identity',
      year: '2023',
      client: 'North Foundry',
      summary:
        'Interactive web type specimen and printed broadsheet celebrating geometric grotesque lettering.',
      illustration: 'monotype',
      imageUrl: '',
      role: 'Type & Web Designer',
      deliverables: ['Interactive Specimen Site', 'Print Broadsheet', 'Glyph Showcase'],
      outcomeMetric: 'Featured in 12 international design annuals',
      challenge:
        'Foundries often present new typefaces inside sterile grids that hide how the letters feel in real editorial contexts.',
      solution:
        'Paired live editable headline sandboxes with playful ink vignettes showing the typeface across posters and book covers.',
    },
  ],
  blogHeading: 'Blog',
  blogSubheading:
    'Field notes on illustration, interface restraint, and independent studio work.',
  posts: [
    {
      id: 'why-line-art-wins',
      title: 'Why monochrome line art still stops people mid-scroll',
      topic: 'Illustration',
      date: 'November 14, 2026',
      readTime: '4 min read',
      excerpt:
        'In a feed crowded with glossy gradients, a single confident black ink stroke carries unmistakable human warmth.',
      keyTakeaway:
        'Imperfection and economy of line invite viewers to read personality into simple geometric shapes.',
      paragraphs: [
        'Most digital products today look remarkably similar. Soft blurs, glowing cards, and over-polished renders blend together before a visitor reads the first headline. Simple black ink on clean white paper breaks that spell immediately.',
        'When drawing characters for interfaces, restraint is everything. Leaving out shading and color forces every curve, eyebrow tilt, and hand gesture to earn its space. A single curved line can suggest friendliness far better than an elaborate 3D avatar.',
        'In my studio work, I start every web project with a thick marker and loose index cards. Once the silhouette feels alive in pure black and white, the surrounding typography and spacing naturally fall into place.',
      ],
    },
    {
      id: 'breathing-room-in-interfaces',
      title: 'Designing generous margins without making pages feel empty',
      topic: 'Product Craft',
      date: 'September 28, 2026',
      readTime: '5 min read',
      excerpt:
        'Whitespace only works when paired with clear focal anchors, tight typographic hierarchy, and purposeful alignment.',
      keyTakeaway:
        'Empty space becomes intentional framing the moment one crisp visual element anchors the eye.',
      paragraphs: [
        'Clients often worry that open white space wastes valuable screen real estate. In practice, crowding four competing panels into one frame means visitors read none of them carefully.',
        'The trick is contrast in scale. Pair a large, grounded illustration or bold 56px headline with quiet 15px prose and a single uncluttered button. That contrast gives the eye an obvious path from entry to action.',
        'Whenever a layout feels bare, the fix is rarely adding another card or badge. More often, strengthening the headline weight or tightening the line measure brings the entire frame into focus.',
      ],
    },
    {
      id: 'tactile-buttons-on-the-web',
      title: 'Small details that make minimal buttons feel tactile',
      topic: 'UI Systems',
      date: 'August 09, 2026',
      readTime: '3 min read',
      excerpt:
        'A crisp 1.5px outline pill button needs exact horizontal padding, steady ink transitions, and zero visual noise.',
      keyTakeaway:
        'Proportion and crisp contrast inversion turn the simplest outline pill into an inviting invitation.',
      paragraphs: [
        'Outline pill buttons are deceptively hard to get right. Too thin and they look fragile; too tall and they resemble form fields. Aiming for roughly twice as much horizontal padding as vertical padding creates a calm, balanced capsule.',
        'On hover, inverting cleanly from black ink on white to crisp white ink on solid charcoal gives immediate feedback in under 150 milliseconds without distracting bounces or shadows.',
      ],
    },
  ],
  testimonialsHeading: 'Client Words',
  testimonialsSubheading:
    'Feedback from founders, editors, and product leads I have collaborated with.',
  testimonials: [
    {
      id: 'test-1',
      quote:
        'Mila simplified our entire transit ticketing flow into crisp black-and-white steps. Riders immediately understood where to tap without reading instructions.',
      authorName: 'Daniel Park',
      authorRole: 'VP of Product',
      company: 'Wayfinder Mobility',
      outcome: '38% faster station checkout',
      avatarUrl: '',
    },
    {
      id: 'test-2',
      quote:
        'Her ink character drawings gave our quarterly journal an identity no stock photography could match. Subscribers still frame the issue covers.',
      authorName: 'Hannah Sato',
      authorRole: 'Managing Editor',
      company: 'Koto Press',
      outcome: '18,000 print & digital issues',
      avatarUrl: '',
    },
    {
      id: 'test-3',
      quote:
        'Working with Mila felt calm and decisive from week one. Our desktop studio monitor storefront sold out its first production run in nine days.',
      authorName: 'Jonas Lindholm',
      authorRole: 'Co-Founder',
      company: 'Loomis Audio Lab',
      outcome: '1,200 units sold in 9 days',
      avatarUrl: '',
    },
  ],
  about: {
    heading: 'About',
    bio: 'I am Mila Vance, a designer and illustrator working at the quiet intersection of software usability and editorial drawing. Every project starts with paper, thick black ink, and honest conversations about what truly helps the person on the other side of the screen.',
    capabilities: [
      {
        id: 'cap-1',
        index: '01',
        title: 'Product & Web Design',
        description:
          'End-to-end interface architecture, clean design systems, and responsive marketing sites built around clarity.',
      },
      {
        id: 'cap-2',
        index: '02',
        title: 'Editorial Ink Illustration',
        description:
          'Expressive monochrome characters, spot vignettes, and custom icon families tailored for digital products and print.',
      },
      {
        id: 'cap-3',
        index: '03',
        title: 'Brand & Visual Direction',
        description:
          'Distinctive visual identities, packaging blueprints, and cohesive typographic rules for independent studios.',
      },
    ],
    experience: [
      {
        id: 'exp-1',
        period: '2023 - Present',
        role: 'Independent Designer & Illustrator',
        studio: 'Mila Vance Studio',
        location: 'London & Remote',
      },
      {
        id: 'exp-2',
        period: '2020 - 2023',
        role: 'Senior Product Designer',
        studio: 'Northstar Labs',
        location: 'Berlin',
      },
      {
        id: 'exp-3',
        period: '2018 - 2020',
        role: 'Visual & Brand Designer',
        studio: 'Paperplane Collective',
        location: 'Amsterdam',
      },
    ],
  },
  contact: {
    heading: 'Say hello!',
    description:
      "I'd love to hear from you and always welcome any feedback. Please don't hesitate to get in touch!",
    ctaLabel: 'Say hey!',
    availabilityNote: 'Available for select projects',
  },
};
