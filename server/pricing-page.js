// ============================================================
// Pricing page — rendered from the SAME rate data the chatbot and
// PDFs use (server/pricing.js). Change a number in pricing.js and the
// web page, chat estimates, and PDF/email quotes all update together.
// ============================================================
import {
  MINIMUM,
  ROOM_RATES,
  CEILING_RATES,
  TRIM_RATES,
  CROWN_RATES,
  INTERIOR_DOOR_RATES,
  INTERIOR_FRENCH_DOOR_RATES,
  EXTERIOR_DOOR_BASE,
  EXTERIOR_FRENCH_DOOR,
  EXTERIOR_NATURAL_WOOD_DOOR,
  EXTERIOR_STAIN_ADDON,
  WINDOW_RATES,
  RAILING_RATES,
} from './pricing.js';
import { BUSINESS_LD_SCRIPT } from './business-schema.js';

const fmt = (n) => '$' + Number(n).toLocaleString('en-US');
const money = (low, high) => (low === high ? fmt(low) : fmt(low) + '–' + fmt(high));

// Min low / max high across any nested structure of [low, high] pairs.
function spanOf(x) {
  if (Array.isArray(x)) return [x[0], x[1]];
  let lo = Infinity, hi = -Infinity;
  for (const k in x) {
    const [l, h] = spanOf(x[k]);
    if (l < lo) lo = l;
    if (h > hi) hi = h;
  }
  return [lo, hi];
}
const span = (x) => money(...spanOf(x));

export function renderPricingPage() {
  const roomR = span(ROOM_RATES);
  const idoorR = span(INTERIOR_DOOR_RATES);
  const ifrenchR = span(INTERIOR_FRENCH_DOOR_RATES);
  const edoorR = span(EXTERIOR_DOOR_BASE);
  const efrenchR = money(...EXTERIOR_FRENCH_DOOR);
  const enaturalR = money(...EXTERIOR_NATURAL_WOOD_DOOR);
  const edoubleR = money(EXTERIOR_NATURAL_WOOD_DOOR[0] * 2, EXTERIOR_NATURAL_WOOD_DOOR[1] * 2);
  const estainR = '$' + EXTERIOR_STAIN_ADDON;
  const minR = fmt(MINIMUM);

  // Room matrix rows from ROOM_RATES
  const matrixRows = ['small', 'medium', 'large']
    .map((size) => {
      const r = ROOM_RATES[size];
      const name = size.charAt(0).toUpperCase() + size.slice(1);
      return `<tr><td>${name}</td>` +
        `<td class="money">${money(r.good[0], r.good[1])}</td>` +
        `<td class="money">${money(r.fair[0], r.fair[1])}</td>` +
        `<td class="money">${money(r.bad[0], r.bad[1])}</td></tr>`;
    })
    .join('\n          ');

  // Summary "starting ranges" table rows
  const summary = [
    ['Interior room painting', roomR],
    ['Ceiling add-on', span(CEILING_RATES)],
    ['Trim &amp; baseboard add-on', span(TRIM_RATES)],
    ['Crown molding add-on', span(CROWN_RATES)],
    ['Window trim &amp; woodwork', span(WINDOW_RATES) + ' / window'],
    ['Interior door restoration', idoorR + ' / door'],
    ['Interior French door', ifrenchR + ' / door'],
    ['Front / exterior door restoration', edoorR + ' / door'],
    ['Front / exterior French door', efrenchR + ' / door'],
    ['Natural-wood exterior door (strip, sand, 3 clear coats)', enaturalR + ' / door'],
    ['Stain under the clear coat', '+' + estainR + ' / door'],
    ['Banister / railing', span(RAILING_RATES)],
    ['Larger drywall repairs', '$75–$400'],
  ]
    .map(([svc, range]) => `<tr><td class="svc">${svc}</td><td class="range">${range}</td></tr>`)
    .join('\n          ');

  const faq = [
    {
      q: 'How much does it cost to paint a bedroom in Orlando?',
      a: `Most bedrooms are medium rooms, so they run ${money(ROOM_RATES.medium.good[0], ROOM_RATES.medium.good[1])} in good condition, ${money(ROOM_RATES.medium.fair[0], ROOM_RATES.medium.fair[1])} with some patching and prep, and ${money(ROOM_RATES.medium.bad[0], ROOM_RATES.medium.bad[1])} when significant repair is needed. Ceiling, trim, and crown molding are priced on top. For an exact number, tell our chat estimator the room size and condition.`,
    },
    {
      q: 'How much does it cost to paint a front door in Orlando?',
      a: `Front door refinishing runs ${edoorR} per door (French/glass-panel front doors ${efrenchR}). That covers full restoration — surface repair, peeling-paint prep, priming, and two coats of durable alkyd enamel — across two visits so the enamel can cure overnight between coats. Oversized doors and doors with a sidelight sit toward the top of the range.`,
    },
    {
      q: 'How much does it cost to restore an interior door?',
      a: `Interior door restoration is ${idoorR} per door, depending on condition. Light scuffs are toward the lower end; scratches and chips that need filling and priming fall in the middle; peeling or gouged doors that need real repair land at the upper end. Interior French doors run ${ifrenchR}.`,
    },
    {
      q: 'What is the minimum project charge?',
      a: `Every job carries a ${minR} minimum, whatever the line items add up to. It keeps small, detail-heavy jobs — a single door, a quick trim touch-up — worth doing right.`,
    },
  ];

  const faqHtml = faq
    .map((f) => `<h3>${f.q}</h3>\n    <p>${f.a}</p>`)
    .join('\n\n    ');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q.replace(/&amp;/g, '&'),
      acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/&amp;/g, '&').replace(/–/g, '-') },
    })),
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-B4MTKS754B"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-B4MTKS754B');
</script>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" href="/favicon.png">
<title>Painting &amp; Door Restoration Pricing in Orlando — Specialty Home Painting</title>
<meta name="description" content="Interior painting pricing by room size and condition, door restoration cost, and front door refinishing cost in Orlando, FL. Bedrooms from ${money(ROOM_RATES.medium.good[0], ROOM_RATES.medium.good[1])}, interior doors ${idoorR}, front/exterior doors ${edoorR}, minimum project ${minR}.">
<link rel="canonical" href="https://specialtyhomepainting.com/pricing">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --cream: #F7F4EF; --warm-white: #FDFCFA; --charcoal: #1C1C1A; --mid: #6B6860;
    --light: #B8B4AC; --accent: #2A5C3F; --accent-light: #EAF2ED;
    --border: rgba(28,28,26,0.10); --serif: 'DM Serif Display', Georgia, serif; --sans: 'DM Sans', sans-serif;
  }
  html { scroll-behavior: smooth; }
  body { font-family: var(--sans); background: var(--warm-white); color: var(--charcoal); font-size: 16px; line-height: 1.6; -webkit-font-smoothing: antialiased; }
  a:focus-visible, button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 4px; }
  nav { position: sticky; top: 0; z-index: 100; background: rgba(253,252,250,0.92); backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); padding: 0 2rem; display: flex; align-items: center; justify-content: space-between; height: 60px; }
  .nav-brand { display: flex; align-items: center; gap: 10px; font-family: var(--serif); font-size: 18px; color: var(--charcoal); text-decoration: none; }
  .nav-brand img { height: 34px; width: 34px; display: block; }
  .footer-logo { height: 68px; width: auto; display: block; }
  .footer-meta { text-align: right; }
  .nav-links { display: flex; align-items: center; gap: 2rem; list-style: none; }
  .nav-links a { font-size: 13px; color: var(--mid); text-decoration: none; transition: color 0.2s; }
  .nav-links a:hover { color: var(--charcoal); }
  .nav-links a.current { color: var(--charcoal); }
  .nav-cta { background: var(--accent) !important; color: #fff !important; padding: 8px 20px; border-radius: 100px; font-size: 13px !important; font-weight: 500 !important; }
  .nav-toggle { display: none; background: none; border: 0; cursor: pointer; padding: 6px; margin: -6px; color: var(--charcoal); }
  .nav-toggle svg { width: 24px; height: 24px; display: block; }
  .page-head { max-width: 820px; margin: 0 auto; padding: 5rem 2rem 2.5rem; }
  .page-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase; color: var(--accent); margin-bottom: 1.25rem; }
  .page-eyebrow::before { content: ''; display: inline-block; width: 24px; height: 1px; background: var(--accent); }
  .page-head h1 { font-family: var(--serif); font-size: clamp(32px, 5vw, 50px); line-height: 1.1; letter-spacing: -0.02em; margin-bottom: 1.25rem; }
  .page-head .lead { font-size: 17px; color: var(--charcoal); font-weight: 300; line-height: 1.75; max-width: 640px; }
  .divider { border: none; border-top: 1px solid var(--border); margin: 0 2rem; }
  main { max-width: 820px; margin: 0 auto; padding: 0 2rem 4rem; }
  section { padding: 3rem 0; border-bottom: 1px solid var(--border); }
  section:last-of-type { border-bottom: none; }
  .sec-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: var(--accent); font-weight: 500; margin-bottom: 0.85rem; }
  main h2 { font-family: var(--serif); font-size: clamp(24px, 3.2vw, 32px); line-height: 1.2; letter-spacing: -0.015em; margin-bottom: 1.25rem; }
  main h3 { font-family: var(--serif); font-size: 21px; line-height: 1.3; margin: 0 0 0.75rem; }
  main p { font-size: 16px; color: var(--mid); line-height: 1.8; font-weight: 300; margin-bottom: 1.1rem; }
  main p:last-child { margin-bottom: 0; }
  main strong { font-weight: 500; color: var(--charcoal); }
  .price-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 14px; }
  table.prices, table.matrix { width: 100%; border-collapse: collapse; min-width: 460px; }
  table.prices th, table.prices td, table.matrix th, table.matrix td { text-align: left; padding: 14px 20px; border-bottom: 1px solid var(--border); font-size: 15px; }
  table.prices thead th, table.matrix thead th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--mid); font-weight: 500; background: var(--cream); }
  table.prices tbody tr:last-child td, table.matrix tbody tr:last-child td { border-bottom: none; }
  table.prices td.svc { color: var(--charcoal); font-weight: 400; }
  table.prices td.range { text-align: right; white-space: nowrap; font-weight: 500; color: var(--accent); }
  table.matrix th, table.matrix td { text-align: right; white-space: nowrap; }
  table.matrix th:first-child, table.matrix td:first-child { text-align: left; color: var(--charcoal); }
  table.matrix td.money { color: var(--accent); font-weight: 500; }
  .table-note { font-size: 13px; color: var(--light); font-weight: 300; margin-top: 0.9rem; }
  .bridge { margin-top: 1.25rem; font-size: 15px; }
  .bridge a { color: var(--accent); font-weight: 500; text-decoration: none; }
  .bridge a:hover { text-decoration: underline; }
  .callout { border: 1px solid var(--border); border-left: 3px solid var(--accent); background: var(--accent-light); border-radius: 0 16px 16px 0; padding: 1.6rem 1.75rem; }
  .callout .big { font-family: var(--serif); font-size: 24px; color: var(--accent); margin-bottom: 0.5rem; }
  .callout p { color: var(--charcoal); margin: 0; }
  .highlight { border: 1px solid var(--border); border-left: 3px solid var(--accent); background: var(--accent-light); border-radius: 0 16px 16px 0; padding: 2rem 2rem 1.75rem; }
  .highlight .price-line { font-family: var(--serif); font-size: 26px; color: var(--accent); margin-bottom: 1rem; }
  .highlight p { color: var(--charcoal); }
  .highlight .visit-note { font-size: 15px; color: var(--mid); border-top: 1px solid var(--border); padding-top: 1.1rem; margin-top: 1.1rem; margin-bottom: 0; }
  .tiers { list-style: none; margin: 1.25rem 0 0; padding: 0; display: grid; gap: 0.75rem; }
  .tiers li { display: flex; gap: 12px; align-items: baseline; font-size: 15px; color: var(--mid); font-weight: 300; }
  .tiers .lvl { flex: 0 0 auto; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 500; color: var(--accent); min-width: 92px; }
  .faq h3 { margin-top: 2rem; }
  .faq h3:first-of-type { margin-top: 0; }
  .cta { background: var(--cream); border-top: 1px solid var(--border); padding: 4rem 2rem; text-align: center; }
  .cta h2 { font-family: var(--serif); font-size: clamp(26px, 3.5vw, 36px); letter-spacing: -0.02em; margin-bottom: 0.75rem; }
  .cta p { font-size: 15px; color: var(--mid); font-weight: 300; margin-bottom: 2rem; }
  .btn-primary { background: var(--charcoal); color: #fff; padding: 14px 28px; border-radius: 100px; font-size: 14px; font-weight: 500; text-decoration: none; transition: background 0.2s; display: inline-block; }
  .btn-primary:hover { background: var(--accent); }
  footer { padding: 1.5rem 2rem; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; max-width: 1100px; margin: 0 auto; }
  footer p { font-size: 12px; color: var(--light); }
  @media (max-width: 768px) {
    .nav-toggle { display: block; }
    .nav-links {
      display: none; position: absolute; top: 60px; left: 0; right: 0;
      flex-direction: column; align-items: stretch; gap: 0;
      background: var(--warm-white); border-bottom: 1px solid var(--border);
      padding: 6px 1.5rem 14px; box-shadow: 0 8px 20px rgba(0,0,0,0.06);
    }
    nav.nav-open .nav-links { display: flex; }
    .nav-links li { width: 100%; }
    .nav-links a { display: block; padding: 12px 2px; font-size: 15px; border-bottom: 1px solid var(--border); }
    .nav-links li:last-child a { border-bottom: 0; }
    .nav-cta { display: inline-block; margin-top: 10px; text-align: center; }
    .page-head { padding: 3rem 1.5rem 2rem; }
    main { padding: 0 1.5rem 3rem; }
    .cta { padding: 3rem 1.5rem; }
    .tiers li { flex-direction: column; gap: 2px; }
  }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } * { transition: none !important; animation: none !important; } }
</style>
</head>
<body>

<nav>
  <a href="/index.html" class="nav-brand"><img src="/favicon.png" alt="Specialty Home Painting logo">Specialty Home Painting</a>
  <button class="nav-toggle" aria-label="Menu" aria-expanded="false">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
  </button>
  <ul class="nav-links">
    <li><a href="/index.html#services">Services</a></li>
    <li><a href="/pricing" class="current">Pricing</a></li>
    <li><a href="/faqs">FAQ</a></li>
    <li><a href="/index.html#gallery">Gallery</a></li>
    <li><a href="/lessons.html">Lessons</a></li>
    <li><a href="/index.html#process">Process</a></li>
    <li><a href="/index.html#property-managers">Property Managers</a></li>
    <li><a href="/index.html#contact" class="nav-cta">Get a free estimate</a></li>
  </ul>
</nav>

<header class="page-head">
  <div class="page-eyebrow">Pricing</div>
  <h1>Painting &amp; Door Restoration Pricing in Orlando</h1>
  <p class="lead">Most projects are priced by <strong>size, condition, and the amount of preparation required</strong>. Because I specialize in repair and detailed finish work, two rooms or doors that look similar can need very different amounts of prep — so these are honest ranges, not flat rates.</p>
</header>

<hr class="divider">

<main>

  <!-- ROOM MATRIX -->
  <section>
    <div class="sec-label">Interior painting</div>
    <h2>Interior room painting — by size &amp; condition</h2>
    <p>Per room, before any add-ons. &ldquo;Significant prep&rdquo; means real repair — filling, sanding, and feathering damaged areas into the wall before priming.</p>
    <div class="price-table-wrap">
      <table class="matrix">
        <thead>
          <tr><th>Room</th><th>Good condition</th><th>Fair condition</th><th>Significant prep</th></tr>
        </thead>
        <tbody>
          ${matrixRows}
        </tbody>
      </table>
    </div>
    <p class="table-note">Bedrooms are typically treated as medium rooms unless measurements indicate otherwise. Ceiling, trim, and crown molding are priced on top.</p>
    <p class="bridge">Want a number for your exact room? <a href="/index.html#contact">Tell our chat estimator the size and condition &rarr;</a></p>
  </section>

  <!-- STARTING RANGES -->
  <section>
    <div class="sec-label">Starting ranges</div>
    <h2>Everything, at a glance</h2>
    <p>Where your project lands depends on the surface, the condition, and how much repair and preparation it needs before any paint goes on.</p>
    <div class="price-table-wrap">
      <table class="prices">
        <thead>
          <tr><th>Service</th><th style="text-align:right;">Typical range</th></tr>
        </thead>
        <tbody>
          ${summary}
        </tbody>
      </table>
    </div>
    <p class="table-note">Minor drywall patches are included in the room price. Damage larger than about an inch is quoted separately after a quick photo review.</p>
  </section>

  <!-- MINIMUM CALLOUT -->
  <section>
    <div class="sec-label">Good to know</div>
    <div class="callout">
      <div class="big">${minR} minimum project charge</div>
      <p>Every project carries a ${minR} minimum, no matter how the individual line items add up. It keeps small, detail-heavy jobs worth doing right — and means there are no surprises when a single small item is priced.</p>
    </div>
  </section>

  <!-- FRONT DOOR EMPHASIS -->
  <section>
    <div class="sec-label">Signature service</div>
    <h2>Front &amp; exterior door restoration</h2>
    <div class="highlight">
      <div class="price-line">${edoorR} per door</div>
      <p>A restoration and refinishing service — not simply a repaint. Pricing includes preparation, repair of minor surface damage, peeling-paint prep, priming, and two coats of alkyd enamel. Oversized doors, or doors with a sidelight, are generally toward the upper end. French / glass-panel front doors run ${efrenchR} for the detailed pane-by-pane work.</p>
      <p class="visit-note"><strong>Two visits are required</strong> because the enamel needs an overnight cure between coats. The return visit to rehang the door and reinstall the hardware is included in the price.</p>
    </div>
    <div class="highlight" style="margin-top:1.25rem">
      <div class="price-line">${enaturalR} per door &mdash; natural &amp; stained wood</div>
      <p>For wood entry doors with a stained or clear finish that has faded, peeled, or turned gray. The old finish is stripped to bare wood on-site (the door stays hung and locks every night), the wood is cleaned and sanded in several stages, and three coats of marine-grade, UV-blocking clear spar urethane are built up and sanded between coats. Simple fixes are included; more damage lands toward the top of the range. <strong>A double entry door with glass panes runs ${edoubleR}.</strong> Want stain under the clear coat? Add ${estainR} per door. <a href="/door-restoration.html">See the six-stage process and before &amp; after photos</a>.</p>
    </div>
  </section>

  <!-- INTERIOR DOORS -->
  <section>
    <div class="sec-label">Interior doors</div>
    <h2>Interior door restoration — ${idoorR} per door</h2>
    <p>Interior door pricing depends on condition. The more repair and preparation a door needs before refinishing, the higher it lands in the range (French doors run ${ifrenchR}):</p>
    <ul class="tiers">
      <li><span class="lvl">Lower end</span><span>Light scuffs — scuff-sand and two fresh coats.</span></li>
      <li><span class="lvl">Middle</span><span>Scratches and chips that need filling, sanding, and priming first.</span></li>
      <li><span class="lvl">Upper end</span><span>Peeling, gouges, or actual repair before any finish goes on.</span></li>
    </ul>
  </section>

  <!-- PAYMENT -->
  <section>
    <div class="sec-label">Deposit &amp; payment</div>
    <h2>Simple payment schedule</h2>
    <p>A deposit reserves your spot on the calendar. For most jobs it&rsquo;s:</p>
    <ul class="tiers">
      <li><span class="lvl">30% deposit</span><span>Due to schedule the work. Covers materials and secures your date.</span></li>
      <li><span class="lvl">70% balance</span><span>Due once the job is complete and you&rsquo;re satisfied.</span></li>
    </ul>
    <p>Exact terms are confirmed with your written estimate.</p>
  </section>

  <!-- FAQ -->
  <section class="faq">
    <div class="sec-label">Common questions</div>
    <h2>Pricing questions, answered</h2>

    ${faqHtml}
  </section>

</main>

<div class="cta">
  <h2>Want a number for your specific project?</h2>
  <p>Free estimate, no obligation. Serving Orlando and surrounding areas.</p>
  <a href="/index.html#contact" class="btn-primary">Get a free estimate</a>
</div>

<footer>
  <img src="/logo.png" alt="Specialty Home Painting" class="footer-logo">
  <div class="footer-meta">
    <p>© 2025 Specialty Home Painting — Orlando, FL</p>
    <p>Licensed &amp; insured · Registered Florida business</p>
  </div>
</footer>

${BUSINESS_LD_SCRIPT}
<script type="application/ld+json">
${jsonLd}
</script>

<script>
(function () {
  var nav = document.querySelector('nav');
  if (!nav) return;
  var t = nav.querySelector('.nav-toggle');
  if (t) t.addEventListener('click', function () {
    var open = nav.classList.toggle('nav-open');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('nav-open');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
  });
})();
</script>
</body>
</html>`;
}
