const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

const html = fs.readFileSync(
  path.join(root, "index.html"), "utf8"
);

const js = fs.readFileSync(
  path.join(root, "js/main.js"), "utf8"
);

const i18n = fs.readFileSync(
  path.join(root, "js/i18n.js"), "utf8"
);

const css = fs.readFileSync(
  path.join(root, "css/styles.css"), "utf8"
);

test("US-07: Benefits section and navigation exist", () => {
  assert.match(html, /id="beneficios"/);
  assert.match(html, /data-nav="beneficios"/);

  const drawer = html.match(
    /<nav class="drawer__links"[\s\S]*?<\/nav>/
  );

  assert.ok(drawer);
  assert.match(drawer[0], /href="#beneficios"/);
});

test("US-39: Segments navigation exists", () => {
  assert.match(html, /id="segmentos"/);
  assert.match(html, /data-nav="segmentos"/);

  const drawer = html.match(
    /<nav class="drawer__links"[\s\S]*?<\/nav>/
  );

  const footer = html.match(
    /<footer class="footer"[\s\S]*?<\/footer>/
  );

  assert.ok(drawer);
  assert.ok(footer);
  assert.match(drawer[0], /href="#segmentos"/);
  assert.match(footer[0], /href="#segmentos"/);
});

test("Registration links preserve account types", () => {
  assert.match(html, /accountType=homeowner/);
  assert.match(html, /accountType=business/);
});

test("US-09: Solution includes overload alerts, cost estimates, and dashboard cost KPI", async () => {
  assert.match(html, /data-i18n="solution\.features\.6\.title"/);
  assert.match(html, /data-i18n="solution\.features\.7\.title"/);
  assert.match(html, /data-i18n="dashboard\.kpis\.3\.label"/);

  const url = "data:text/javascript;base64," +
    Buffer.from(i18n).toString("base64");
  const { translations } = await import(url);

  for (const lang of Object.values(translations)) {
    assert.equal(lang.solution.features.length, 8);
    assert.ok(lang.solution.features[6].title);
    assert.ok(lang.solution.features[7].title);
    assert.ok(lang.dashboard.kpis[3].label);
  }
});

test("Benefits and segments have bilingual translations", async () => {
  const url = "data:text/javascript;base64," +
    Buffer.from(i18n).toString("base64");

  const { translations } = await import(url);

  const languages = Object.values(translations);
  assert.ok(languages.length >= 2);

  for (const language of languages) {
    assert.ok(language.nav.beneficios);
    assert.ok(language.nav.segmentos);
    assert.ok(language.segments.tabHome);
    assert.ok(language.segments.tabBusiness);
    assert.equal(language.benefits.items.length, 4);
  }
});

test("Segment tabs switch panels and support keyboard navigation", () => {
  function element(id) {
    return {
      id,
      hidden: false,
      attributes: {},
      listeners: {},
      setAttribute(key, value) {
        this.attributes[key] = value;
      },
      getAttribute(key) {
        return this.attributes[key];
      },
      addEventListener(key, handler) {
        this.listeners[key] = handler;
      },
      focus() {
        this.focused = true;
      }
    };
  }

  const home = element("tab-home");
  const business = element("tab-business");
  const panelHome = element("panel-home");
  const panelBusiness = element("panel-business");

  home.setAttribute("aria-controls", "panel-home");
  business.setAttribute("aria-controls", "panel-business");

  const tablist = {
    hidden: true,
    querySelectorAll: () => [home, business],
    closest: () => ({ classList: { add() {} } })
  };

  const elements = {
    "segment-tabs": tablist,
    "panel-home": panelHome,
    "panel-business": panelBusiness
  };

  const source = js.match(
    /function initSegmentTabs\(\) \{[\s\S]*?\n\}\s*initSegmentTabs\(\);/
  );

  assert.ok(source);

  vm.runInNewContext(source[0], {
    document: {
      getElementById: id => elements[id]
    }
  });

  assert.equal(tablist.hidden, false);
  assert.equal(panelHome.hidden, false);
  assert.equal(panelBusiness.hidden, true);

  business.listeners.click();

  assert.equal(panelHome.hidden, true);
  assert.equal(panelBusiness.hidden, false);
  assert.equal(business.attributes["aria-selected"], "true");

  business.listeners.keydown({
    key: "ArrowLeft",
    preventDefault() {}
  });

  assert.equal(panelHome.hidden, false);
  assert.equal(panelBusiness.hidden, true);
  assert.equal(home.focused, true);
});

test("Hero expands crisp visual to fill right panel flush below navbar", () => {
  assert.doesNotMatch(html, /class="hero__overlay"/);
  assert.match(html, /class="hero__visual"/);
  assert.match(html, /class="hero__mockup-img"/);
  assert.match(css, /@media\s*\(min-width:\s*992px\)\s*\{[\s\S]*\.hero__visual\s*\{[\s\S]*width:\s*56vw/);
  assert.match(css, /@media\s*\(min-width:\s*992px\)\s*\{[\s\S]*\.hero__mockup-img\s*\{[\s\S]*object-fit:\s*cover/);
  assert.match(css, /@media\s*\(min-width:\s*992px\)\s*\{[\s\S]*\.hero__mockup-img\s*\{[\s\S]*object-position:\s*82% center/);
  assert.match(css, /@media\s*\(min-width:\s*992px\)\s*\{[\s\S]*\.hero__mockup-img\s*\{[\s\S]*border-radius:\s*0/);
});

test("Frontend auth links and ES/EN language switcher are preserved", () => {
  assert.match(html, /https:\/\/jouletracker-front\.onrender\.com\/login/);
  assert.match(html, /https:\/\/jouletracker-front\.onrender\.com\/registro/);
  assert.match(html, /data-lang="es"/);
  assert.match(html, /data-lang="en"/);
});

test("320px responsive layout and reduced-motion animations are configured", () => {
  assert.doesNotMatch(html, /hero__scroll/);
  assert.doesNotMatch(css, /hero__scroll/);
  assert.match(css, /html\s*\{[\s\S]*overflow-x:\s*hidden/);
  assert.match(css, /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*\.dash__kpis\s*\{[\s\S]*grid-template-columns:\s*1fr/);
  assert.match(css, /\.about__float\s*\{[\s\S]*translate3d\(0,\s*0,\s*0\)/);
  assert.match(css, /\.about__float\s*\{[\s\S]*cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/);
  assert.match(css, /\.about__float\s*\{[\s\S]*will-change:\s*transform,\s*opacity/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(js, /IntersectionObserver/);
});