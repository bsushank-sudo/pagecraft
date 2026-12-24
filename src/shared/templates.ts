import {
  LayoutType,
  PlaybackMode,
  Project,
  Section,
  ThemeId,
  createId,
} from './schema';

export interface TemplateMeta {
  id: string;
  name: string;
  tagline: string;
  themeId: ThemeId;
  playbackMode: PlaybackMode;
  create: () => Project;
}

export function createDefaultSection(layoutType: LayoutType, name?: string): Section {
  const id = createId('sec');
  const defaultName =
    name ??
    ({
      'hero-split': 'Hero Split',
      'hero-centered': 'Centered Hero',
      'letter-card': 'Letter',
      timeline: 'Timeline',
      'grid-cards': 'Card Grid',
      gallery: 'Gallery',
      'quote-spotlight': 'Quote',
      blank: 'Blank Canvas',
    }[layoutType] || 'Section');

  const base = { id, name: defaultName, stageHeight: 'standard' as const, elements: [] };

  switch (layoutType) {
    case 'hero-split':
      return {
        ...base,
        layout: {
          type: 'hero-split',
          slots: {
            eyebrow: 'Hello there',
            heading: 'Your headline goes here',
            body: 'Write a short, punchy introduction. You can use **bold**, *italic*, or [links](https://example.com).',
            ctaLabel: 'Say hello',
            ctaAction: { type: 'copy', value: 'hello@example.com' },
            portraitAlt: 'Portrait placeholder',
          },
        },
      };
    case 'hero-centered':
      return {
        ...base,
        layout: {
          type: 'hero-centered',
          slots: {
            eyebrow: 'Welcome',
            heading: 'Make something unforgettable',
            body: 'Share a story, launch a project, or send a note that feels unmistakably yours.',
            ctaLabel: 'Explore',
            ctaAction: { type: 'link', value: 'https://example.com' },
          },
        },
      };
    case 'letter-card':
      return {
        ...base,
        layout: {
          type: 'letter-card',
          slots: {
            date: 'December 24, 2026',
            salutation: 'Dear friend,',
            body: 'Write from the heart here.\n\nPress Enter twice for a new paragraph, or drop a sticky note and photo beside the letter.',
            signature: 'With warmth, You',
            sealEmoji: '💌',
          },
        },
      };
    case 'timeline':
      return {
        ...base,
        layout: {
          type: 'timeline',
          slots: {
            eyebrow: 'Journey',
            heading: 'Highlights along the way',
            items: [
              {
                id: createId('tl'),
                period: '2024 – Now',
                title: 'Role or Milestone',
                subtitle: 'Organization / Place',
                summary: 'A crisp one-line summary of what you built or learned.',
                detail: 'Add deeper context here — **click to expand** lets visitors read the full story without crowding the slide.',
              },
              {
                id: createId('tl'),
                period: '2022 – 2024',
                title: 'Previous Chapter',
                subtitle: 'Team / Studio',
                summary: 'Shipped meaningful work with great people.',
                detail: '- Led design and implementation\n- Learned what matters most to real users',
              },
            ],
          },
        },
      };
    case 'grid-cards':
      return {
        ...base,
        layout: {
          type: 'grid-cards',
          slots: {
            eyebrow: 'Featured',
            heading: 'Selected works',
            items: [
              {
                id: createId('card'),
                title: 'Project One',
                subtitle: 'Design & Build',
                description: 'A quick snapshot of what makes this piece special.',
                tags: ['Web', 'Motion'],
                detail: 'Tell the full behind-the-scenes story in this expandable popup.',
              },
              {
                id: createId('card'),
                title: 'Project Two',
                subtitle: 'Experiment',
                description: 'Interactive prototype made just for the joy of exploring.',
                tags: ['Playful', 'Code'],
                detail: 'Share process notes, results, or a link to check it out.',
              },
            ],
          },
        },
      };
    case 'gallery':
      return {
        ...base,
        layout: {
          type: 'gallery',
          slots: {
            eyebrow: 'Moments',
            heading: 'Snapshots worth keeping',
            items: [
              { id: createId('gal'), caption: 'First coffee stop', alt: 'Memory 1' },
              { id: createId('gal'), caption: 'Golden hour walk', alt: 'Memory 2' },
              { id: createId('gal'), caption: 'Best laugh of the year', alt: 'Memory 3' },
            ],
          },
        },
      };
    case 'quote-spotlight':
      return {
        ...base,
        layout: {
          type: 'quote-spotlight',
          slots: {
            quote: 'The best webpages feel like a handwritten note with a heartbeat.',
            attribution: 'Someone worth remembering',
            subtext: 'Add a short reflection underneath if you like.',
          },
        },
      };
    case 'blank':
    default:
      return {
        ...base,
        layout: {
          type: 'blank',
          slots: { hint: 'Drop text, photos, notes, shapes, or stickers anywhere on this stage.' },
        },
      };
  }
}

function createDigitalResume(): Project {
  const heroId = createId('sec');
  const expId = createId('sec');
  const projectsId = createId('sec');
  const contactId = createId('sec');

  return {
    version: '1.0',
    meta: {
      title: 'Aarav Mehta — Digital Resume',
      description: 'Interactive digital resume crafted with PageCraft.',
      faviconEmoji: '📄',
      themeId: 'warm-editorial',
      playbackMode: 'scroll',
      deckTransition: 'slide',
      ambientEffect: 'grain',
      enableParallax: true,
      showProgressBar: true,
    },
    introReveal: {
      enabled: false,
      style: 'curtain',
      headline: 'Aarav Mehta',
      subtext: 'Product Designer & Creative Engineer',
      buttonLabel: 'Open Resume',
    },
    sections: [
      {
        id: heroId,
        name: 'Intro',
        stageHeight: 'standard',
        layout: {
          type: 'hero-split',
          slots: {
            eyebrow: 'Product Designer & Frontend Engineer',
            heading: 'Aarav Mehta',
            body: 'I craft tactile, fast web experiences that bridge thoughtful design and clean code.\n\nCurrently exploring **creative tools** and **human-centered interfaces**.',
            ctaLabel: 'Copy Email',
            ctaAction: { type: 'copy', value: 'aarav@example.com' },
            secondaryCtaLabel: 'See Projects',
            secondaryCtaAction: { type: 'goto-section', value: projectsId },
            portraitAlt: 'Portrait of Aarav Mehta',
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'note',
            text: 'Open for 2027 roles! ✨',
            tapeStyle: 'top',
            fill: '#fef3c7',
            inkColor: '#78350f',
            fontSize: 22,
            x: 785,
            y: 495,
            width: 220,
            height: 92,
            rotation: -5,
            zIndex: 4,
            opacity: 1,
            parallaxSpeed: 0.25,
            animation: { entrance: 'spring', durationMs: 700, delayMs: 260, hoverEffect: 'tilt' },
          },
          {
            id: createId('el'),
            kind: 'sticker',
            stickerId: 'sparkle',
            color: '#c2410c',
            x: 1090,
            y: 72,
            width: 52,
            height: 52,
            rotation: 12,
            zIndex: 5,
            opacity: 0.9,
            parallaxSpeed: -0.2,
            animation: { entrance: 'zoom', durationMs: 600, delayMs: 400, hoverEffect: 'wiggle' },
          },
        ],
      },
      {
        id: expId,
        name: 'Experience',
        stageHeight: 'standard',
        layout: {
          type: 'timeline',
          slots: {
            eyebrow: 'Experience',
            heading: 'Where I have built things',
            items: [
              {
                id: createId('tl'),
                period: '2024 – Now',
                title: 'Senior Product Engineer',
                subtitle: 'Northstar Studio',
                summary: 'Leading interactive web tools and design systems for 120K monthly creators.',
                detail: '- Designed and shipped a modular canvas editor used daily by designers\n- Cut initial load weight by **48%** through zero-runtime export templates\n- Mentored 4 frontend engineers on motion and accessibility',
              },
              {
                id: createId('tl'),
                period: '2022 – 2024',
                title: 'UI Engineer',
                subtitle: 'KiteLabs',
                summary: 'Built collaborative dashboards, onboarding flows, and reusable component kits.',
                detail: '- Launched v2 component library across 3 web products\n- Partnered closely with brand designers to elevate micro-interactions',
              },
            ],
          },
        },
        elements: [],
      },
      {
        id: projectsId,
        name: 'Projects',
        stageHeight: 'standard',
        layout: {
          type: 'grid-cards',
          slots: {
            eyebrow: 'Selected Work',
            heading: 'Things I am proud of',
            items: [
              {
                id: createId('card'),
                title: 'SketchFlow',
                subtitle: 'Interactive Whiteboard',
                description: 'Browser-first brainstorming canvas with silky snap guides and instant export.',
                tags: ['React', 'Canvas', 'SVG'],
                linkLabel: 'View Live',
                linkUrl: 'https://example.com',
                detail: 'Built from scratch to explore low-latency pointer interaction and clean keyboard navigation.\n\n- Supports custom vector stickers\n- Exports crisp standalone files',
              },
              {
                id: createId('card'),
                title: 'NoteGarden',
                subtitle: 'Personal Knowledge Site',
                description: 'Turns a folder of Markdown essays into a warm, searchable digital garden.',
                tags: ['TypeScript', 'Static'],
                detail: 'Focused on effortless reading rhythm, gentle scroll reveals, and offline-first speed.',
              },
              {
                id: createId('card'),
                title: 'PulseType',
                subtitle: 'Typography Playground',
                description: 'Experiment with editorial font pairings, scale ratios, and contrast checks live.',
                tags: ['Design', 'A11y'],
                detail: 'Used by 14K designers in its launch month to pick expressive readable pairings.',
              },
            ],
          },
        },
        elements: [],
      },
      {
        id: contactId,
        name: 'Contact',
        stageHeight: 'standard',
        layout: {
          type: 'quote-spotlight',
          slots: {
            quote: 'Let’s build something people actually smile when they open.',
            attribution: 'aarav@example.com',
            subtext: 'Click the button below to copy my email or jump back to the top.',
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'button',
            label: 'Copy aarav@example.com',
            action: { type: 'copy', value: 'aarav@example.com' },
            style: 'solid',
            x: 470,
            y: 515,
            width: 260,
            height: 54,
            rotation: 0,
            zIndex: 4,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'rise', durationMs: 600, delayMs: 220, hoverEffect: 'lift' },
          },
        ],
      },
    ],
  };
}

function createLoveLetter(): Project {
  return {
    version: '1.0',
    meta: {
      title: 'A Little Note For You',
      description: 'A small interactive letter made just for you.',
      faviconEmoji: '💌',
      themeId: 'soft-romantic',
      playbackMode: 'deck',
      deckTransition: 'fade',
      ambientEffect: 'petals',
      enableParallax: false,
      showProgressBar: true,
    },
    introReveal: {
      enabled: true,
      style: 'envelope',
      headline: 'For You',
      subtext: 'I made a small page because a regular text didn’t feel like enough.',
      buttonLabel: 'Open Letter 💌',
    },
    sections: [
      {
        id: createId('sec'),
        name: 'The Letter',
        stageHeight: 'standard',
        layout: {
          type: 'letter-card',
          slots: {
            date: 'December 24, 2026',
            salutation: 'Hey favorite person,',
            body: 'I’ve been wanting to tell you how much brighter every week feels since you showed up in it.\n\nWhether it’s our **late-night talks**, terrible jokes, or sharing headphones in silence — you somehow turn ordinary days into stories I want to keep.',
            signature: 'Always rooting for you ♥',
            sealEmoji: '♥',
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'sticker',
            stickerId: 'heart',
            color: '#db2777',
            x: 92,
            y: 86,
            width: 48,
            height: 48,
            rotation: -14,
            zIndex: 4,
            opacity: 0.85,
            parallaxSpeed: 0,
            animation: { entrance: 'spring', durationMs: 700, delayMs: 250, hoverEffect: 'wiggle' },
          },
          {
            id: createId('el'),
            kind: 'note',
            text: 'P.S. Press the right arrow →',
            tapeStyle: 'top',
            fill: '#fce7f3',
            inkColor: '#831843',
            fontSize: 22,
            x: 915,
            y: 525,
            width: 210,
            height: 76,
            rotation: 4,
            zIndex: 5,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'fade', durationMs: 700, delayMs: 500, hoverEffect: 'tilt' },
          },
        ],
      },
      {
        id: createId('sec'),
        name: 'Our Moments',
        stageHeight: 'standard',
        layout: {
          type: 'gallery',
          slots: {
            eyebrow: 'Little Snapshots',
            heading: 'Moments I replay in my head',
            items: [
              { id: createId('gal'), caption: 'That rainy coffee run', alt: 'Memory one' },
              { id: createId('gal'), caption: 'Sunset laughing fit', alt: 'Memory two' },
              { id: createId('gal'), caption: 'Song on repeat', alt: 'Memory three' },
            ],
          },
        },
        elements: [],
      },
      {
        id: createId('sec'),
        name: 'One More Thing',
        stageHeight: 'standard',
        layout: {
          type: 'quote-spotlight',
          slots: {
            quote: 'If I got to choose again in every universe, I’d still walk over and say hi.',
            attribution: 'With all my heart',
            subtext: 'Coffee this weekend? My treat.',
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'button',
            label: 'Click for a tiny promise',
            action: {
              type: 'modal',
              value: '',
              modalTitle: 'A Promise',
              modalBody: 'I promise to keep listening, cheering for your wild ideas, and bringing you snacks when the day gets heavy.\n\n**You mean the world to me.**',
            },
            style: 'solid',
            x: 470,
            y: 510,
            width: 260,
            height: 54,
            rotation: 0,
            zIndex: 4,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'spring', durationMs: 650, delayMs: 250, hoverEffect: 'glow' },
          },
        ],
      },
    ],
  };
}

function createMiniPortfolio(): Project {
  const workId = createId('sec');
  return {
    version: '1.0',
    meta: {
      title: 'Studio Nova — Mini Portfolio',
      description: 'Selected case studies and creative experiments.',
      faviconEmoji: '🚀',
      themeId: 'midnight-keynote',
      playbackMode: 'scroll',
      deckTransition: 'zoom',
      ambientEffect: 'sparkles',
      enableParallax: true,
      showProgressBar: true,
    },
    introReveal: {
      enabled: false,
      style: 'curtain',
      headline: 'Studio Nova',
      subtext: 'Design • Code • Motion',
      buttonLabel: 'Enter',
    },
    sections: [
      {
        id: createId('sec'),
        name: 'Cover',
        stageHeight: 'standard',
        layout: {
          type: 'hero-centered',
          slots: {
            eyebrow: 'Independent Creative Technologist',
            heading: 'Interfaces with real momentum.',
            body: 'Helping ambitious teams turn rough prototypes into **expressive, launch-ready products**.',
            ctaLabel: 'Browse Case Studies',
            ctaAction: { type: 'goto-section', value: workId },
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'sticker',
            stickerId: 'sparkle',
            color: '#38bdf8',
            x: 190,
            y: 120,
            width: 46,
            height: 46,
            rotation: -12,
            zIndex: 4,
            opacity: 0.85,
            parallaxSpeed: 0.3,
            animation: { entrance: 'zoom', durationMs: 600, delayMs: 250, hoverEffect: 'wiggle' },
          },
        ],
      },
      {
        id: workId,
        name: 'Case Studies',
        stageHeight: 'standard',
        layout: {
          type: 'grid-cards',
          slots: {
            eyebrow: 'Case Studies',
            heading: 'Three builds from this year',
            items: [
              {
                id: createId('card'),
                title: 'Orbit Audio',
                subtitle: 'Web App • 2026',
                description: 'Browser-based spatial audio mixer built for podcasters and filmmakers.',
                tags: ['WebAudio', 'UI'],
                detail: 'Reduced mastering time from 40 minutes to under 6 minutes with one-click presets.',
              },
              {
                id: createId('card'),
                title: 'Beacon Docs',
                subtitle: 'Design System • 2026',
                description: 'Fast documentation engine with live interactive component sandboxes.',
                tags: ['Docs', 'A11y'],
                detail: 'Adopted by 18 product squads and achieved 100/100 Lighthouse performance.',
              },
              {
                id: createId('card'),
                title: 'Daybreak Journal',
                subtitle: 'Mobile Web • 2025',
                description: 'Calm morning reflection tool with subtle ambient motion and offline export.',
                tags: ['Motion', 'PWA'],
                detail: 'Crafted around zero-noise typography and warm dawn/dusk palettes.',
              },
            ],
          },
        },
        elements: [],
      },
      {
        id: createId('sec'),
        name: 'About',
        stageHeight: 'standard',
        layout: {
          type: 'hero-split',
          slots: {
            eyebrow: 'About',
            heading: 'Craft, curiosity, and fast iteration.',
            body: 'I love turning fuzzy napkin sketches into living demos in the browser.\n\n- Available for select collaborations\n- Based in Bengaluru, working worldwide',
            ctaLabel: 'Copy Contact Email',
            ctaAction: { type: 'copy', value: 'studio@example.com' },
            portraitAlt: 'Studio workspace',
          },
        },
        elements: [],
      },
    ],
  };
}

function createEventInvite(): Project {
  return {
    version: '1.0',
    meta: {
      title: 'Rooftop Sunset Hangout — You’re Invited!',
      description: 'Join us for music, snacks, and good company.',
      faviconEmoji: '🎉',
      themeId: 'neo-brutalist',
      playbackMode: 'deck',
      deckTransition: 'slide',
      ambientEffect: 'none',
      enableParallax: false,
      showProgressBar: true,
    },
    introReveal: {
      enabled: false,
      style: 'curtain',
      headline: 'You’re Invited',
      subtext: 'Saturday • 6 PM',
      buttonLabel: 'Open Invite',
    },
    sections: [
      {
        id: createId('sec'),
        name: 'Poster',
        stageHeight: 'standard',
        layout: {
          type: 'hero-centered',
          slots: {
            eyebrow: 'Saturday • January 16 • 6:00 PM',
            heading: 'Rooftop Sunset Hangout!',
            body: 'Good music, warm fairy lights, pizza, and **your favorite people** all in one place.',
            ctaLabel: 'RSVP by Email',
            ctaAction: { type: 'copy', value: 'rsvp@example.com' },
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'sticker',
            stickerId: 'crown',
            color: '#7c3aed',
            x: 130,
            y: 95,
            width: 64,
            height: 64,
            rotation: -16,
            zIndex: 4,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'spring', durationMs: 650, delayMs: 200, hoverEffect: 'wiggle' },
          },
          {
            id: createId('el'),
            kind: 'note',
            text: 'Bring a friend + a playlist pick!',
            tapeStyle: 'corners',
            fill: '#a7f3d0',
            inkColor: '#111111',
            fontSize: 22,
            x: 905,
            y: 470,
            width: 220,
            height: 88,
            rotation: 6,
            zIndex: 5,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'rise', durationMs: 650, delayMs: 320, hoverEffect: 'tilt' },
          },
        ],
      },
      {
        id: createId('sec'),
        name: 'Schedule',
        stageHeight: 'standard',
        layout: {
          type: 'grid-cards',
          slots: {
            eyebrow: 'The Plan',
            heading: 'What’s happening',
            items: [
              {
                id: createId('card'),
                title: '6:00 PM',
                subtitle: 'Doors Open',
                description: 'Catch the sunset, grab a drink, and say hi.',
                tags: ['Chill'],
              },
              {
                id: createId('card'),
                title: '7:30 PM',
                subtitle: 'Pizza & Games',
                description: 'Fresh slices plus a chaotic round of trivia.',
                tags: ['Food', 'Fun'],
              },
              {
                id: createId('card'),
                title: '9:00 PM',
                subtitle: 'Rooftop Playlist',
                description: 'Open aux hour — bring your throwback anthem.',
                tags: ['Music'],
              },
            ],
          },
        },
        elements: [],
      },
      {
        id: createId('sec'),
        name: 'Location',
        stageHeight: 'standard',
        layout: {
          type: 'quote-spotlight',
          slots: {
            quote: '14 Terrace Lane, Top Floor — Buzz #04 and head straight up.',
            attribution: 'See you there',
            subtext: 'Dress cozy — it gets breezy after sunset.',
          },
        },
        elements: [
          {
            id: createId('el'),
            kind: 'button',
            label: 'Copy Address',
            action: { type: 'copy', value: '14 Terrace Lane, Top Floor, Buzz #04' },
            style: 'solid',
            x: 490,
            y: 505,
            width: 220,
            height: 54,
            rotation: 0,
            zIndex: 4,
            opacity: 1,
            parallaxSpeed: 0,
            animation: { entrance: 'spring', durationMs: 600, delayMs: 200, hoverEffect: 'lift' },
          },
        ],
      },
    ],
  };
}

function createBlankCanvas(): Project {
  return {
    version: '1.0',
    meta: {
      title: 'Untitled Page',
      description: 'Created with PageCraft.',
      faviconEmoji: '✨',
      themeId: 'swiss-minimal',
      playbackMode: 'scroll',
      deckTransition: 'slide',
      ambientEffect: 'none',
      enableParallax: false,
      showProgressBar: true,
    },
    introReveal: {
      enabled: false,
      style: 'curtain',
      headline: 'Welcome',
      subtext: '',
      buttonLabel: 'Open',
    },
    sections: [createDefaultSection('blank', 'Slide 1')],
  };
}

export const STARTER_TEMPLATES: TemplateMeta[] = [
  {
    id: 'digital-resume',
    name: 'Digital Resume',
    tagline: 'Editorial scroll resume with expandable timeline, project cards & copy email.',
    themeId: 'warm-editorial',
    playbackMode: 'scroll',
    create: createDigitalResume,
  },
  {
    id: 'love-letter',
    name: 'Love Letter',
    tagline: 'Romantic slide deck with envelope reveal, floating petals & polaroid gallery.',
    themeId: 'soft-romantic',
    playbackMode: 'deck',
    create: createLoveLetter,
  },
  {
    id: 'mini-portfolio',
    name: 'Mini Portfolio',
    tagline: 'Dark keynote showcase for case studies, sparkles & subtle parallax.',
    themeId: 'midnight-keynote',
    playbackMode: 'scroll',
    create: createMiniPortfolio,
  },
  {
    id: 'event-invite',
    name: 'Event Invite / Tribute',
    tagline: 'Bold playful deck with stickers, schedule cards & RSVP copy button.',
    themeId: 'neo-brutalist',
    playbackMode: 'deck',
    create: createEventInvite,
  },
  {
    id: 'blank-canvas',
    name: 'Blank Canvas',
    tagline: 'Start fresh with a crisp minimal hybrid stage ready for anything.',
    themeId: 'swiss-minimal',
    playbackMode: 'scroll',
    create: createBlankCanvas,
  },
];

export function createTemplateProject(templateId: string): Project {
  const tpl = STARTER_TEMPLATES.find((t) => t.id === templateId) ?? STARTER_TEMPLATES[0];
  return tpl.create();
}
