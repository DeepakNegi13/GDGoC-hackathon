// Builds the page view (#pv) from the <article data-station> cards and data.js.
// The cards stay in #pages for the 3D view; the forms, FAQ items and the
// mailbox form are moved into the page view, since #pages is hidden here.
import { TEAM, PAST, COMMUNITY, BACKERS, SECTIONS } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const txt = el => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noEmoji = s => s.replace(/^[^\p{L}\p{N}]+/u, '').trim();
const pad = n => String(n).padStart(2, '0');

export function threeDHref() {
  const url = new URL(location.href);
  url.searchParams.delete('plain');
  url.searchParams.set('3d', '');
  url.hash = '';
  return url.pathname + url.search.replace(/=(?=&|$)/g, '');
}

function read() {
  const hero = $('#hero');
  const facts = $$('.hero-facts li', hero).map(li => {
    const b = txt(li.querySelector('b'));
    return { b, t: txt(li).slice(b.length).trim() };
  });

  let day = '';
  const schedule = $$('#schedule .schedule-item').map(item => {
    const lines = (item.querySelector('.schedule-time')?.innerText || txt(item.querySelector('.schedule-time'))).split(/\n|(?=\d{2}:\d{2})/).map(s => s.trim()).filter(Boolean);
    const time = lines.pop() || '';
    if (lines.length) day = lines.join(' ');
    return { day, time, title: txt(item.querySelector('strong')), text: txt(item.querySelector('.aside')) };
  });

  const prizes = $$('#prizes .prize-tier').map(p => {
    const amount = txt(p.querySelector('.prize-amount'));
    return {
      rank: ['gold', 'silver', 'bronze'].find(c => p.classList.contains(c)) || '',
      ore: p.dataset.ore || 'gold',
      rarity: p.dataset.rarity || 'RARE',
      value: Number(amount.replace(/[^\d]/g, '')) || 0,
      amount,
      title: noEmoji(txt(p.querySelector('h3'))),
      text: txt(p.querySelector('p')),
    };
  });
  const poolLead = txt($('#prizes > p strong')) || txt($('#prizes > p'));
  const poolNumMatch = poolLead.match(/[\d,]+/);
  const sumPrizes = prizes.reduce((sum, p) => sum + p.value, 0);
  const poolNum = poolNumMatch ? Number(poolNumMatch[0].replace(/,/g, '')) : 0;
  const poolTotal = Math.max(poolNum, sumPrizes);
  const poolShort = `₹${poolTotal.toLocaleString('en-IN')}${/\+|more/i.test(poolLead) ? '+' : ''}`;
  const pool = { total: poolTotal, short: poolShort, headline: txt($('#prizes > p strong')) };

  const swagBox = $('#prizes .swag-box');
  const swagLis = swagBox ? $$('li', swagBox).map(li => txt(li)).filter(Boolean) : [];
  const swagText = txt(swagBox?.querySelector('p'));
  const swagItems = swagLis.length
    ? swagLis
    : swagText
        .replace(/^.*?\b(?:receives?|gets?|includes?)\b\s*:?\s*/i, '')
        .replace(/\.+$/, '')
        .split(/\s*,\s*(?:and\s+)?|\s+and\s+/i)
        .map(s => s.replace(/^(?:a|an)\s+(?:limited-edition\s+)?/i, '').trim())
        .filter(Boolean);
  const swag = { title: txt(swagBox?.querySelector('h3')), text: swagText, items: swagItems };

  const sponsors = $$('#sponsors .listing').map(l => {
    const [tier, ...rest] = txt(l.querySelector('p')).split(/\s+—\s+/);
    return { name: txt(l.querySelector('h3')), tier, text: rest.join(' — '), href: l.querySelector('a')?.href || '' };
  });

  const tracks = $$('#tracks .track-card').map(c => ({
    tag: txt(c.querySelector('.track-tag')),
    color: c.querySelector('.track-tag')?.style.background || '#ff5a1f',
    title: txt(c.querySelector('h3')).replace(/^\d+\.\s*/, ''),
    text: txt(c.querySelector('p')),
  }));

  const roles = $$('#team .crew-role').map(r => ({ role: txt(r.querySelector('.crew-label')), name: txt(r.querySelector('h3')) }));
  const stats = $$('#welcome .hack-stat').map(s => ({ val: txt(s.querySelector('.val')), lbl: txt(s.querySelector('.lbl')) }));
  const welcome = $$('#welcome > p').map(p => txt(p));
  const venue = {
    place: txt($('#venue .venue-address strong')),
    address: txt($('#venue .venue-address p')).replace(txt($('#venue .venue-address strong')), '').trim(),
    map: $('#venue .venue-address a')?.href || '',
    travel: $$('#venue .travel-item').map(t => ({ title: noEmoji(txt(t.querySelector('h3'))), text: txt(t.querySelector('p')) })),
  };
  return {
    eyebrow: txt($('.hero-eyebrow', hero)), tag: txt($('.hero-tag', hero)), facts,
    starts: hero?.dataset.starts || '', ends: hero?.dataset.ends || '',
    schedule, prizes, pool, swag, sponsors, tracks, roles, stats, welcome, venue,
  };
}

const head = (n, label, title, sub = '', cls = '') => `
  <header class="pv-head ${cls}">
    <p class="pv-kicker" data-r="fade"><span>${pad(n)}</span><i></i><b data-scramble>${esc(label)}</b></p>
    <h2 class="pv-h" data-split>${esc(title)}</h2>
    ${sub ? `<p class="pv-sub" data-r="up">${esc(sub)}</p>` : ''}
  </header>`;

const slot = (name, pose, face = 'front', extra = '') =>
  `<div class="pv-slot pv-slot-${name}" data-slot="${name}" data-pose="${pose}" data-face="${face}" ${extra} aria-hidden="true"><i class="pv-slot-glow"></i></div>`;

const DEVFOLIO_PORTAL_URL = 'https://peakhacks-2027.devfolio.co/';
const DEVFOLIO_MARK_WHITE = '<svg viewBox="0 0 115.46 123.46" fill="#fff" width="18" height="19" aria-hidden="true"><path d="M115.46 68a55.43 55.43 0 0 1-50.85 55.11S28.12 124 16 123a12.6 12.6 0 0 1-10.09-7.5 15.85 15.85 0 0 0 5.36 1.5c4 .34 10.72.51 20.13.51 13.82 0 28.84-.38 29-.38h.26a60.14 60.14 0 0 0 54.72-52.47c.05 1.05.08 2.18.08 3.34z"/><path d="M110.93 55.87A55.43 55.43 0 0 1 60.08 111s-36.48.92-48.58-.12C5 110.29.15 104.22 0 97.52l.2-83.84C.38 7 5.26.94 11.76.41c12.11-1 48.59.12 48.59.12a55.41 55.41 0 0 1 50.58 55.34z"/></svg>';

function devfolioButtonHTML() {
  return `
        <div class="pv-devfolio-wrap">
          <a class="pv-devfolio-fallback" href="${DEVFOLIO_PORTAL_URL}" target="_blank" rel="noopener">${DEVFOLIO_MARK_WHITE}<span>Apply with Devfolio</span></a>
          <div class="apply-button" data-hackathon-slug="peakhacks-2027" data-button-theme="light" style="height: 44px; width: 312px"></div>
        </div>`;
}

function heroHTML(c) {
  const cubeIcon = '<svg class="pv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><path d="m4 7.4 8 4.6 8-4.6M12 12v9.2"/></svg>';
  return `
  <section class="pv-hero" id="top" data-sect="top" aria-labelledby="pvTitle">
    <div class="pv-hero-bg" aria-hidden="true">
      <div class="pv-hero-media"><video muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback tabindex="-1"></video></div>
      <div class="pv-hero-shade"></div>
    </div>
    <div class="pv-hero-inner">
      <p class="pv-eyebrow pv-intro"><img class="pv-eyebrow-icon" src="assets/favicon.png" alt="" width="16" height="16"><span data-scramble>${esc(c.eyebrow || 'GDG on Campus · NIT Hamirpur presents')}</span></p>
      <h1 class="pv-wordmark pv-intro" id="pvTitle"><span class="sr">PeakHacks</span><img class="pv-wordmark-img" src="assets/hero-title.png" alt="" width="2172" height="724" decoding="async" fetchpriority="high" aria-hidden="true"></h1>
      <div class="pv-count pv-intro" role="timer" aria-label="Time until hacking starts" data-starts="${esc(c.starts)}" data-ends="${esc(c.ends)}"></div>
      <div class="pv-hero-cta pv-intro">
        ${devfolioButtonHTML()}
        <a class="pv-btn pv-btn-ghost" href="${esc(threeDHref())}" data-3d><span>Explore our world</span>${cubeIcon}</a>
      </div>
    </div>
    <a class="pv-cue" href="#about" data-to="about" aria-label="Scroll to About"><span class="pv-mouse"><i></i></span><span>Scroll to explore</span></a>
  </section>`;
}

function aboutHTML(c) {
  const [lead = '', body = ''] = c.welcome;
  const bits = [
    ['When', c.facts[0] ? `${c.facts[0].b}, ${c.facts[0].t}` : ''],
    ['Where', c.venue.place ? `${c.venue.place}, NIT Hamirpur` : ''],
    ['Teams', '2 to 4 builders'],
    ['Entry', 'Free, meals included'],
  ].filter(b => b[1]);
  return `
  <section class="pv-sec pv-about" id="about" data-sect="about">
    <div class="pv-wrap pv-about-grid">
      ${slot('about', 'wave', 'front', 'data-travel="run"')}
      <div class="pv-about-copy">
        ${head(1, 'About', 'Enter PeakHacks')}
        <p class="pv-lead" data-r="up">${esc(lead)}</p>
        <p class="pv-body" data-r="up">${esc(body)}</p>
        <dl class="pv-facts" data-stagger>${bits.map(([k, v]) => `<div data-r="up"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
    </div>
  </section>`;
}

// Line icons (24×24, stroked) chosen from an event's title.
const ICONS = [
  [/check-?in|breakfast|badge|welcome/i, '<path d="M4 8h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 8v10" stroke-dasharray="2 2"/>'],
  [/hacking|commence|coding|matching/i, '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'],
  [/lunch|dinner|meal|food/i, '<path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v5M11 3v5a2 2 0 0 1-2 2M17 21V3c-2 0-3 2-3 6s1 5 3 5"/>'],
  [/workshop/i, '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'],
  [/midnight|games|energy/i, '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="m16 3 .7 1.6L18.3 5l-1.6.7L16 7.3l-.7-1.6L13.7 5l1.6-.4z"/>'],
  [/deadline|submission/i, '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'],
  [/demo|judging|expo/i, '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M8 9h5M8 12h8"/>'],
  [/closing|award|trophy/i, '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6l-1-3h-4z"/>'],
  [/ceremony|keynote|opening/i, '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],
  [/farewell|departure/i, '<path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 8V5M5.6 10.6 3.8 8.8M18.4 10.6l1.8-1.8"/>'],
];
const icon = title => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICONS.find(([re]) => re.test(title)) || [, '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'])[1]}</svg>`;
const DAY_NOTES = ['The run begins', 'The final stretch', 'One more turn'];

function timelineHTML(c) {
  let lastDay = '', n = 0, side = 0, k = 0;
  const items = c.schedule.map(s => {
    let out = '';
    if (s.day && s.day !== lastDay) {
      lastDay = s.day;
      const dayN = ++n;
      out += `
      <li class="pv-tl-day">
        <span class="pv-tl-day-n" data-r="up">Day <b>${pad(dayN)}</b></span>
        <i class="pv-tl-day-node" aria-hidden="true"></i>
        <span class="pv-tl-day-d" data-r="up">${esc(s.day)}<small>${esc(DAY_NOTES[dayN - 1] || '')}</small></span>
      </li>`;
    }
    side ^= 1; k++;
    // "Main Atrium — Badge collection, coffee & light bites": the place, then the detail.
    const [place, ...rest] = s.text.split(/\s+—\s+/);
    const detail = rest.join(' — ');
    out += `
      <li class="pv-tl-item" data-side="${side ? 'l' : 'r'}" data-time="${esc((s.day ? s.day + ' · ' : '') + s.time)}">
        <i class="pv-tl-node"></i><i class="pv-tl-branch"></i>
        <article class="pv-card pv-tl-card" data-tilt>
          <i class="pv-tl-ring" aria-hidden="true"></i><i class="pv-tl-edge" aria-hidden="true"></i>
          <span class="pv-tl-big" aria-hidden="true">${pad(k)}</span>
          <span class="pv-tl-icon">${icon(s.title)}</span>
          <div class="pv-tl-body">
            <p class="pv-tl-meta"><span class="pv-num"></span><time>${esc(s.time)}</time><span class="pv-tl-dayl">${esc(lastDay)}</span></p>
            <h3>${esc(s.title)}</h3>
            ${detail ? `<p class="pv-tl-text">${esc(detail)}</p>` : ''}
            ${place ? `<p class="pv-tl-place"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>${esc(detail ? place : s.text)}</p>` : ''}
          </div>
          <i class="pv-tl-prog" aria-hidden="true"><b></b></i>
        </article>
      </li>`;
    return out;
  }).join('');
  return `
  <section class="pv-sec pv-timeline" id="timeline" data-sect="timeline">
    <div class="pv-wrap">${head(2, 'Timeline', 'Run of the night', 'Twenty-four hours, one maze. All times in IST.', 'center')}</div>
    <div class="pv-tl">
      <div class="pv-tl-layer" aria-hidden="true"><div class="pv-tl-sticky">
        <div class="pv-tl-stage">
          <div class="pv-tl-floor"><i></i></div>
          ${slot('timeline', 'run', 'front', 'data-travel="run" data-sticky data-enter="horizon"')}
        </div>
      </div></div>
      <div class="pv-tl-now-wrap" aria-hidden="true"><div class="pv-tl-now-sticky">
        <p class="pv-tl-now"><span>Now</span><b>—</b></p>
      </div></div>
      <div class="pv-tl-spine" aria-hidden="true"><i></i><b></b></div>
      <ol class="pv-tl-list">${items}</ol>
    </div>
  </section>`;
}

const mono = name => (name.match(/\b\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase();

// A gem for each sponsor tier's medal.
const GEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9.5 4 8 9l4 11 4-11-1.5-5" opacity=".6"/></svg>';

function partnersHTML(c) {
  const names = ['Devfolio · Platform Sponsor', 'Sponsors Announcing Soon', 'Partner With PeakHacks', '300+ Builders', 'NIT Hamirpur']
    .map(name => `<span>${esc(name)}</span><i aria-hidden="true">✦</i>`).join('');
  return `
  <section class="pv-sec pv-partners" id="partners" data-sect="partners" data-in>
    <div class="pv-wrap pv-partners-grid">
      <div class="pv-partners-main">
        ${head(3, 'Sponsors', 'Powered by', 'The partners who keep the torches lit.')}
        <article class="pv-card pv-devfolio-banner" data-r="up" data-tilt aria-label="Devfolio Platform Sponsor">
          <div class="pv-devfolio-top">
            <span class="pv-devfolio-tier">
              <img class="pv-devfolio-emblem" src="assets/devfolio-icon.svg" alt="" width="20" height="22" decoding="async" aria-hidden="true">
              <span>Platform Sponsor</span>
            </span>
            <div class="pv-devfolio-socials" aria-label="Devfolio social links">
              <a href="https://twitter.com/devfolio" target="_blank" rel="noopener" aria-label="Devfolio on X / Twitter">X</a>
              <a href="https://www.linkedin.com/company/devfolio" target="_blank" rel="noopener" aria-label="Devfolio on LinkedIn">in</a>
              <a href="https://www.instagram.com/devfolioco" target="_blank" rel="noopener" aria-label="Devfolio on Instagram">ig</a>
            </div>
          </div>
          <a class="pv-devfolio-plate" href="https://devfolio.co" target="_blank" rel="noopener" aria-label="Visit Devfolio website">
            <img class="pv-devfolio-lockup" src="assets/devfolio-logo.svg" alt="DEVFOLIO LOGO" width="621" height="129" decoding="async">
          </a>
          <p class="pv-devfolio-copy">
            At the forefront of the hacker movement — helping organizers host community hackathons and enabling a thriving developer ecosystem.
          </p>
          <div class="pv-devfolio-actions">
            <a class="pv-devfolio-link pv-devfolio-link-primary" href="https://peakhacks-2027.devfolio.co/" target="_blank" rel="noopener">
              <span>Apply via Devfolio</span><span aria-hidden="true">↗</span>
            </a>
            <a class="pv-devfolio-link" href="https://devfolio.co" target="_blank" rel="noopener">
              <span>devfolio.co</span><span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
        <div class="pv-card pv-partners-hall" data-r="up" data-tilt>
          <div class="pv-hall-badge"><i class="pv-dot"></i><span>MORE SPONSORS REVEALING SOON</span></div>
          <h3>Sponsor Lineup Revealing Soon</h3>
          <p class="pv-hall-desc">
            We are teaming up with premier developer tooling, cloud platforms, and tech organizations to power PeakHacks 2027. Full partner announcements will be unveiled before hacking begins.
          </p>

          <div class="pv-hall-tiers">
            <div class="pv-tier-pill" data-tier="title">
              <span class="pv-tier-icon">⚔️</span>
              <div><b>Title Partner</b><small>Main Stage &amp; Keynote</small></div>
            </div>
            <div class="pv-tier-pill" data-tier="diamond">
              <span class="pv-tier-icon">💎</span>
              <div><b>Diamond Partner</b><small>Track Bounties &amp; APIs</small></div>
            </div>
            <div class="pv-tier-pill" data-tier="gold">
              <span class="pv-tier-icon">🪙</span>
              <div><b>Gold Partner</b><small>Workshops &amp; Mentorship</small></div>
            </div>
            <div class="pv-tier-pill" data-tier="silver">
              <span class="pv-tier-icon">🛡️</span>
              <div><b>Silver Partner</b><small>Developer Tooling &amp; Swag</small></div>
            </div>
          </div>

          <div class="pv-hall-cta">
            <div class="pv-hall-cta-text">
              <b>Want to partner with PeakHacks?</b>
              <p>Put your platform and tools in front of 300+ handpicked student builders.</p>
            </div>
            <a class="pv-btn pv-btn-fire" href="#contact" data-to="contact" data-msg>
              <span>Become a partner</span><b aria-hidden="true">→</b>
            </a>
          </div>
        </div>
      </div>
      ${slot('partners', 'point', 'left', 'data-travel="run"')}
    </div>
    <div class="pv-ticker" aria-hidden="true"><div class="pv-ticker-track">${names.repeat(4)}</div></div>
  </section>`;
}

// 16×16 pixel-art Minecraft icons for prize ores and loot chest items.
const ORE_ICON = {
  gold: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="5" width="12" height="6" fill="#5c3d0e"/><rect x="3" y="6" width="10" height="4" fill="#f7be16"/><rect x="4" y="5" width="8" height="2" fill="#ffe066"/><rect x="4" y="6" width="3" height="1" fill="#fff8c9"/></svg>`,
  netherite: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="2" width="12" height="12" fill="#2c2429"/><rect x="3" y="3" width="10" height="10" fill="#463b42"/><rect x="4" y="4" width="3" height="2" fill="#d6bd86"/><rect x="9" y="5" width="3" height="3" fill="#ffd970"/><rect x="5" y="9" width="4" height="3" fill="#a86b46"/><rect x="4" y="4" width="1" height="1" fill="#fff3c4"/></svg>`,
  diamond: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 2h6l3 4-6 8-6-8z" fill="#183a42"/><path d="M5 3h6l2 3-5 7-5-7z" fill="#4fd1c5"/><path d="M5 3h3v3H3zm3 3h5l-5 7z" fill="#9ff6ec" opacity=".7"/><rect x="5" y="4" width="2" height="2" fill="#ffffff"/></svg>`,
  copper: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="5" width="12" height="6" fill="#3b2013"/><rect x="3" y="6" width="10" height="4" fill="#c76e3f"/><rect x="4" y="5" width="8" height="2" fill="#eba071"/><rect x="4" y="6" width="3" height="1" fill="#ffd5b8"/></svg>`,
  emerald: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 2h6l3 3v6l-3 3H5l-3-3V5z" fill="#143b24"/><path d="M5 3h6l2 2v6l-2 2H5l-2-2V5z" fill="#2ecc71"/><path d="M5 4h5v4H4V5z" fill="#82f7b1"/><rect x="5" y="4" width="2" height="2" fill="#ffffff"/></svg>`,
  amethyst: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M7 2h2l4 5v4l-5 3-5-3V7z" fill="#2d1747"/><path d="M7 3h2l3 4v3l-4 3-4-3V7z" fill="#9b5de5"/><path d="M7 3h1v6H5V7z" fill="#d9b3ff"/><rect x="6" y="4" width="1" height="2" fill="#ffffff"/></svg>`,
  redstone: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M6 3h4l3 4v4l-3 2H6l-3-2V7z" fill="#3c0e0e"/><path d="M6 4h4l2 3v3l-2 2H6l-2-2V7z" fill="#e63946"/><rect x="5" y="6" width="4" height="3" fill="#ff7582"/><rect x="6" y="5" width="2" height="1" fill="#ffd6da"/></svg>`,
  lapis: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 3h8l2 4-2 6H4L2 7z" fill="#132247"/><path d="M5 4h6l2 3-2 5H5L3 7z" fill="#2c6bed"/><rect x="5" y="5" width="4" height="3" fill="#6fa3ff"/><rect x="5" y="5" width="2" height="1" fill="#d8e7ff"/></svg>`,
};

const LOOT_META = [
  {
    match: /t-?shirt|tee|shirt/i,
    label: 'T-Shirt',
    rarity: 'EPIC APPAREL',
    tone: '#b388ff',
    stat: '+10 Comfort · +5 Hacker Drip',
    desc: 'Limited-edition PeakHacks T-Shirt forged for overnight building at NIT Hamirpur.',
    svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 2h2l1 2h2l1-2h2l3 3-2 2-1-1v8H4V6L3 7 1 5z" fill="#1b1c20"/><path d="M4 3h2l1 2h2l1-2h2l2 2-1 1-1-1v8H4V5L3 6 2 5z" fill="#456d38"/><rect x="6" y="7" width="4" height="2" fill="#d6bd86"/></svg>`,
  },
  {
    match: /sticker|decal/i,
    label: 'Stickers',
    rarity: 'RARE ENCHANT',
    tone: '#4fd1c5',
    stat: '+8 Laptop Armor · Prism Glint',
    desc: 'Die-cut GDG, voxel mascot, and Nether portal stickers with iridescent foil.',
    svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="3" width="10" height="10" fill="#182026"/><rect x="4" y="4" width="8" height="8" fill="#4fd1c5"/><rect x="5" y="5" width="6" height="6" fill="#ffd166"/><rect x="6" y="6" width="4" height="4" fill="#9b5de5"/><rect x="5" y="5" width="2" height="2" fill="#ffffff"/></svg>`,
  },
];

const DEFAULT_LOOT_META = {
  rarity: 'ATTENDEE LOOT',
  tone: '#adbf96',
  stat: 'Included for Every Hacker',
  desc: 'Included in the PeakHacks attendee swag kit at check-in.',
  svg: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="4" width="10" height="9" fill="#2c2419"/><rect x="4" y="5" width="8" height="7" fill="#a4683a"/><rect x="7" y="4" width="2" height="8" fill="#ffd166"/><rect x="4" y="7" width="8" height="2" fill="#ffd166"/></svg>`,
};

function buildLootItems(names) {
  return names.map((name, i) => {
    const meta = LOOT_META.find(m => m.match.test(name)) || DEFAULT_LOOT_META;
    return {
      slot: pad(i + 1),
      name,
      label: meta.label || (name.length <= 9 ? name : name.split(/\s+/).pop()) || name,
      rarity: meta.rarity,
      tone: meta.tone,
      stat: meta.stat,
      desc: meta.desc,
      svg: meta.svg,
    };
  });
}

function awardsHTML(c) {
  const [p1, p2, p3, ...specials] = c.prizes;
  const card = (p, cls, label) => p ? `
    <div class="pv-prize ${cls}" data-ore="${esc(p.ore)}" data-val="${p.value}">
      <div class="pv-prize-card">
        <p class="pv-prize-top"><span class="pv-prize-rank">${label}</span><span class="pv-prize-rarity">${esc(p.rarity)}</span></p>
        <p class="pv-prize-amt" data-count>${esc(p.amount)}</p>
        <p class="pv-prize-title">${esc(p.title)}</p>
        <p class="pv-prize-perks">${esc(p.text)}</p>
      </div>
      <div class="pv-pedestal" aria-hidden="true">
        <i class="pv-pedestal-top"></i>
        <i class="pv-pedestal-face"><span class="pv-pedestal-ore">${ORE_ICON[p.ore] || ORE_ICON.gold}</span></i>
      </div>
    </div>` : '';
  const shards = ['emerald', 'diamond', 'netherite', 'amethyst', 'redstone', 'diamond', 'lapis', 'emerald', 'netherite'];
  const lootItems = buildLootItems(c.swag.items || []);
  const firstLoot = lootItems[0];
  const poolText = c.pool.headline || c.pool.short;
  return `
  <section class="pv-sec pv-awards" id="awards" data-sect="awards">
    <div class="pv-pin pv-awards-pin"><div class="pv-stage">
      ${head(4, 'Prizes', 'THE HOARD', `${poolText} Scroll to unlock every tier, then crack open the loot chest.`, 'center')}
      <div class="pv-xp-hud" aria-label="Prize pool scroll progress" data-pool-total="${c.pool.total}" data-pool-label="${esc(c.pool.short)}">
        <div class="pv-xp-meta">
          <span class="pv-xp-status">Scroll to unlock vault</span>
          <span class="pv-xp-total">₹0 / ${esc(c.pool.short)}</span>
        </div>
        <div class="pv-xp-row">
          <div class="pv-xp-bar" aria-hidden="true">${'<i></i>'.repeat(18)}</div>
          <span class="pv-xp-lvl">LVL <b>0</b></span>
        </div>
      </div>
      <div class="pv-podium">
        <div class="pv-orbit" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="pv-floaters" aria-hidden="true">${shards.map((ore, i) => `<i class="pv-cube pv-shard is-${ore}" style="--i:${i}">${ORE_ICON[ore] || ''}</i>`).join('')}</div>
        ${slot('trophy', 'fly', 'front', 'data-travel="fly" data-sticky data-move="orbit" data-scale="0.78"')}
        ${card(p1, 'p1', '1st place')}${card(p2, 'p2', '2nd place')}${card(p3, 'p3', '3rd place')}
      </div>
      <p class="pv-awards-hint" aria-hidden="true">Scroll for Swag &amp; Special Prizes ↓</p>
    </div></div>

    <div class="pv-wrap pv-awards-below">
      ${lootItems.length ? `
      <div class="pv-card pv-loot-zone" data-r="up">
        <div class="pv-chest-stage">
          <button type="button" class="pv-chest-btn" aria-expanded="false" aria-controls="pvChestPanel" aria-label="Toggle PeakHacks loot chest">
            <span class="pv-chest-aura" aria-hidden="true"></span>
            <span class="pv-chest-sparks" aria-hidden="true"></span>
            <span class="pv-chest" aria-hidden="true">
              <span class="pv-chest-lid"><i></i></span>
              <span class="pv-chest-box"><span class="pv-chest-latch"></span></span>
            </span>
          </button>
        </div>

        <div class="pv-chest-inspector">
          <p class="pv-kicker"><span>✦</span><i></i><b>All Hackers Receive</b></p>
          <h3>${esc(c.swag.title || 'Swag for All Hackers')}</h3>
          <div class="pv-hotbar" role="tablist" aria-label="Hacker loot inventory" style="--loot-cols:${lootItems.length};--loot-cols-sm:${lootItems.length > 4 ? 3 : lootItems.length}">
            ${lootItems.map((item, idx) => `
            <button type="button" id="pvLootTab${idx}" class="pv-slot-btn ${idx === 0 ? 'is-active' : ''}" role="tab" aria-selected="${idx === 0}" aria-controls="pvChestPanel" tabindex="${idx === 0 ? 0 : -1}" data-loot-idx="${idx}" data-name="${esc(item.name)}" data-rarity="${esc(item.rarity)}" data-tone="${esc(item.tone)}" data-stat="${esc(item.stat)}" data-desc="${esc(item.desc)}">
              <span class="pv-slot-num">${item.slot}</span>
              <span class="pv-slot-ico">${item.svg}</span>
              <span class="pv-slot-lbl">${esc(item.label)}</span>
            </button>`).join('')}
          </div>
          <div class="pv-mc-tooltip" id="pvChestPanel" role="tabpanel" aria-labelledby="pvLootTab0" aria-live="polite" hidden style="--tone:${esc(firstLoot.tone)}">
            <div class="pv-mc-tip-head">
              <strong class="pv-mc-tip-name">${esc(firstLoot.name)}</strong>
              <span class="pv-mc-tip-rarity">${esc(firstLoot.rarity)}</span>
            </div>
            <p class="pv-mc-tip-stat">${esc(firstLoot.stat)}</p>
            <p class="pv-mc-tip-desc">${esc(firstLoot.desc)}</p>
          </div>
        </div>
      </div>` : ''}

      <div class="pv-specials-wrap" data-r="up">
        <p class="pv-kicker pv-specials-kicker"><span>✦</span><i></i><b>Special Awards</b></p>
        <div class="pv-specials" data-stagger>
          ${specials.map((p, idx) => `
          <article class="pv-card pv-special" data-r="up" data-tilt data-ore="${esc(p.ore)}" data-val="${p.value}" style="--i:${idx}">
            <div class="pv-special-head">
              <span class="pv-special-ore">${ORE_ICON[p.ore] || ORE_ICON.gold}</span>
              <span class="pv-special-rarity">${esc(p.rarity)}</span>
              <p class="pv-prize-amt" data-count>${esc(p.amount)}</p>
            </div>
            <h3>${esc(p.title)}</h3>
            <p class="pv-special-desc">${esc(p.text)}</p>
          </article>`).join('')}
        </div>
      </div>
    </div>
  </section>`;
}

function crewHTML(c) {
  const people = [
    ...TEAM.map(p => ({ ...p })),
    ...c.roles.filter(r => !TEAM.some(t => t.role === r.role.replace(/s$/, ''))).map(r => ({ name: /^team$/i.test(r.name) ? 'Announcing soon' : r.name, role: r.role, tba: /^team$/i.test(r.name) })),
  ];
  const card = (p, i) => `
    <figure class="pv-player ${p.tba ? 'is-tba' : ''}" style="--i:${i}">
      <span class="pv-player-tag">${p.tba ? 'Loading…' : 'Player ready'}</span>
      ${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy" width="400" height="500">` : `<canvas data-face="${esc(p.name)}" width="8" height="8"></canvas>`}
      <figcaption><b>${esc(p.name)}</b><span>${esc(p.role)}</span></figcaption>
    </figure>`;
  const set = people.map(card).join('');
  return `
  <section class="pv-sec pv-crew" id="crew" data-sect="crew">
    <div class="pv-wrap">${head(5, 'Team', 'The crew', 'Organised by Google Developer Groups on Campus, NIT Hamirpur.')}</div>
    <div class="pv-film">
      ${slot('crew', 'ride', 'right', 'data-travel="fly"')}
      <div class="pv-film-strip" role="list" aria-label="Organising team"><div class="pv-film-track">${set}${set.replace(/<figure /g, '<figure aria-hidden="true" ')}${set.replace(/<figure /g, '<figure aria-hidden="true" ')}</div></div>
    </div>
  </section>`;
}

// Line icons for past events and community stats.
const LINE = {
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-11.2 7.5"/>',
  seed: '<path d="M12 21v-8M12 13c0-4 3-7 8-7 0 5-3 7-8 7zM12 15c0-3-2.5-5-6.5-5 0 4 2.5 5 6.5 5z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14.6c2.4.2 4 1.7 4.5 4.4"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
};
const line = (k, w = 1.7) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINE[k] || LINE.flag}</svg>`;

function pastHTML() {
  return `
  <section class="pv-sec pv-past pv-pin" id="past" data-sect="past">
    <div class="pv-stage pv-past-stage">
      <div class="pv-wrap">${head(6, 'Past events', 'Echoes in the maze', 'Events the chapter has run before PeakHacks.')}</div>
      <div class="pv-past-rail">
        <ol class="pv-past-track">
          ${PAST.map((e, i) => `
          <li class="pv-card pv-event ${e.boss ? 'is-boss' : ''}" data-tilt style="--i:${i}">
            <div class="pv-event-art" aria-hidden="true">
              <span>${pad(i + 1)}</span>
              <i class="pv-event-icon">${line(e.icon, 1.6)}</i>
              ${e.boss ? '<b class="pv-event-boss">Boss level</b>' : ''}
            </div>
            <p class="pv-tier">${esc(e.boss ? e.tag.replace(/^Boss level\s*·\s*/, '') : e.tag)}</p>
            <h3>${esc(e.title)}</h3>
            ${e.meta ? `<p class="pv-event-meta">${esc(e.meta)}</p>` : ''}
            <p class="pv-event-text">${esc(e.text)}</p>
            ${e.stats?.length ? `<ul class="pv-event-stats">${e.stats.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          </li>`).join('')}
        </ol>
      </div>
      <div class="pv-ledge" aria-hidden="true">${slot('past', 'run', 'right', 'data-travel="run" data-sticky data-move="treadmill"')}</div>
      <p class="pv-past-count" aria-hidden="true"><b>01</b> / ${pad(PAST.length)}</p>
    </div>
  </section>`;
}

// The chapter in numbers, and the partners of past events (two rows that drift
// in opposite directions, faster while the page scrolls).
function legacyHTML() {
  const hue = name => { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
  const chip = n => `<span class="pv-backer" style="--h:${hue(n)}"><b aria-hidden="true">${esc(mono(n.replace(/^\./, '')) || n.slice(0, 2))}</b>${esc(n)}</span>`;
  const half = Math.ceil(BACKERS.length / 2);
  const rowA = BACKERS.slice(0, half).map(chip).join(''), rowB = BACKERS.slice(half).map(chip).join('');
  return `
  <section class="pv-sec pv-legacy" id="legacy" data-sect="legacy">
    <div class="pv-wrap">
      ${head(7, 'Community', 'Our community', 'The chapter over the past year.')}
      <ul class="pv-legacy-stats" data-stagger>
        ${COMMUNITY.map((s, i) => `
        <li class="pv-card" data-r="up" data-tilt style="--i:${i}">
          <span class="pv-legacy-icon">${line(s.icon)}</span>
          <span class="pv-legacy-val"><b data-count>${esc(s.val)}</b><small>${esc(s.lbl)}</small></span>
          <i class="pv-legacy-bars" aria-hidden="true">${'<i></i>'.repeat(12)}</i>
        </li>`).join('')}
      </ul>
      <div class="pv-legacy-backed">
        <p class="pv-kicker" data-r="fade"><span>✦</span><i></i><b data-scramble>Backed by</b></p>
        <p class="pv-sub" data-r="up">Sponsors and partners of our past events.</p>
      </div>
    </div>
    <div class="pv-marquee" data-dir="-1" aria-label="Past partners"><div class="pv-marquee-track">${rowA}${rowA.replace(/<span class/g, '<span aria-hidden="true" class')}${rowA.replace(/<span class/g, '<span aria-hidden="true" class')}</div></div>
    <div class="pv-marquee" data-dir="1" aria-hidden="true"><div class="pv-marquee-track">${rowB}${rowB}${rowB}</div></div>
  </section>`;
}

// A line icon for each track, from its title.
const TRACK_ICONS = [
  [/agent|ai\b|autonom/i, '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><rect x="7" y="7" width="10" height="10" rx="3"/><circle cx="10.5" cy="11" r="1"/><circle cx="13.5" cy="11" r="1"/><path d="M10 14h4"/>'],
  [/decentral|chain|zero/i, '<rect x="3" y="9" width="8" height="6" rx="3"/><rect x="13" y="9" width="8" height="6" rx="3"/><path d="M9 12h6M7 5l1.5 2M17 5l-1.5 2M7 19l1.5-2M17 19l-1.5-2"/>'],
  [/3d|spatial|web/i, '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/><path d="M8 5.3 16 9.8" opacity=".5"/>'],
  [/./, '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/><path d="M12 7v3l2 1" opacity=".6"/>'],
];
const trackIcon = title => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACK_ICONS.find(([re]) => re.test(title))[1]}</svg>`;

function questsHTML(c) {
  return `
  <section class="pv-sec pv-quests pv-pin" id="quests" data-sect="quests">
    <div class="pv-stage pv-quests-stage">
      <div class="pv-wrap pv-quests-head">${head(8, 'Tracks', 'Choose your path', `${c.tracks.length} tracks. Pick one and forge it in a night.`)}
        ${slot('quests', 'glide', 'left', 'data-travel="fly" data-sticky data-hold-end="0.72"')}</div>
      <div class="pv-fan">
        ${c.tracks.map((t, i) => `
        <article class="pv-quest" style="--i:${i};--c:${esc(t.color)}" tabindex="0">
          <div class="pv-quest-in">
            <div class="pv-quest-back" aria-hidden="true"><i></i><span>${pad(i + 1)}</span><small>Track</small></div>
            <div class="pv-quest-front">
              <i class="pv-quest-orb" aria-hidden="true"></i><i class="pv-quest-grid" aria-hidden="true"></i>
              <div class="pv-quest-top">
                <span class="pv-quest-icon">${trackIcon(t.title)}</span>
                <span class="pv-quest-n" aria-hidden="true">${pad(i + 1)}</span>
              </div>
              <p class="pv-quest-k">Track ${pad(i + 1)} <span>·</span> ${esc(t.tag)}</p>
              <h3>${esc(t.title)}</h3>
              <p class="pv-quest-d">${esc(t.text)}</p>
              <a class="pv-quest-go" href="#contact" data-to="contact" data-track="${esc(t.title)}">Pick this track <b aria-hidden="true">→</b></a>
            </div>
          </div>
        </article>`).join('')}
      </div>
      <div class="pv-quest-dots" aria-hidden="true">${c.tracks.map(() => '<i></i>').join('')}</div>
    </div>
  </section>`;
}

function numbersHTML(c) {
  return `
  <section class="pv-sec pv-numbers" id="numbers" data-sect="numbers" aria-label="PeakHacks in numbers">
    <div class="pv-wrap">
      ${slot('numbers', 'run', 'right', 'data-travel="fly" data-move="hurdle"')}
      <ul class="pv-stats" data-stagger>${c.stats.map((s, i) => `
        <li data-r="up" style="--i:${i}"><b data-count>${esc(s.val)}</b><span>${esc(s.lbl)}</span><i></i></li>`).join('')}
      </ul>
    </div>
  </section>`;
}

const NETHER_VINE_SVG = `<svg class="pv-nether-vine" viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true">
  <rect x="2" y="0" width="2" height="5" fill="#1b9c6e"/><rect x="4" y="2" width="2" height="6" fill="#2dd4bf"/>
  <rect x="6" y="0" width="2" height="4" fill="#15803d"/><rect x="5" y="7" width="2" height="5" fill="#1b9c6e"/>
  <rect x="10" y="0" width="2" height="7" fill="#22c55e"/><rect x="12" y="3" width="2" height="7" fill="#16a34a"/>
  <rect x="11" y="9" width="2" height="4" fill="#4ade80"/><rect x="16" y="0" width="2" height="6" fill="#15803d"/>
  <rect x="18" y="2" width="2" height="8" fill="#22c55e"/><rect x="17" y="10" width="2" height="4" fill="#16a34a"/>
  <rect x="20" y="0" width="2" height="5" fill="#14532d"/>
  <rect x="4" y="8" width="2" height="2" fill="#facc15"/><rect x="12" y="12" width="2" height="2" fill="#fb923c"/>
  <rect x="18" y="13" width="2" height="2" fill="#facc15"/>
</svg>`;

function contactHTML(c) {
  return `
  <section class="pv-sec pv-contact" id="contact" data-sect="contact">
    <div class="pv-contact-bg" aria-hidden="true">
      <div class="pv-contact-media">
        <img class="pv-contact-img" src="assets/contact-nether-bg.jpg" alt="" decoding="async" loading="lazy">
      </div>
      <div class="pv-contact-portal-glow"></div>
      <div class="pv-contact-lava-glow"></div>
      <canvas class="pv-contact-fx"></canvas>
      <div class="pv-contact-shade"></div>
    </div>
    <div class="pv-wrap pv-contact-inner">
      ${head(9, 'Contact', 'Join the run', 'Register your team, or send the organisers a message.', 'center pv-contact-head')}
      <div class="pv-contact-grid">
        <div class="pv-contact-main">
          <div class="pv-card pv-forms pv-nether-card" data-r="up">
            <span class="pv-mc-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            ${NETHER_VINE_SVG}
            <div class="pv-tabs" role="tablist" aria-label="Contact">
              <button role="tab" id="pvTabReg" aria-controls="pvPanelReg" aria-selected="true">Register</button>
              <button role="tab" id="pvTabMsg" aria-controls="pvPanelMsg" aria-selected="false" tabindex="-1">Message us</button>
              <i class="pv-tabs-ink" aria-hidden="true"></i>
            </div>
            <div class="pv-panel" id="pvPanelReg" role="tabpanel" aria-labelledby="pvTabReg"></div>
            <div class="pv-panel" id="pvPanelMsg" role="tabpanel" aria-labelledby="pvTabMsg" hidden><p class="pv-muted">Loading the message form…</p></div>
          </div>
        </div>
        <aside class="pv-contact-side">
          <div class="pv-card pv-venue pv-nether-card" data-r="up" data-tilt>
            <span class="pv-mc-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
            ${NETHER_VINE_SVG}
            <p class="pv-tier">Venue</p>
            <h3>${esc(c.venue.place)}</h3>
            <p>${esc(c.venue.address)}</p>
            ${c.venue.map ? `<a class="pv-btn pv-btn-ghost pv-btn-sm pv-venue-map" href="${esc(c.venue.map)}" target="_blank" rel="noopener"><span>Open in Google Maps</span><b aria-hidden="true">↗</b></a>` : ''}
            <ul class="pv-travel">${c.venue.travel.map(t => `<li><b>${esc(t.title)}</b><span>${esc(t.text)}</span></li>`).join('')}</ul>
          </div>
          <div class="pv-faq" data-r="up"><p class="pv-tier">FAQ</p></div>
        </aside>
      </div>
    </div>
    ${slot('contact', 'idle', 'front', 'data-travel="run"')}
  </section>`;
}

function voidHTML() {
  return `
  <footer class="pv-void" id="void" data-sect="void">
    <div class="pv-pin pv-void-pin"><div class="pv-stage pv-void-stage">
      <canvas class="pv-end-canvas" aria-hidden="true"></canvas>
      ${slot('crater', 'flail', 'front', 'data-sticky data-move="crater" data-travel="jump"')}
    </div>
    <div class="pv-void-over"><div class="pv-void-over-in">
      <div class="pv-void-copy">
        <p class="pv-kicker"><span>∞</span><i></i>The way in</p>
        <h2 class="pv-h">See you inside PeakHacks</h2>
        <div class="pv-hero-cta">
          ${devfolioButtonHTML()}
          <a class="pv-btn pv-btn-ghost" href="${esc(threeDHref())}" data-3d><span>Explore our world</span><b aria-hidden="true">◈</b></a>
        </div>
      </div>
    </div></div>
    </div>
    <div class="pv-foot">
      <div class="pv-wrap pv-foot-grid">
        <p class="pv-foot-brand"><img src="assets/favicon.png" alt="" width="28" height="28"><b>PeakHacks</b><span>Organised by Google Developer Groups on Campus, NIT Hamirpur.</span></p>
        <nav class="pv-foot-links" aria-label="Footer">${SECTIONS.map(s => `<a href="#${s.id}" data-to="${s.id}">${esc(s.label)}</a>`).join('')}<a href="${esc(threeDHref())}" data-3d>3D world</a></nav>
        <button class="pv-top" type="button" data-to="top"><span>Back to top</span><b aria-hidden="true">↑</b></button>
      </div>
    </div>
  </footer>`;
}

const NAV_ICONS = {
  about: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  timeline: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  partners: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a2 2 0 0 0 2 3M17 6h3a2 2 0 0 1-2 3M12 14v4M8 21h8"/>',
  awards: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8C9.5 8 8 6.5 8 5a2 2 0 0 1 4 0M12 8c2.5 0 4-1.5 4-3a2 2 0 0 0-4 0"/>',
  crew: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75"/>',
  past: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9z"/>',
  quests: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
};
const navIcon = id => `<svg class="pv-nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICONS[id] || ''}</svg>`;

function barHTML() {
  const cubeIcon = '<svg class="pv-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4z"/><path d="m4 7.4 8 4.6 8-4.6M12 12v9.2"/></svg>';
  const boltIcon = '<svg class="pv-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/></svg>';
  const links = SECTIONS.map(s => `<a href="#${s.id}" data-to="${s.id}">${navIcon(s.id)}<span>${esc(s.label)}</span></a>`).join('');
  return `
  <header class="pv-bar is-top" id="pvBar">
    <a class="pv-brand" href="#top" data-to="top"><img src="assets/favicon.png" alt="" width="26" height="26"><span>PeakHacks</span></a>
    <nav class="pv-nav" aria-label="Sections">${links}<i class="pv-nav-ink" aria-hidden="true"></i></nav>
    <div class="pv-bar-end">
      <a class="pv-btn pv-btn-ghost pv-btn-sm pv-hide-sm" href="${esc(threeDHref())}" data-3d><span>Explore 3D</span>${cubeIcon}</a>
      <a class="pv-btn pv-btn-fire pv-btn-sm" href="#contact" data-to="contact">${boltIcon}<span>Register</span></a>
      <button class="pv-burger" type="button" aria-expanded="false" aria-controls="pvMenu" aria-label="Open menu"><i></i><i></i></button>
    </div>
  </header>
  <div class="pv-menu" id="pvMenu" hidden>
    <nav aria-label="Menu">${SECTIONS.map((s, i) => `<a href="#${s.id}" data-to="${s.id}" style="--i:${i}"><span>${pad(i + 1)}</span>${esc(s.label)}</a>`).join('')}</nav>
    <a class="pv-btn pv-btn-ghost" href="${esc(threeDHref())}" data-3d style="--i:${SECTIONS.length}"><span>Explore our world in 3D</span>${cubeIcon}</a>
  </div>
  <div class="pv-progress" aria-hidden="true"><i></i></div>`;
}

export function build({ mail = '' } = {}) {
  const c = read();
  const root = document.createElement('div');
  root.id = 'pv';
  root.innerHTML = barHTML() + `<main class="pv-main" id="pvMain">` +
    heroHTML(c) + aboutHTML(c) + timelineHTML(c) + partnersHTML(c) + awardsHTML(c) +
    crewHTML(c) + pastHTML() + legacyHTML() + questsHTML(c) + numbersHTML(c) + contactHTML(c) + `</main>` + voidHTML();
  ($('#appShift') || document.body).prepend(root);

  // Number the timeline cards.
  $$('.pv-tl-item .pv-num', root).forEach((el, i) => { el.textContent = pad(i + 1) + '.'; });

  // Move the live forms and FAQ items in: they keep their behaviour and ids.
  const form = $('#register form.signup');
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.innerHTML = `${DEVFOLIO_MARK_WHITE}<span>Apply with Devfolio</span><b aria-hidden="true">↗</b>`;
    const foot = form.querySelector('.mailbox-foot');
    if (foot && !foot.querySelector('.pv-devfolio-direct')) {
      const note = document.createElement('p');
      note.className = 'pv-devfolio-note';
      note.innerHTML = `Registrations run on Devfolio · <a class="pv-devfolio-direct" href="${DEVFOLIO_PORTAL_URL}" target="_blank" rel="noopener">Open portal directly ↗</a>`;
      foot.after(note);
    }
    $('#pvPanelReg', root).append(form);
  }
  const faq = $('.pv-faq', root);
  for (const d of $$('#faq details')) faq.append(d);
  messageForm($('#pvPanelMsg', root), mail);
  initDevfolioFallback(root);
  return { root, content: c };
}

// Keep the Devfolio Blue fallback visible unless that specific Devfolio iframe boots on an allowed host.
function initDevfolioFallback(root) {
  const wraps = $$('.pv-devfolio-wrap', root);
  if (!wraps.length) return;
  const isLocal = location.hostname === 'localhost' || location.hostname.endsWith('.localhost');
  if (!isLocal && location.protocol !== 'https:') return;

  let hostAllowed = isLocal;
  const loadedWindows = new WeakSet();

  const tryReveal = () => {
    if (!hostAllowed) return;
    for (const w of wraps) {
      if (w.classList.contains('is-sdk-ready')) continue;
      const frame = w.querySelector('iframe.devfolio-button-iframe');
      if (frame?.contentWindow && loadedWindows.has(frame.contentWindow)) {
        setTimeout(() => w.classList.add('is-sdk-ready'), 900);
      }
    }
  };

  window.addEventListener('message', e => {
    if (e.origin === 'https://apply.devfolio.co' && e.data?.type === 'BUTTON_IFRAME_LOADED' && e.source) {
      loadedWindows.add(e.source);
      tryReveal();
    }
  });

  if (!isLocal) {
    fetch('https://api.devfolio.co/api/hackathons/peakhacks-2027', { mode: 'cors' })
      .then(() => { hostAllowed = true; tryReveal(); })
      .catch(() => { hostAllowed = false; });
  }
}

// The guestbook opens the visitor's email app (AGENTS.md "Guestbook").
function messageForm(panel, email) {
  if (!email) { panel.innerHTML = `<p class="pv-muted">Use the Register tab to reach the organisers.</p>`; return; }
  panel.innerHTML = `
    <form class="signup pv-msg">
      <input name="name" maxlength="80" required placeholder="Your name" aria-label="Your name" autocomplete="name">
      <input name="email" type="email" maxlength="120" required placeholder="Your email" aria-label="Your email" autocomplete="email">
      <textarea name="message" rows="5" maxlength="1500" required placeholder="Your message" aria-label="Your message"></textarea>
      <div class="mailbox-foot"><button class="pv-btn pv-btn-fire" type="submit"><span>Send message</span><b aria-hidden="true">→</b></button></div>
    </form>`;
  panel.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const subject = `PeakHacks: message from ${f.get('name')}`;
    const body = `${f.get('message')}\n\n${f.get('name')} <${f.get('email')}>`;
    location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
