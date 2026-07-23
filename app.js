/* ============================================================
   GG-delity demo app
   - SPA router using History API  -> triggers Amplitude
     autocapture "Page Viewed" on every route change
   - Custom business events via amplitude.track(...)
   - Network calls to demo networkTracking autocapture
   - Live "Amplitude Event Console" fed by an SDK plugin so
     EVERY event (autocapture + custom) is shown on screen
   ============================================================ */

(function () {
  "use strict";

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const el = (id) => document.getElementById(id);

  /* Safe wrapper around amplitude.track */
  function track(name, props) {
    try {
      window.amplitude && window.amplitude.track(name, props || {});
    } catch (e) {
      console.warn("amplitude track failed", e);
    }
  }

  /* ============================================================
     LIVE AMPLITUDE EVENT CONSOLE (fed by an SDK plugin)
     ============================================================ */
  let eventCount = 0;

  function highlightProps(obj) {
    if (!obj || typeof obj !== "object" || !Object.keys(obj).length) return "";
    const lines = Object.entries(obj).map(([k, v]) => {
      let val = v;
      if (typeof v === "object") val = JSON.stringify(v);
      if (typeof val === "string" && val.length > 80) val = val.slice(0, 80) + "…";
      return `<span class="k">${escapeHtml(k)}</span>: <span class="v">${escapeHtml(String(val))}</span>`;
    });
    return lines.join("\n");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderConsoleEvent(event) {
    const feed = el("ampFeed");
    if (!feed) return;
    const empty = feed.querySelector(".amp-empty");
    if (empty) empty.remove();

    const isAuto = /^\[Amplitude\]/.test(event.event_type || "");
    const props = { ...(event.event_properties || {}) };
    // surface a couple of useful enrichment fields when present
    const extra = {};
    if (event.event_properties && event.event_properties["[Amplitude] Page Path"]) {
      // already inside props
    }

    const node = document.createElement("div");
    node.className = "amp-event " + (isAuto ? "autocap" : "custom");
    node.innerHTML =
      `<div class="ae-top">
         <span class="ae-name">${escapeHtml(event.event_type)}</span>
         <span class="ae-badge">${isAuto ? "autocapture" : "custom"}</span>
       </div>
       <div class="ae-time">${new Date().toLocaleTimeString()}</div>` +
      (Object.keys(props).length
        ? `<pre class="ae-props">${highlightProps(props)}</pre>`
        : "");

    feed.insertBefore(node, feed.firstChild);
    while (feed.children.length > 60) feed.removeChild(feed.lastChild);

    eventCount++;
    const c = el("ampCount");
    if (c) c.textContent = eventCount;
  }

  function registerConsolePlugin() {
    if (!window.amplitude || !window.amplitude.add) {
      // snippet still loading — retry shortly
      return setTimeout(registerConsolePlugin, 120);
    }
    window.amplitude.add({
      name: "gg-delity-event-console",
      type: "enrichment",
      setup: async function () {},
      execute: async function (event) {
        try { renderConsoleEvent(event); } catch (e) { /* noop */ }
        return event; // pass through untouched
      },
    });
  }

  /* Console UI toggles */
  function wireConsoleUI() {
    const box = el("ampConsole");
    const head = box.querySelector(".amp-console-head");
    const toggleBtn = el("ampToggle");
    const clearBtn = el("ampClear");

    function toggle() {
      box.classList.toggle("collapsed");
      toggleBtn.innerHTML = box.classList.contains("collapsed") ? "&#9650;" : "&#9660;";
    }
    head.addEventListener("click", (e) => {
      if (e.target.closest("button") && e.target.id !== "ampToggle") return;
      toggle();
    });
    clearBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      el("ampFeed").innerHTML = '<div class="amp-empty">Cleared. Interact to stream new events.</div>';
      eventCount = 0;
      el("ampCount").textContent = "0";
    });
    // start expanded for the demo
    box.classList.remove("collapsed");
    toggleBtn.innerHTML = "&#9660;";
  }

  /* ============================================================
     DEMO DATA
     ============================================================ */
  const FUNDS = [
    { name: "GG Global Equity Index Fund", cat: "Global · Equity", isin: "GB00B0001A1", ret: 12.4, risk: "Medium", ocf: 0.12 },
    { name: "GG UK Select Growth", cat: "UK · Equity", isin: "GB00B0002B2", ret: 8.9, risk: "Medium", ocf: 0.35 },
    { name: "GG Sustainable World", cat: "Global · ESG", isin: "GB00B0003C3", ret: 15.1, risk: "High", ocf: 0.28 },
    { name: "GG Corporate Bond", cat: "Fixed Income", isin: "GB00B0004D4", ret: 3.2, risk: "Low", ocf: 0.20 },
    { name: "GG Technology Leaders", cat: "Sector · Tech", isin: "GB00B0005E5", ret: 21.7, risk: "High", ocf: 0.45 },
    { name: "GG Cash & Short-Term", cat: "Money Market", isin: "GB00B0006F6", ret: 4.6, risk: "Low", ocf: 0.08 },
    { name: "GG Emerging Markets", cat: "Global · Equity", isin: "GB00B0007G7", ret: -2.3, risk: "High", ocf: 0.40 },
    { name: "GG Balanced Multi-Asset", cat: "Multi-Asset", isin: "GB00B0008H8", ret: 6.8, risk: "Medium", ocf: 0.22 },
  ];

  /* ============================================================
     VIEW TEMPLATES
     ============================================================ */
  const views = {
    home: () => `
      <section class="hero">
        <div class="container hero-inner">
          <div class="hero-copy">
            <h1>Don't just invest.<br>Be invested.</h1>
            <p>With over 50 years' experience, we know the difference. One is about today, the other is about the future you're building.</p>
            <div class="hero-ctas">
              <a class="btn btn-green btn-lg" href="/isa" data-route="isa" data-cta="Invest in an ISA">Invest in an ISA</a>
              <a class="btn btn-outline-white btn-lg" href="/pensions" data-route="pensions" data-cta="Invest in a SIPP">Invest in a SIPP</a>
            </div>
          </div>
          <div class="hero-visual"><div class="hero-cut"></div></div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head"><h2>Why GG-delity?</h2></div>
          <div class="why-grid">
            <div class="why-item"><div class="why-ico">&#128101;</div><h3>1.7 million customers</h3><p>Our customers trust us with over &pound;40 billion of investments, supported by UK &amp; Ireland-based teams.</p></div>
            <div class="why-item"><div class="why-ico">&#127942;</div><h3>Over 50 years' experience</h3><p>We've helped people invest with confidence and build a more secure financial future since 1969.</p></div>
            <div class="why-item"><div class="why-ico">&#11088;</div><h3>Independently recognised</h3><p>A Which? Recommended Provider for Self-Invested Personal Pensions six years in a row.</p></div>
          </div>
        </div>
      </section>

      <section class="section soft">
        <div class="container">
          <div class="card-grid">
            <div class="card"><span class="tag">Tax-efficient</span><h4>Stocks and Shares ISA</h4><p>Make your money work harder, free from UK tax on growth. Invest up to &pound;20,000 a year.</p><a class="btn btn-green" href="/open?product=isa" data-route="open" data-cta="Open an ISA">Open an ISA</a></div>
            <div class="card"><span class="tag">Retirement</span><h4>Start saving in a SIPP</h4><p>Take charge of your retirement savings with our Which? Recommended SIPP.</p><a class="btn btn-green" href="/open?product=sipp" data-route="open" data-cta="Open a SIPP">Open a SIPP</a></div>
            <div class="card"><span class="tag">For children</span><h4>Invest for a child</h4><p>Give them a strong start &mdash; with no service fee on our Junior ISA or Junior SIPP.</p><a class="btn btn-green" href="/open?product=junior" data-route="open" data-cta="Open a junior account">Open a junior account</a></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="freya">
            <div>
              <span class="eyebrow" style="color:#bfe3f5">AI-powered guide</span>
              <h2>Ask Greya</h2>
              <p>Greya provides instant answers to your general investing questions, helps you understand our products, and supports you as you manage your accounts.</p>
            </div>
            <button class="btn btn-green btn-lg" id="freyaOpenBig">Chat with Greya</button>
          </div>
        </div>
      </section>

      <section class="section soft">
        <div class="container">
          <div class="section-head"><h2>Helping you choose investments</h2><p>Not a personal recommendation. Make sure any fund is suitable for your circumstances.</p></div>
          <div class="tool-grid">
            <div class="tool"><div class="tool-name">Navigator</div><h4>Explore some ideas</h4><p>Tell us what matters to you and we'll show you funds to consider.</p><a href="/finder" data-route="finder" data-cta="Get ideas">Get ideas &rarr;</a></div>
            <div class="tool"><div class="tool-name">Select 50</div><h4>Browse expert picks</h4><p>View a shortlist of funds chosen by investment experts.</p><a href="/finder" data-route="finder" data-cta="See Select 50">See Select 50 &rarr;</a></div>
            <div class="tool"><div class="tool-name">Investment Finder</div><h4>Search the full range</h4><p>Filter and compare from thousands of investments to find what you're looking for.</p><a href="/finder" data-route="finder" data-cta="Search investments">Search investments &rarr;</a></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head"><h2>Markets &amp; insights</h2></div>
          <div class="insight-grid">
            <article class="insight" data-article="Top 10 best-selling Junior ISA funds of 2026" data-cat="Funds"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">Funds</div><h4>Top 10 best-selling Junior ISA funds of 2026</h4><div class="insight-meta">Jemma Slingo · 23 Jul 2026</div></div></article>
            <article class="insight" data-article="Where next for interest rates?" data-cat="UK"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">UK</div><h4>Where next for interest rates?</h4><div class="insight-meta">Ed Monk · 23 Jul 2026</div></div></article>
            <article class="insight" data-article="What can we expect in the Autumn Budget?" data-cat="Personal finance"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">Personal finance</div><h4>What can we expect in the Autumn Budget?</h4><div class="insight-meta">Jemma Slingo · 21 Jul 2026</div></div></article>
          </div>
        </div>
      </section>
    `,

    isa: () => productPage({
      crumb: "Investment accounts", title: "Stocks and Shares ISA",
      intro: "Make your money work harder, free from UK tax on growth. Invest up to £20,000 this tax year.",
      product: "isa", stat: "£20,000", statLabel: "annual ISA allowance",
      bullets: ["No UK tax on growth or income", "Invest in funds, shares, ETFs & investment trusts", "Flexible — withdraw and replace in the same tax year", "Low, transparent service fee of 0.35%"],
    }),

    pensions: () => productPage({
      crumb: "Pensions & retirement", title: "Self-Invested Personal Pension (SIPP)",
      intro: "Take charge of your retirement savings with our Which? Recommended SIPP and benefit from tax relief.",
      product: "sipp", stat: "25%", statLabel: "basic-rate tax relief top-up",
      bullets: ["Government tax relief on contributions", "Wide investment choice", "Consolidate old pensions in one place", "Flexible drawdown from age 55 (57 from 2028)"],
    }),

    funds: () => productPage({
      crumb: "Funds", title: "Funds",
      intro: "Choose from over 3,000 funds, or start with expert-selected shortlists like Select 50.",
      product: "isa", stat: "3,000+", statLabel: "funds available",
      bullets: ["Select 50 — expert-chosen shortlist", "Navigator — diversified fund ideas", "Detailed factsheets & performance data", "Search and compare in Investment Finder"],
    }),

    shares: () => productPage({
      crumb: "Shares", title: "Shares & ETFs",
      intro: "Trade UK and international shares, ETFs and investment trusts from £1.50 per deal in a regular savings plan.",
      product: "isa", stat: "2,000+", statLabel: "shares to trade",
      bullets: ["UK & international share dealing", "Exchange-traded funds (ETFs)", "Investment trusts", "Real-time prices and charting tools"],
    }),

    advice: () => productPage({
      crumb: "Financial advice & support", title: "Financial advice & support",
      intro: "From guidance tools to regulated financial advice, we're here to help you make confident decisions.",
      product: "isa", stat: "1-to-1", statLabel: "advice available",
      bullets: ["Retirement advice", "Wealth management", "Investor Centre (London)", "Bereavement support"],
    }),

    finder: () => `
      <div class="page-hero">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-route="home">Home</a> / Investment Finder</div>
          <h1>Investment Finder</h1>
          <p>Search and compare from thousands of funds, shares and ETFs.</p>
        </div>
      </div>
      <section class="section"><div class="container">
        <form class="finder-bar" id="finderForm">
          <input type="text" id="finderQuery" placeholder="Search by name, sector or ISIN..." />
          <select id="finderRisk">
            <option value="">Any risk level</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
          <button class="btn btn-primary" type="submit">Search</button>
          <button class="btn btn-ghost" type="button" id="refreshPrices">Refresh live prices</button>
        </form>
        <div class="results" id="finderResults"></div>
      </div></section>
    `,

    open: () => `
      <div class="page-hero">
        <div class="container">
          <div class="breadcrumb"><a href="/" data-route="home">Home</a> / Open an account</div>
          <h1>Open an account</h1>
          <p>It takes around 5 minutes. You'll need your National Insurance number and debit card.</p>
        </div>
      </div>
      <section class="section"><div class="container">
        <div class="form-wrap">
          <div class="stepper" id="stepper">
            <div class="step" data-step="1">1 · Account</div>
            <div class="step" data-step="2">2 · Your details</div>
            <div class="step" data-step="3">3 · Fund it</div>
            <div class="step" data-step="4">4 · Done</div>
          </div>
          <div class="form-card" id="formCard"></div>
        </div>
      </div></section>
    `,

    insights: () => `
      <div class="page-hero"><div class="container">
        <div class="breadcrumb"><a href="/" data-route="home">Home</a> / Markets &amp; insights</div>
        <h1>Markets &amp; insights</h1>
        <p>Expert views on markets, funds and personal finance.</p>
      </div></div>
      <section class="section"><div class="container">
        <div class="insight-grid">
          <article class="insight" data-article="Top 10 best-selling Junior ISA funds of 2026" data-cat="Funds"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">Funds</div><h4>Top 10 best-selling Junior ISA funds of 2026</h4><div class="insight-meta">Jemma Slingo · 23 Jul 2026</div></div></article>
          <article class="insight" data-article="Where next for interest rates?" data-cat="UK"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">UK</div><h4>Where next for interest rates?</h4><div class="insight-meta">Ed Monk · 23 Jul 2026</div></div></article>
          <article class="insight" data-article="What can we expect in the Autumn Budget?" data-cat="Personal finance"><div class="insight-img"></div><div class="insight-body"><div class="insight-cat">Personal finance</div><h4>What can we expect in the Autumn Budget?</h4><div class="insight-meta">Jemma Slingo · 21 Jul 2026</div></div></article>
        </div>
      </div></section>
    `,

    help: () => genericPage("Help & support", "How can we help?", "Search our help centre, contact us, or ask Greya for instant answers."),
    register: () => genericPage("Register", "Register for online access", "Set up your online account to manage your investments."),

    login: () => `
      <section class="auth-page"><div class="auth-wrap">
        <div class="auth-card">
          <div class="auth-brand"><span class="brand-mark">GG</span><span class="brand-word">GG-delity</span></div>
          <h1 class="auth-title">Log in to your account</h1>
          <div class="auth-error" id="loginError" hidden>Incorrect email or password. Please try again.</div>
          <form id="loginForm" novalidate>
            <div class="field"><label for="loginEmail">Email</label><input id="loginEmail" type="email" placeholder="alex@example.com" autocomplete="username" /></div>
            <div class="field"><label for="loginPass">Password</label><input id="loginPass" type="password" placeholder="••••••••" autocomplete="current-password" /></div>
            <div class="auth-row">
              <label class="remember"><input type="checkbox" id="loginRemember" /> Remember me</label>
              <a href="#" id="forgotLink">Forgot password?</a>
            </div>
            <button class="btn btn-green" type="submit" style="width:100%">Log in</button>
          </form>
          <p class="auth-alt">New to GG-delity?</p>
          <button class="btn btn-outline" id="toRegister" style="width:100%">Create an account</button>
          <p class="auth-hint">Demo: any email works. Use password <code>wrong</code> to trigger the error state.</p>
        </div>
      </div></section>
    `,

    verify: () => `
      <section class="auth-page"><div class="auth-wrap">
        <div class="auth-card">
          <div class="auth-brand"><span class="brand-mark">GG</span><span class="brand-word">GG-delity</span></div>
          <h1 class="auth-title">Two-step verification</h1>
          <p class="auth-sub" id="verifySub">Enter the 6-digit code we texted to your phone ending 7788.</p>
          <form id="verifyForm" novalidate>
            <div class="code-inputs" id="codeInputs">
              ${[0,1,2,3,4,5].map(i => `<input class="code-box" data-idx="${i}" inputmode="numeric" maxlength="1" aria-label="Digit ${i+1}" />`).join("")}
            </div>
            <a href="#" id="resendLink" class="resend">Resend code</a>
            <button class="btn btn-green" type="submit" style="width:100%">Verify &amp; continue</button>
          </form>
          <p class="auth-hint">Demo: enter any 6 digits.</p>
        </div>
      </div></section>
    `,

    portfolio: () => `
      <div class="page-hero portfolio-hero"><div class="container">
        <div class="breadcrumb">Logged in · GG-delity account</div>
        <h1>Welcome back, <span id="pfName">Alex</span></h1>
        <p>Here's how your investments are doing today.</p>
      </div></div>
      <section class="section"><div class="container">
        <div class="pf-grid">
          <div class="pf-summary">
            <div class="pf-label">Portfolio value</div>
            <div class="pf-value">£1,000,000.00</div>
            <div class="pf-change">+2.4% today · +£23,438.00</div>
            <a class="btn btn-outline-white" href="/finder" data-route="finder" data-cta="Portfolio Add investment">Add investment</a>
          </div>
          <div class="pf-holdings">
            <h3>Your holdings</h3>
            <div class="pf-row"><div><div class="pf-h-name">GG Global Equity Index</div><div class="pf-h-cat">Global · Equity</div></div><div class="pf-h-val">£512,340.18<span class="pos">+3.1%</span></div></div>
            <div class="pf-row"><div><div class="pf-h-name">GG Technology Leaders</div><div class="pf-h-cat">Sector · Tech</div></div><div class="pf-h-val">£330,120.02<span class="pos">+1.8%</span></div></div>
            <div class="pf-row"><div><div class="pf-h-name">GG Corporate Bond</div><div class="pf-h-cat">Fixed Income</div></div><div class="pf-h-val">£157,539.80<span class="neg">-0.3%</span></div></div>
          </div>
        </div>
      </div></section>
    `,
  };

  function productPage(o) {
    return `
      <div class="page-hero"><div class="container">
        <div class="breadcrumb"><a href="/" data-route="home">Home</a> / ${o.crumb}</div>
        <h1>${o.title}</h1>
        <p>${o.intro}</p>
        <div class="hero-ctas">
          <a class="btn btn-green btn-lg" href="/open?product=${o.product}" data-route="open" data-cta="Open ${o.title}">Open an account</a>
          <a class="btn btn-outline btn-lg" href="/finder" data-route="finder" data-cta="Explore investments">Explore investments</a>
        </div>
      </div></div>
      <section class="section"><div class="container">
        <div class="two-col">
          <div class="prose">
            <h2>Why choose our ${o.title}?</h2>
            <ul>${o.bullets.map((b) => `<li>${b}</li>`).join("")}</ul>
            <h2>How it works</h2>
            <ul>
              <li>Open your account online in around 5 minutes.</li>
              <li>Choose investments yourself or pick a ready-made option.</li>
              <li>Set up a lump sum or a regular savings plan from £25/month.</li>
            </ul>
            <p style="color:var(--grey);font-size:14px;margin-top:24px">The value of investments can go down as well as up, so you may get back less than you invest. Tax treatment depends on individual circumstances and may change.</p>
          </div>
          <div>
            <div class="side-card">
              <h4>Ready to start?</h4>
              <div class="stat">${o.stat}</div>
              <div style="color:var(--grey);font-size:14px">${o.statLabel}</div>
              <a class="btn btn-green" href="/open?product=${o.product}" data-route="open" data-cta="Side Open ${o.title}">Open an account</a>
              <a class="btn btn-ghost" href="/finder" data-route="finder" data-cta="Side Explore">Explore investments</a>
            </div>
          </div>
        </div>
      </div></section>
    `;
  }

  function genericPage(crumb, title, intro) {
    return `
      <div class="page-hero"><div class="container">
        <div class="breadcrumb"><a href="/" data-route="home">Home</a> / ${crumb}</div>
        <h1>${title}</h1>
        <p>${intro}</p>
      </div></div>
      <section class="section"><div class="container">
        <div class="card-grid">
          <div class="card"><h4>Getting started</h4><p>Everything you need to begin investing with confidence.</p><a class="btn btn-green" href="/open" data-route="open">Open an account</a></div>
          <div class="card"><h4>Ask Greya</h4><p>Instant answers to your general investing questions, any time.</p><button class="btn btn-outline" id="freyaOpenBig">Chat with Greya</button></div>
          <div class="card"><h4>Investment Finder</h4><p>Search and compare thousands of investments.</p><a class="btn btn-outline" href="/finder" data-route="finder">Search investments</a></div>
        </div>
      </div></section>
    `;
  }

  /* ============================================================
     ROUTER
     ============================================================ */
  const routeByPath = {
    "/": "home", "/isa": "isa", "/pensions": "pensions", "/funds": "funds",
    "/shares": "shares", "/advice": "advice", "/finder": "finder", "/open": "open",
    "/insights": "insights", "/help": "help", "/register": "register", "/login": "login",
    "/login/verify": "verify", "/portfolio": "portfolio",
  };

  function pathToView(path) {
    const clean = path.split("?")[0].replace(/\/+$/, "") || "/";
    return routeByPath[clean] || "home";
  }

  function render(path) {
    const viewName = pathToView(path);
    const app = el("app");
    app.innerHTML = (views[viewName] || views.home)();
    window.scrollTo(0, 0);
    setActiveNav(viewName);
    mountView(viewName);
  }

  function setActiveNav(viewName) {
    $$(".primary-nav a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("data-route") === viewName);
    });
  }

  /* Navigate via History API -> Amplitude autocapture "Page Viewed" fires on pushState */
  function navigate(path) {
    if (path !== location.pathname + location.search) {
      // pushState powers Amplitude's SPA "Page Viewed" autocapture.
      // Guard it so the app still works when opened directly via file:// (opaque origin).
      try {
        history.pushState({}, "", path);
      } catch (e) {
        currentPath = path; // fallback for file:// where pushState throws
      }
    }
    render(path);
  }
  let currentPath = null;

  window.addEventListener("popstate", () => render(location.pathname + location.search));

  /* Global click delegation for in-app links */
  document.addEventListener("click", (e) => {
    const routeLink = e.target.closest("[data-route]");
    if (routeLink) {
      e.preventDefault();
      const path = routeLink.getAttribute("href") || "/" + routeLink.getAttribute("data-route");
      // named event for specific nav actions (e.g. the grey-nav "Log in" button)
      const evName = routeLink.getAttribute("data-track-event");
      if (evName) {
        track(evName, { location: pathToView(location.pathname) });
      }
      // custom event for meaningful CTAs
      const cta = routeLink.getAttribute("data-cta");
      if (cta) {
        track("CTA Clicked", {
          cta_label: cta,
          destination: pathToView(path),
          location: pathToView(location.pathname),
        });
      }
      navigate(path);
      return;
    }

    // insight/article cards
    const article = e.target.closest("[data-article]");
    if (article) {
      track("Article Opened", {
        article_title: article.getAttribute("data-article"),
        category: article.getAttribute("data-cat"),
      });
      navigate("/insights");
      return;
    }

    // simulated download link (file downloads autocapture is OFF, so we send a custom one)
    const dl = e.target.closest("[data-download]");
    if (dl) {
      e.preventDefault();
      track("Document Downloaded", { file_name: dl.getAttribute("data-download"), file_type: "pdf" });
      return;
    }

    // Freya open buttons
    if (e.target.closest("#freyaOpenBig")) {
      openFreya();
    }
  });

  /* ============================================================
     VIEW-SPECIFIC BEHAVIOUR (mount hooks)
     ============================================================ */
  function mountView(viewName) {
    if (viewName === "finder") mountFinder();
    if (viewName === "open") mountOpenForm();
    if (viewName === "login") mountLogin();
    if (viewName === "verify") mountVerify();
    if (viewName === "portfolio") mountPortfolio();
    if (["isa", "pensions", "funds", "shares", "advice"].includes(viewName)) {
      track("Product Explored", { product: viewName });
    }
  }

  /* ---------- Investment Finder ---------- */
  function renderFundRows(list) {
    if (!list.length) return `<div class="loading">No investments match your search.</div>`;
    return list.map((f) => `
      <div class="fund-row" data-fund="${f.name}" data-isin="${f.isin}" data-cat="${f.cat}">
        <div>
          <div class="fund-name">${f.name}</div>
          <div class="fund-cat">${f.cat} · ${f.isin}</div>
        </div>
        <div class="fund-metric"><span>1yr return</span><strong class="${f.ret >= 0 ? "pos" : "neg"}">${f.ret >= 0 ? "+" : ""}${f.ret}%</strong></div>
        <div class="fund-metric"><span>Risk</span><strong>${f.risk}</strong></div>
        <div class="fund-metric"><span>OCF</span><strong>${f.ocf}%</strong></div>
      </div>`).join("");
  }

  function mountFinder() {
    const results = el("finderResults");
    results.innerHTML = renderFundRows(FUNDS);

    el("finderForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = el("finderQuery").value.trim();
      const risk = el("finderRisk").value;
      const filtered = FUNDS.filter((f) =>
        (!q || (f.name + f.cat + f.isin).toLowerCase().includes(q.toLowerCase())) &&
        (!risk || f.risk === risk)
      );
      results.innerHTML = `<div class="loading">Searching…</div>`;
      // real network request so networkTracking autocapture can observe it
      fetch("./data/funds.json?q=" + encodeURIComponent(q) + "&risk=" + encodeURIComponent(risk))
        .catch(() => {})
        .finally(() => {
          results.innerHTML = renderFundRows(filtered);
          track("Fund Searched", {
            query: q || "(empty)",
            risk_filter: risk || "any",
            results_count: filtered.length,
          });
        });
    });

    // "Refresh live prices" -> hits a pricing endpoint that errors,
    // guaranteeing a captured [Amplitude] Network Request event (default captures failures)
    el("refreshPrices").addEventListener("click", () => {
      const btn = el("refreshPrices");
      btn.textContent = "Refreshing…";
      fetch("https://api.gg-delity-demo.invalid/v1/prices/live")
        .catch(() => {})
        .finally(() => {
          btn.textContent = "Refresh live prices";
          track("Prices Refreshed", { source: "pricing-service", instruments: FUNDS.length });
        });
    });

    // fund selection
    results.addEventListener("click", (e) => {
      const row = e.target.closest(".fund-row");
      if (!row) return;
      track("Fund Selected", {
        fund_name: row.getAttribute("data-fund"),
        isin: row.getAttribute("data-isin"),
        fund_category: row.getAttribute("data-cat"),
      });
      row.style.borderColor = "var(--blue)";
    });
  }

  /* ---------- Open account multi-step form ---------- */
  function mountOpenForm() {
    const params = new URLSearchParams(location.search);
    const state = {
      step: 1,
      account_type: params.get("product") || "isa",
      funding_amount: null,
      funding_frequency: "lump-sum",
    };
    const labels = { isa: "Stocks and Shares ISA", sipp: "SIPP", junior: "Junior ISA" };

    track("Account Opening Started", { account_type: state.account_type });

    function setStepper() {
      $$("#stepper .step").forEach((s) => {
        const n = +s.getAttribute("data-step");
        s.classList.toggle("active", n === state.step);
        s.classList.toggle("done", n < state.step);
      });
    }

    function step1() {
      return `
        <h3>Choose your account</h3>
        <div class="acct-options">
          ${["isa", "sipp", "junior"].map((t) => `
            <label class="acct-option">
              <input type="radio" name="acct" value="${t}" ${state.account_type === t ? "checked" : ""}/>
              <span><span class="ao-title">${labels[t]}</span><br><span class="ao-desc">${t === "isa" ? "Tax-efficient investing up to £20,000/yr." : t === "sipp" ? "Retirement savings with tax relief." : "Invest for a child's future."}</span></span>
            </label>`).join("")}
        </div>
        <div class="form-actions"><span></span><button class="btn btn-primary" id="next1">Continue</button></div>`;
    }
    function step2() {
      return `
        <h3>Your details</h3>
        <div class="field-row">
          <div class="field"><label>First name</label><input id="fname" placeholder="Alex" /></div>
          <div class="field"><label>Last name</label><input id="lname" placeholder="Morgan" /></div>
        </div>
        <div class="field"><label>Email</label><input id="email" type="email" placeholder="alex@example.com" /></div>
        <div class="field"><label>National Insurance number</label><input id="nino" placeholder="QQ 12 34 56 C" /></div>
        <div class="form-actions"><button class="btn btn-ghost" id="back2">Back</button><button class="btn btn-primary" id="next2">Continue</button></div>`;
    }
    function step3() {
      return `
        <h3>Fund your account</h3>
        <div class="field"><label>How much would you like to invest?</label><input id="amount" type="number" min="25" placeholder="1000" /></div>
        <div class="field"><label>Frequency</label>
          <select id="freq"><option value="lump-sum">One-off lump sum</option><option value="monthly">Monthly regular savings</option></select>
        </div>
        <div class="form-actions"><button class="btn btn-ghost" id="back3">Back</button><button class="btn btn-green" id="submitAcct">Open my account</button></div>`;
    }
    function step4() {
      return `
        <div class="success-box">
          <div class="check">&#10003;</div>
          <h3>Your ${labels[state.account_type]} is open!</h3>
          <p style="color:var(--grey)">We've sent a confirmation to your email. You can now choose your investments.</p>
          <a class="btn btn-primary btn-lg" href="/finder" data-route="finder" data-cta="Post-signup explore">Choose investments</a>
        </div>`;
    }

    function draw() {
      const card = el("formCard");
      setStepper();
      if (state.step === 1) card.innerHTML = step1();
      if (state.step === 2) card.innerHTML = step2();
      if (state.step === 3) card.innerHTML = step3();
      if (state.step === 4) card.innerHTML = step4();
      wireStep();
    }

    function completeStep(n) {
      track("Account Opening Step Completed", { step: n, account_type: state.account_type });
    }

    function wireStep() {
      const card = el("formCard");
      if (state.step === 1) {
        card.addEventListener("change", (e) => {
          if (e.target.name === "acct") state.account_type = e.target.value;
        });
        el("next1").onclick = () => { completeStep(1); state.step = 2; draw(); };
      }
      if (state.step === 2) {
        el("back2").onclick = () => { state.step = 1; draw(); };
        el("next2").onclick = () => { completeStep(2); state.step = 3; draw(); };
      }
      if (state.step === 3) {
        el("back3").onclick = () => { state.step = 2; draw(); };
        el("submitAcct").onclick = () => {
          state.funding_amount = Number(el("amount").value) || 0;
          state.funding_frequency = el("freq").value;
          completeStep(3);
          track("Account Opened", {
            account_type: state.account_type,
            funding_amount: state.funding_amount,
            funding_frequency: state.funding_frequency,
            currency: "GBP",
          });
          // identify-style enrichment: set a user property
          try {
            const id = new window.amplitude.Identify().set("account_type", state.account_type);
            window.amplitude.identify(id);
          } catch (e) {}
          state.step = 4; draw();
        };
      }
    }

    draw();
  }

  /* ============================================================
     AUTHENTICATION (login → 2FA → portfolio)
     User is identified in Amplitude by a SHA-256 hash of their email,
     so no raw PII is ever sent as the user id.
     ============================================================ */
  const auth = { email: null, remember: false, loggedIn: false, loginAttempts: 0, startedTracked: false };

  async function sha256Hex(str) {
    const input = (str || "").trim().toLowerCase();
    // crypto.subtle needs a secure context (https or localhost). Fall back to a
    // simple non-cryptographic hash if unavailable (e.g. opened via file://).
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 5381;
    for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) >>> 0;
    return "fallback_" + h.toString(16);
  }

  function firstNameFromEmail(email) {
    if (!email) return "Alex";
    const local = email.split("@")[0].split(/[._-]/)[0];
    return local ? local.charAt(0).toUpperCase() + local.slice(1) : "Alex";
  }

  function mountLogin() {
    const form = el("loginForm");
    if (!form) return;

    const markStarted = () => {
      if (auth.startedTracked) return;
      auth.startedTracked = true;
      track("Login Started", { method: "password" });
    };
    el("loginEmail").addEventListener("focus", markStarted, { once: true });
    el("loginPass").addEventListener("focus", markStarted, { once: true });

    el("forgotLink").addEventListener("click", (e) => {
      e.preventDefault();
      track("Forgot Password Clicked", {});
    });
    el("toRegister").addEventListener("click", () => {
      track("Register Clicked", {});
      navigate("/register");
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = el("loginEmail").value.trim();
      const pass = el("loginPass").value;
      const remember = el("loginRemember").checked;
      auth.loginAttempts++;

      if (auth.loginAttempts > 1) {
        track("Login Retried", { attempt_count: auth.loginAttempts });
      }
      track("Login Submitted", { method: "password", remember_me: remember });

      const invalid = !email || pass.toLowerCase() === "wrong";
      if (invalid) {
        track("Login Failed", { reason: !email ? "missing_email" : "invalid_credentials", attempt_count: auth.loginAttempts });
        const err = el("loginError");
        if (err) err.hidden = false;
        return;
      }

      auth.email = email;
      auth.remember = remember;
      navigate("/login/verify");
    });
  }

  function mountVerify() {
    const form = el("verifyForm");
    if (!form) return;

    track("Two-Factor Prompted", { channel: "sms" });

    const boxes = $$(".code-box");
    boxes.forEach((box, i) => {
      box.addEventListener("input", () => {
        box.value = box.value.replace(/\D/g, "").slice(0, 1);
        if (box.value && boxes[i + 1]) boxes[i + 1].focus();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && boxes[i - 1]) boxes[i - 1].focus();
      });
    });
    if (boxes[0]) boxes[0].focus();

    el("resendLink").addEventListener("click", (e) => {
      e.preventDefault();
      track("Two-Factor Resent", { channel: "sms" });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = boxes.map((b) => b.value).join("");
      // Track + flush the anonymous batch BEFORE identifying, so the hashed
      // user id is attached from "Login Completed" onward (not this event).
      try {
        await window.amplitude.track("Two-Factor Submitted", { code_length: code.length }).promise;
        await window.amplitude.flush().promise;
      } catch (err) { /* noop */ }
      await completeLogin();
      navigate("/portfolio");
    });
  }

  async function completeLogin() {
    const email = auth.email || "demo@gg-delity.co.uk";
    const hashedId = await sha256Hex(email);
    try {
      window.amplitude.setUserId(hashedId);
      const id = new window.amplitude.Identify()
        .set("email_domain", email.split("@")[1] || "unknown")
        .set("auth_method", "password")
        .set("mfa_enabled", true);
      window.amplitude.identify(id);
    } catch (err) { /* noop */ }

    auth.loggedIn = true;
    updateHeaderAuth();
    // tracked AFTER setUserId so it's the first event attributed to the hashed-email identity
    track("Login Completed", { method: "password", mfa_used: true });
  }

  function mountPortfolio() {
    const name = el("pfName");
    if (name) name.textContent = firstNameFromEmail(auth.email);
    if (!auth.loggedIn) auth.loggedIn = true;
    updateHeaderAuth();
    // No custom event here — the /portfolio route change is captured by the
    // pageViews autocapture as "[Amplitude] Page Viewed".
  }

  function updateHeaderAuth() {
    const right = el("utilityRight");
    if (!right) return;
    if (auth.loggedIn) {
      right.innerHTML =
        `<a href="/portfolio" data-route="portfolio">My portfolio</a>` +
        `<span class="util-greet">Hi, ${firstNameFromEmail(auth.email)}</span>` +
        `<a href="#" id="logoutLink">Log out</a>`;
      const lo = el("logoutLink");
      if (lo) lo.addEventListener("click", (e) => { e.preventDefault(); logout(); });
    } else {
      right.innerHTML =
        `<a href="/help" data-route="help">Help &amp; support</a>` +
        `<a href="/register" data-route="register">Register</a>` +
        `<a href="/login" data-route="login" data-track-event="Login Clicked">Log in</a>`;
    }
  }

  function logout() {
    track("Logged Out", {});
    try { window.amplitude.reset(); } catch (e) { /* noop */ }
    auth.email = null; auth.loggedIn = false; auth.loginAttempts = 0; auth.startedTracked = false;
    updateHeaderAuth();
    navigate("/");
  }

  /* ============================================================
     FREYA CHAT
     ============================================================ */
  let freyaEl = null;
  function ensureFreya() {
    if (freyaEl) return freyaEl;
    freyaEl = document.createElement("div");
    freyaEl.className = "freya-panel";
    freyaEl.innerHTML = `
      <div class="fp-head">
        <span>Ask Greya</span>
        <button class="fp-close" id="greyaClose" type="button" aria-label="Close chat">&times;</button>
      </div>
      <div class="fp-body" id="freyaBody">
        <div class="fp-msg">Hi, I'm Greya 👋 Ask me anything about ISAs, SIPPs or funds.</div>
      </div>
      <form class="fp-input" id="freyaForm">
        <input id="freyaInput" placeholder="Type your question..." autocomplete="off"/>
        <button type="submit">Send</button>
      </form>`;
    document.body.appendChild(freyaEl);
    freyaEl.querySelector("#greyaClose").addEventListener("click", closeFreya);
    freyaEl.querySelector("#freyaForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = el("freyaInput");
      const msg = input.value.trim();
      if (!msg) return;
      const body = el("freyaBody");
      const u = document.createElement("div"); u.className = "fp-msg user"; u.textContent = msg;
      body.appendChild(u);
      track("Greya Message Sent", { message_length: msg.length, contains_question: /\?/.test(msg) });
      input.value = "";
      setTimeout(() => {
        const r = document.createElement("div"); r.className = "fp-msg";
        r.textContent = "Great question! In this demo I don't give real advice, but this is exactly the kind of interaction you can capture as an event. 🙂";
        body.appendChild(r);
        body.scrollTop = body.scrollHeight;
      }, 500);
      body.scrollTop = body.scrollHeight;
    });
    return freyaEl;
  }
  function openFreya() {
    ensureFreya().classList.add("open");
    track("Greya Chat Opened", { source: pathToView(location.pathname) });
  }
  function closeFreya() {
    if (freyaEl) freyaEl.classList.remove("open");
    track("Greya Chat Closed", { source: pathToView(location.pathname) });
  }

  /* ============================================================
     GLOBAL WIRING
     ============================================================ */
  function wireGlobals() {
    // header search
    const form = el("navSearchForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = el("navSearchInput").value.trim();
        track("Site Search Submitted", { query: q || "(empty)", location: pathToView(location.pathname) });
        navigate("/finder");
        setTimeout(() => {
          const fq = el("finderQuery");
          if (fq && q) { fq.value = q; el("finderForm").dispatchEvent(new Event("submit")); }
        }, 60);
      });
    }
    // freya floating bubble
    el("freyaBubble").addEventListener("click", openFreya);
  }

  /* ============================================================
     BOOT
     ============================================================ */
  function boot() {
    registerConsolePlugin();
    wireConsoleUI();
    wireGlobals();
    render(location.pathname + location.search);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
