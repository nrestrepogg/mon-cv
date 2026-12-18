import './style.css';
import './print.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import profilePhotoUrl from './assets/profile.jpg';

const SECTION_CARD_CLASS =
  'scroll-mt-24 rounded-2xl border border-prune-pale bg-white p-6 shadow-sm sm:p-9 print:rounded-none print:border-0 print:p-0 print:shadow-none';

const ASSET_MAP = {
  './assets/profile.jpg': profilePhotoUrl,
};

const SVG_NS = 'http://www.w3.org/2000/svg';

const WIDTH_CLASS_THRESHOLDS = [
  [95, 'w-full'],
  [88, 'w-11/12'],
  [82, 'w-5/6'],
  [78, 'w-4/5'],
  [72, 'w-3/4'],
  [64, 'w-2/3'],
  [56, 'w-3/5'],
  [46, 'w-1/2'],
  [38, 'w-2/5'],
  [30, 'w-1/3'],
  [22, 'w-1/4'],
  [0, 'w-1/5'],
];

const ICON_PATHS = {
  mail: ['M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z', 'm22 8-10 6L2 8'],
  linkedin: [
    'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z',
    'M2 9h4v12H2z',
    'M4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  ],
  code: ['m16 18 6-6-6-6', 'm8 6-6 6 6 6'],
  location: [
    'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z',
    'M12 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  ],
  printer: [
    'M6 9V2h12v7',
    'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2',
    'M6 14h12v8H6z',
  ],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  external: ['M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6', 'M15 3h6v6', 'M10 14 21 3'],
  copy: ['M9 9h11v11H9z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  check: ['M20 6 9 17l-5-5'],
};

/**
 * Resolve a discrete Tailwind width class from a numeric percentage (0-100).
 */
function getWidthClass(percent) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  const match = WIDTH_CLASS_THRESHOLDS.find(([threshold]) => value >= threshold);
  return match ? match[1] : 'w-1/5';
}

/**
 * Create a DOM element with optional classes, attributes, and children.
 */
function el(tag, className = '', attrs = {}, children = []) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'text') {
      node.textContent = String(val);
    } else if (val === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, String(val));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/**
 * Build a decorative inline SVG icon with aria-hidden="true".
 */
function createIcon(name, className = 'h-4 w-4 shrink-0') {
  const paths = ICON_PATHS[name];
  if (!paths) return null;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.85');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);

  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

/**
 * Parse CV JSON payload from <script type="application/json" id="cv-data">.
 */
function readCvData() {
  const language = new URLSearchParams(window.location.search).get('lang');
  const scriptEl = document.getElementById(language === 'en' ? 'cv-data-en' : 'cv-data');
  if (!scriptEl) {
    throw new Error('Bloc de données CV introuvable pour la langue sélectionnée.');
  }
  const data = JSON.parse(scriptEl.textContent);
  document.documentElement.lang = data.meta.languageCode || 'fr';
  return data;
}

/**
 * Build the fixed top navigation bar with section anchors, mobile drawer, and print action.
 */
function buildNavbar(data) {
  const navSections = [
    data.profile,
    data.experiences,
    data.education,
    data.skills,
    data.languages,
    data.projects,
    data.contact,
  ].filter(Boolean);

  const navLinks = [];

  const desktopList = el(
    'ul',
    'hidden lg:flex items-center gap-1',
    { role: 'list' },
    navSections.map((sec) => {
      const link = el(
        'a',
        'rounded-md px-2.5 py-1.5 text-sm font-medium text-anthracite transition-colors hover:bg-prune-pale hover:text-prune focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune',
        { href: `#${sec.id}`, 'data-nav-target': sec.id, text: sec.navLabel },
      );
      navLinks.push(link);
      return el('li', '', {}, link);
    }),
  );

  const mobileList = el(
    'ul',
    'grid grid-cols-2 gap-1.5 px-4 py-3 sm:grid-cols-4',
    { role: 'list' },
    navSections.map((sec) => {
      const link = el(
        'a',
        'block rounded-md px-3 py-2 text-sm font-medium text-anthracite transition-colors hover:bg-prune-pale hover:text-prune focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune',
        { href: `#${sec.id}`, 'data-nav-target': sec.id, text: sec.navLabel },
      );
      navLinks.push(link);
      return el('li', '', {}, link);
    }),
  );

  const mobileDrawer = el(
    'div',
    'hidden border-t border-prune-pale bg-white lg:hidden',
    { id: 'mobile-nav' },
    mobileList,
  );

  const menuIcon = createIcon('menu', 'h-5 w-5');
  const closeIcon = createIcon('close', 'hidden h-5 w-5');

  const menuToggleBtn = el(
    'button',
    'inline-flex items-center justify-center rounded-md border border-prune-pale bg-white p-2 text-prune transition-colors hover:bg-prune-pale focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune lg:hidden',
    {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': 'mobile-nav',
      'aria-label': data.meta.menuOpenLabel,
    },
    [menuIcon, closeIcon],
  );

  const printBtn = el(
    'button',
    'inline-flex items-center gap-2 rounded-md bg-prune px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-prune-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune sm:px-3.5 sm:text-sm cursor-pointer',
    {
      type: 'button',
      'aria-label': data.meta.printButtonAriaLabel,
    },
    [createIcon('printer', 'h-4 w-4 shrink-0'), el('span', 'hidden sm:inline', { text: data.meta.printButtonLabel })],
  );

  printBtn.addEventListener('click', () => window.print());

  const targetLanguage = data.meta.languageCode === 'en' ? 'fr' : 'en';
  const languageBtn = el(
    'a',
    'inline-flex items-center justify-center rounded-md border border-prune-pale bg-white px-2.5 py-2 text-xs font-semibold text-prune transition-colors hover:bg-prune-pale focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune',
    {
      href: `?lang=${targetLanguage}${window.location.hash}`,
      'aria-label': data.meta.languageToggleAriaLabel,
      text: data.meta.languageToggleLabel,
    },
  );

  const setMenuState = (open) => {
    mobileDrawer.classList.toggle('hidden', !open);
    menuToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggleBtn.setAttribute('aria-label', open ? data.meta.menuCloseLabel : data.meta.menuOpenLabel);
    menuIcon.classList.toggle('hidden', open);
    closeIcon.classList.toggle('hidden', !open);
  };

  menuToggleBtn.addEventListener('click', () => {
    const isOpen = menuToggleBtn.getAttribute('aria-expanded') === 'true';
    setMenuState(!isOpen);
  });

  mobileDrawer.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setMenuState(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggleBtn.getAttribute('aria-expanded') === 'true') {
      setMenuState(false);
      menuToggleBtn.focus();
    }
  });

  const brandLink = el(
    'a',
    'inline-flex min-w-0 items-center gap-2.5 rounded-md py-1 text-sm font-semibold text-prune hover:text-prune-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune',
    { href: `#${data.header.id}` },
    [
      el(
        'span',
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-prune font-display text-xs font-bold tracking-wider text-white',
        { 'aria-hidden': 'true', text: data.header.initials },
      ),
      el('span', 'font-display min-w-0 truncate max-w-36 sm:max-w-none', { text: data.header.name }),
    ],
  );

  const navBar = el(
    'nav',
    'fixed inset-x-0 top-0 z-50 border-b border-prune-pale bg-white/95 backdrop-blur-sm print:hidden',
    { 'aria-label': data.meta.navAriaLabel },
    [
      el('div', 'mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6', {}, [
        brandLink,
        desktopList,
        el('div', 'flex shrink-0 items-center gap-1.5 sm:gap-2', {}, [printBtn, languageBtn, menuToggleBtn]),
      ]),
      mobileDrawer,
    ],
  );

  return { navBar, navLinks };
}

/**
 * Create a uniform section header with title and subtle horizontal rule.
 */
function createSectionHeading(id, title) {
  return el('div', 'mb-6 flex items-center gap-3.5 print:mb-3', {}, [
    el(
      'h2',
      'font-display text-xl font-semibold tracking-tight text-prune sm:text-2xl print:text-base',
      { id: `${id}-heading`, text: title },
    ),
    el('span', 'h-px flex-1 bg-mauve/45', { 'aria-hidden': 'true' }),
  ]);
}

/**
 * Build the hero header section containing name, target title, tagline, and primary links.
 */
function buildHeader(header) {
  const linkItems = (header.links || []).map((item) => {
    const iconEl = createIcon(item.icon, 'h-4 w-4 shrink-0 text-mauve print:text-anthracite');
    const baseCls =
      'inline-flex max-w-full items-center gap-2 rounded-lg border border-prune-pale bg-warm-white px-3.5 py-2 text-sm text-anthracite transition-colors print:border-prune-pale print:bg-white print:px-2 print:py-1 print:text-xs';

    if (item.href) {
      const attrs = {
        href: item.href,
        'aria-label': item.ariaLabel || `${item.label} : ${item.value}`,
        ...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      };
      return el(
        'li',
        '',
        {},
        el(
          'a',
          `${baseCls} hover:border-mauve hover:bg-prune-pale hover:text-prune focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune`,
          attrs,
          [
            iconEl,
            el('span', 'min-w-0 font-medium break-all', { text: item.value }),
            item.external ? createIcon('external', 'h-3.5 w-3.5 shrink-0 text-mauve print:hidden') : null,
          ],
        ),
      );
    }

    return el(
      'li',
      '',
      {},
      el('span', baseCls, { 'aria-label': item.ariaLabel || item.value }, [
        iconEl,
        el('span', 'font-medium', { text: item.value }),
      ]),
    );
  });

  const resolvedPhoto = header.photo ? ASSET_MAP[header.photo] || header.photo : '';
  const avatarEl = resolvedPhoto
    ? el('img', 'h-20 w-20 shrink-0 rounded-xl border border-prune-pale object-cover object-[50%_22%] ring-2 ring-mauve ring-offset-2 ring-offset-white shadow-xs sm:h-24 sm:w-24 print:h-20 print:w-20 print:rounded-lg print:border-prune-pale print:ring-1 print:ring-offset-1 print:shadow-none', {
        src: resolvedPhoto,
        alt: header.photoAlt || header.name,
        width: '96',
        height: '96',
        'data-hero-animate': 'photo',
      })
    : el(
        'div',
        'hidden h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-prune font-display text-xl font-bold tracking-wider text-white sm:flex print:flex print:h-12 print:w-12 print:text-base',
        { role: 'img', 'aria-label': header.monogramAlt, 'data-hero-animate': 'photo', text: header.initials },
      );

  return el(
    'header',
    'scroll-mt-24 rounded-2xl border border-prune-pale bg-white p-6 shadow-sm sm:p-9 print:rounded-none print:border-0 print:border-b print:border-prune-pale print:p-0 print:pb-4 print:shadow-none',
    { id: header.id },
    [
      el('div', 'flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between', {}, [
        el('div', 'flex items-center gap-4 sm:items-start sm:gap-6', {}, [
          avatarEl,
          el('div', 'space-y-1.5', {}, [
            header.availability
              ? el(
                  'p',
                  'inline-flex items-center rounded-full border border-mauve/40 bg-prune-pale px-3 py-0.5 text-xs font-semibold text-prune print:border-prune-pale print:bg-prune-pale print:text-prune',
                  { 'data-hero-animate': 'title', text: header.availability },
                )
              : null,
            el(
              'h1',
              'font-display text-3xl font-semibold tracking-tight text-prune sm:text-4xl print:text-2xl',
              { 'data-hero-animate': 'name', text: header.name },
            ),
            el(
              'p',
              'text-base font-semibold text-anthracite sm:text-lg print:text-sm',
              { 'data-hero-animate': 'title', text: header.title },
            ),
          ]),
        ]),
      ]),
      el(
        'p',
        'mt-5 max-w-2xl text-sm leading-relaxed text-anthracite sm:text-base sm:leading-7 print:mt-2 print:text-xs',
        { 'data-hero-animate': 'tagline', text: header.tagline },
      ),
      el(
        'ul',
        'mt-5 flex flex-wrap gap-2.5 print:mt-3 print:gap-2',
        { role: 'list', 'data-hero-animate': 'actions' },
        linkItems,
      ),
    ],
  );
}

/**
 * Build the profile section.
 */
function buildProfileSection(profile) {
  return el(
    'section',
    SECTION_CARD_CLASS,
    { id: profile.id, 'aria-labelledby': `${profile.id}-heading` },
    [
      createSectionHeading(profile.id, profile.title),
      el(
        'div',
        'space-y-3.5 text-sm leading-relaxed text-anthracite sm:text-base sm:leading-7 print:space-y-1.5 print:text-xs',
        {},
        (profile.paragraphs || []).map((p) => el('p', '', { text: p })),
      ),
    ],
  );
}

/**
 * Build the experiences or education timeline section using a shared layout pattern.
 */
function buildTimelineSection(section, type) {
  const articles = (section.items || []).map((item) => {
    const title = type === 'experience' ? item.role : item.degree;
    const org = type === 'experience' ? item.company : item.school;
    const description = type === 'experience' ? item.summary : item.details;

    return el(
      'article',
      'relative pl-4 sm:pl-6 print:pl-3',
      { 'data-timeline-item': true },
      [
        el('span', 'absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-mauve print:bg-prune', {
          'aria-hidden': 'true',
          'data-timeline-marker': true,
        }),
        el('div', 'flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between', {}, [
          el('h3', 'text-base font-semibold text-anthracite print:text-sm', { text: title }),
          el('span', 'text-xs font-semibold text-anthracite-muted sm:shrink-0', { text: item.period }),
        ]),
        el(
          'p',
          'mt-0.5 text-sm font-semibold text-prune print:text-xs',
          { text: item.location ? `${org} · ${item.location}` : org },
        ),
        description
          ? el('p', 'mt-2 text-sm leading-relaxed text-anthracite sm:leading-7 print:mt-1 print:text-xs', { text: description })
          : null,
        item.highlights && item.highlights.length > 0
          ? el(
              'ul',
              'mt-2.5 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-anthracite marker:text-mauve print:mt-1 print:text-xs',
              {},
              item.highlights.map((bullet) => el('li', '', { text: bullet })),
            )
          : null,
      ],
    );
  });

  return el(
    'section',
    SECTION_CARD_CLASS,
    { id: section.id, 'aria-labelledby': `${section.id}-heading` },
    [
      createSectionHeading(section.id, section.title),
      el(
        'div',
        'relative space-y-7 print:space-y-3',
        { 'data-timeline': true },
        [
          el('div', 'absolute -left-px top-0 z-0 h-full w-0.5 bg-prune', {
            'aria-hidden': 'true',
            'data-timeline-line': true,
          }),
          ...articles,
        ],
      ),
    ],
  );
}

/**
 * Build the skills section, supporting optional level progress bars and/or grouped skill tags.
 */
function buildSkillsSection(skills) {
  const items = (skills.items || []).map((skill) => {
    const hasPercent = typeof skill.levelPercent === 'number' && skill.levelPercent > 0;
    const percent = hasPercent ? Math.max(0, Math.min(100, skill.levelPercent)) : null;
    const widthClass = hasPercent ? getWidthClass(percent) : '';
    const levelText =
      skill.levelLabel && hasPercent
        ? `${skill.levelLabel} (${percent} %)`
        : skill.levelLabel || (hasPercent ? `${percent} %` : '');

    return el(
      'li',
      'print-avoid-break rounded-xl border border-prune-pale bg-warm-white p-5 print:rounded-none print:border-prune-pale print:bg-white print:p-2.5',
      { 'data-skill-card': true },
      [
        el('div', 'flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between', {}, [
          el('div', 'flex flex-wrap items-center gap-2', {}, [
            el('span', 'text-sm font-semibold text-prune print:text-xs', { text: skill.name }),
            skill.category
              ? el(
                  'span',
                  'rounded-md bg-prune-pale px-2 py-0.5 text-xs font-medium text-prune',
                  { text: skill.category },
                )
              : null,
          ]),
          levelText
            ? el('span', 'text-xs font-semibold text-prune print:text-anthracite', {
                text: levelText,
              })
            : null,
        ]),
        hasPercent
          ? el(
              'div',
              'mt-2.5 h-2 w-full overflow-hidden rounded-full bg-prune-pale print:mt-1.5 print:h-1.5',
              {
                role: 'progressbar',
                'aria-label': skill.levelLabel ? `${skill.name} — ${skill.levelLabel}` : skill.name,
                'aria-valuemin': '0',
                'aria-valuemax': '100',
                'aria-valuenow': String(percent),
              },
              el('div', `h-full rounded-full bg-mauve print:bg-prune ${widthClass}`),
            )
          : null,
        skill.tags && skill.tags.length > 0
          ? el(
              'ul',
              'mt-3 flex flex-wrap gap-1.5 print:mt-1.5',
              { role: 'list' },
              skill.tags.map((tag) =>
                el(
                  'li',
                  'rounded-md bg-prune-pale px-2.5 py-1 text-xs font-medium text-prune print:px-2 print:py-0.5',
                  { text: tag },
                ),
              ),
            )
          : null,
      ],
    );
  });

  return el(
    'section',
    SECTION_CARD_CLASS,
    { id: skills.id, 'aria-labelledby': `${skills.id}-heading` },
    [createSectionHeading(skills.id, skills.title), el('ul', 'grid gap-4 sm:grid-cols-2 print:gap-2', { role: 'list' }, items)],
  );
}

/**
 * Build the languages section.
 */
function buildLanguagesSection(languages) {
  const cards = (languages.items || []).map((lang) =>
    el(
      'li',
      'print-avoid-break flex items-center justify-between gap-3 rounded-xl border border-prune-pale bg-warm-white p-4 print:rounded-none print:border-prune-pale print:bg-white print:p-2.5',
      {},
      [
        el('div', '', {}, [
          el('p', 'text-sm font-semibold text-anthracite print:text-xs', { text: lang.name }),
          el('p', 'text-xs text-anthracite-muted', { text: lang.level }),
        ]),
        lang.certification
          ? el(
              'span',
              'shrink-0 rounded-md bg-prune-pale px-2.5 py-1 text-xs font-semibold text-prune',
              { text: lang.certification },
            )
          : null,
      ],
    ),
  );

  return el(
    'section',
    SECTION_CARD_CLASS,
    { id: languages.id, 'aria-labelledby': `${languages.id}-heading` },
    [createSectionHeading(languages.id, languages.title), el('ul', 'grid gap-3.5 sm:grid-cols-2 print:grid-cols-2 print:gap-2', { role: 'list' }, cards)],
  );
}

/**
 * Build the projects section.
 */
function buildProjectsSection(projects) {
  const cards = (projects.items || []).map((proj) =>
    el(
      'article',
      'flex flex-col justify-between rounded-xl border border-prune-pale bg-warm-white p-5 print:rounded-none print:border-prune-pale print:bg-white print:p-3',
      { 'data-project-card': true },
      [
        el('div', '', {}, [
          el('div', 'flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5', {}, [
            el('h3', 'text-base font-semibold text-anthracite print:text-sm', { text: proj.name }),
            el('span', 'shrink-0 text-xs font-semibold text-anthracite-muted', { text: proj.period }),
          ]),
          proj.context
            ? el('p', 'mt-0.5 text-xs font-semibold text-prune', { text: proj.context })
            : null,
          el('p', 'mt-2.5 text-sm leading-relaxed text-anthracite print:mt-1.5 print:text-xs', {
            text: proj.description,
          }),
        ]),
        el('div', 'mt-4 space-y-3 print:mt-2 print:space-y-1.5', {}, [
          proj.tags && proj.tags.length > 0
            ? el(
                'ul',
                'flex flex-wrap gap-1.5',
                { role: 'list' },
                proj.tags.map((tag) =>
                  el(
                    'li',
                    'rounded-md bg-prune-pale px-2.5 py-0.5 text-xs font-medium text-prune',
                    { text: tag },
                  ),
                ),
              )
            : null,
          proj.url
            ? el(
                'a',
                'inline-flex items-center gap-1.5 text-sm font-semibold text-prune underline decoration-mauve underline-offset-4 hover:text-prune-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune print:text-xs',
                {
                  href: proj.url,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  'data-print-url': 'true',
                },
                [el('span', '', { text: proj.urlLabel }), createIcon('external', 'h-3.5 w-3.5 shrink-0 text-mauve print:hidden')],
              )
            : null,
        ]),
      ],
    ),
  );

  const projectViewport = el(
    'div',
    '',
    { 'data-project-viewport': true },
    el(
      'div',
      'grid gap-4 print:grid-cols-2 print:gap-2.5',
      { 'data-project-track': true },
      cards,
    ),
  );

  return el(
    'section',
    SECTION_CARD_CLASS.replace('bg-white', 'bg-prune-pale print:bg-white'),
    { id: projects.id, 'aria-labelledby': `${projects.id}-heading` },
    [createSectionHeading(projects.id, projects.title), projectViewport],
  );
}

/**
 * Build the contact section with direct actions and keyboard-accessible copy buttons.
 */
function buildContactSection(contact) {
  const items = (contact.items || []).map((item) => {
    const valueNode = item.href
      ? el(
          'a',
          'mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-prune underline decoration-mauve underline-offset-4 hover:text-prune-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune print:text-xs print:no-underline',
          {
            href: item.href,
            'aria-label': item.ariaLabel || `${item.label} : ${item.value}`,
            ...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
          },
          [
            el('span', 'break-all', { text: item.value }),
            item.external ? createIcon('external', 'h-3.5 w-3.5 shrink-0 text-mauve print:hidden') : null,
          ],
        )
      : el('p', 'mt-0.5 text-sm font-semibold text-anthracite print:text-xs', { text: item.value });

    let copyBtn = null;
    if (item.copyable && navigator.clipboard) {
      const copyIcon = createIcon('copy', 'h-3.5 w-3.5 shrink-0 text-mauve');
      const checkIcon = createIcon('check', 'hidden h-3.5 w-3.5 shrink-0 text-prune');
      const btnText = el('span', '', { text: contact.copyLabel });

      copyBtn = el(
        'button',
        'inline-flex shrink-0 items-center gap-1 rounded-md border border-prune-pale bg-white px-2.5 py-1 text-xs font-medium text-prune transition-colors hover:bg-prune-pale focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-prune print:hidden cursor-pointer',
        {
          type: 'button',
          'aria-label': `${contact.copyLabel} ${item.label} (${item.value})`,
          'aria-live': 'polite',
        },
        [copyIcon, checkIcon, btnText],
      );

      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.value);
          btnText.textContent = contact.copiedLabel;
          copyIcon.classList.add('hidden');
          checkIcon.classList.remove('hidden');
          setTimeout(() => {
            btnText.textContent = contact.copyLabel;
            copyIcon.classList.remove('hidden');
            checkIcon.classList.add('hidden');
          }, 1800);
        } catch {
          // Clipboard permission denied — link remains directly usable.
        }
      });
    }

    return el(
      'li',
      'print-avoid-break flex items-center justify-between gap-3 rounded-xl border border-prune-pale bg-warm-white p-4 print:rounded-none print:border-prune-pale print:bg-white print:p-2.5',
      {},
      [
        el('div', 'min-w-0', {}, [
          el('p', 'text-xs font-medium text-anthracite-muted', { text: item.label }),
          valueNode,
        ]),
        copyBtn,
      ],
    );
  });

  return el(
    'section',
    SECTION_CARD_CLASS,
    { id: contact.id, 'aria-labelledby': `${contact.id}-heading` },
    [
      createSectionHeading(contact.id, contact.title),
      contact.intro
        ? el('p', 'mb-4 text-sm text-anthracite sm:text-base print:mb-2 print:text-xs', { text: contact.intro })
        : null,
      el('ul', 'grid gap-3.5 sm:grid-cols-2 print:grid-cols-2 print:gap-2', { role: 'list' }, items),
    ],
  );
}

/**
 * Highlight the active section link in the fixed navigation bar while scrolling.
 */
function setupActiveSectionObserver(navLinks) {
  if (!('IntersectionObserver' in window)) return;

  const setActive = (activeId) => {
    for (const link of navLinks) {
      const isMatch = link.getAttribute('data-nav-target') === activeId;
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
      link.classList.toggle('bg-prune-pale', isMatch);
      link.classList.toggle('text-prune', isMatch);
      link.classList.toggle('font-semibold', isMatch);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      }
    },
    { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 },
  );

  document.querySelectorAll('main section[id]').forEach((sec) => observer.observe(sec));
}

/**
 * Initialize content animations while respecting reduced motion preferences.
 */
function initAnimations() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    document.querySelector('[data-reading-progress]')?.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  const heroTimeline = gsap.timeline();
  ['photo', 'name', 'title', 'tagline', 'actions'].forEach((step, index) => {
    const targets = document.querySelectorAll(`[data-hero-animate="${step}"]`);
    if (targets.length) {
      heroTimeline.fromTo(
        targets,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.22,
          ease: 'power1.out',
          clearProps: 'transform,opacity',
        },
        index * 0.16,
      );
    }
  });

  const skillSection = document.getElementById('competences');
  const skillHeading = skillSection?.querySelector('h2');
  const skillCards = skillSection?.querySelectorAll('[data-skill-card]');
  if (skillSection && skillHeading && skillCards?.length) {
    const skillTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: skillSection,
        start: 'top 80%',
        toggleActions: 'play none none reverse',
      },
    });

    skillTimeline.fromTo(
      skillHeading,
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' },
    );

    skillCards.forEach((card, index) => {
      const cardStart = 0.56 + index * 0.06;
      skillTimeline.fromTo(
        card,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' },
        cardStart,
      );

      const bar = card.querySelector('[role="progressbar"] > div');
      if (bar) {
        skillTimeline.fromTo(
          bar,
          { scaleX: 0, transformOrigin: 'left center' },
          { scaleX: 1, duration: 0.65, ease: 'power2.out' },
          cardStart + 0.5,
        );
      }
    });
  }

  const projectsSection = document.getElementById('projets');
  const projectGroup = document.querySelector('[data-projects-contact]');
  const contactSection = projectGroup?.querySelector('#contact');
  const navBar = document.querySelector('nav[aria-label]');
  const projectViewport = projectsSection?.querySelector('[data-project-viewport]');
  const projectTrack = projectsSection?.querySelector('[data-project-track]');
  const projectCards = projectsSection?.querySelectorAll('[data-project-card]');
  if (projectsSection && projectViewport && projectTrack && projectCards?.length) {
    const projectsMedia = gsap.matchMedia();
    projectsMedia.add('(min-width: 768px)', () => {
      gsap.set(projectViewport, { overflowX: 'hidden' });
      gsap.set(projectTrack, { display: 'flex', width: 'max-content', gap: 0 });

      const setProjectCardWidths = () => {
        const width = `${projectViewport.clientWidth}px`;
        projectCards.forEach((card) => {
          card.style.width = width;
          card.style.flex = '0 0 auto';
        });
      };
      setProjectCardWidths();
      window.addEventListener('resize', setProjectCardWidths);

      const cleanupProjectCardWidths = () => {
        window.removeEventListener('resize', setProjectCardWidths);
        projectCards.forEach((card) => {
          card.style.removeProperty('width');
          card.style.removeProperty('flex');
        });
      };

      const getTravelDistance = () => Math.max(0, projectTrack.scrollWidth - projectViewport.clientWidth);
      const getProjectsTopOffset = () => (navBar?.getBoundingClientRect().height || 72) + 16;
      if (getTravelDistance() === 0) {
        return cleanupProjectCardWidths;
      }

      const contactFitsBelowProjects =
        projectGroup &&
        contactSection &&
        projectGroup.offsetHeight <= window.innerHeight - getProjectsTopOffset();
      const pinTarget = contactFitsBelowProjects ? projectGroup : projectsSection;

      gsap.to(projectTrack, {
        x: () => -getTravelDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: pinTarget,
          start: () => `top top+=${getProjectsTopOffset()}`,
          end: () => `+=${getTravelDistance()}`,
          scrub: 1,
          pin: pinTarget,
          pinSpacing: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          snap: {
            snapTo: 1 / (projectCards.length - 1),
            duration: 0.3,
            ease: 'power1.inOut',
          },
        },
      });

      return cleanupProjectCardWidths;
    });

    projectsMedia.add('(max-width: 767px)', () => {
      gsap.fromTo(
        projectCards,
        { x: 12, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: projectsSection,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        },
      );
    });
  }

  document.querySelectorAll('[data-timeline]').forEach((timeline) => {
    const line = timeline.querySelector('[data-timeline-line]');
    gsap.fromTo(
      line,
      { scaleY: 0, transformOrigin: 'top center' },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top 75%',
          end: 'bottom 35%',
          scrub: true,
        },
      },
    );

    timeline.querySelectorAll('[data-timeline-marker]').forEach((marker) => {
      gsap.fromTo(
        marker,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.25,
          ease: 'none',
          scrollTrigger: { trigger: marker, start: 'top 80%', once: true },
        },
      );
    });
  });

  const readingProgress = document.querySelector('[data-reading-progress]');
  if (readingProgress) {
    gsap.fromTo(
      readingProgress,
      { scaleX: 0, transformOrigin: 'left center' },
      {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      },
    );
  }
}

function renderApp() {
  const data = readCvData();
  const app = document.getElementById('app');
  if (!app) return;

  if (data.meta?.pageTitle) {
    document.title = data.meta.pageTitle;
  }

  const skipLink = el(
    'a',
    'sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-60 focus:rounded-md focus:bg-prune focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-prune-dark print:hidden',
    { href: '#contenu-principal', text: data.meta.skipLinkLabel },
  );

  const { navBar, navLinks } = buildNavbar(data);
  const readingProgress = el('div', 'fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-mauve print:hidden', {
    'aria-hidden': 'true',
    'data-reading-progress': true,
  });
  const projectsAndContact = el(
    'div',
    'flex flex-col gap-8 sm:gap-10 print:gap-4',
    { 'data-projects-contact': true },
    [buildProjectsSection(data.projects), buildContactSection(data.contact)],
  );

  const main = el(
    'main',
    'mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-16 pt-24 sm:px-6 sm:gap-10 sm:pt-28 print:max-w-none print:gap-4 print:px-0 print:pb-0 print:pt-0',
    { id: 'contenu-principal', tabindex: '-1' },
    [
      buildHeader(data.header),
      buildProfileSection(data.profile),
      buildTimelineSection(data.experiences, 'experience'),
      buildTimelineSection(data.education, 'education'),
      buildSkillsSection(data.skills),
      buildLanguagesSection(data.languages),
      projectsAndContact,
    ],
  );

  const footer = el(
    'footer',
    'bg-prune-dark px-4 py-6 text-center text-xs font-medium text-prune-pale sm:px-6 print:hidden',
    {},
    [
      el('p', '', { text: data.meta.footerText }),
      el('a', 'mt-1 inline-block underline underline-offset-2 hover:text-white', {
        href: 'mentions-legales.html',
        text: data.meta.footerLegalLabel,
      }),
    ],
  );

  app.replaceChildren(skipLink, readingProgress, navBar, main, footer);

  setupActiveSectionObserver(navLinks);
  initAnimations();
}

renderApp();
