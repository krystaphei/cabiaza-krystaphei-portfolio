"use strict";

const DATA_URL = "data/portfolio.json"; // relative path, works on GitHub Pages

const $ = (selector) => document.querySelector(selector);
const main = $("#main");
const statusBox = $("#status");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeImage(src, alt, width, height) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt || "";
  if (width) img.width = width;
  if (height) img.height = height;
  img.addEventListener("error", () => img.classList.add("is-missing"));
  return img;
}

function chipList(items, small) {
  const list = el("ul", small ? "chips small" : "chips");
  items.forEach((item) => list.append(el("li", "", item)));
  return list;
}

function makeLink(url, label, className) {
  const link = el("a", className, label);
  link.href = url;
  if (/^https?:/i.test(url)) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  return link;
}

function showLoading() {
  main.dataset.state = "loading";
  statusBox.hidden = false;
  statusBox.className = "status";
  statusBox.setAttribute("role", "status");
  statusBox.textContent = "Loading portfolio...";
}

function showError(message) {
  main.dataset.state = "error";
  statusBox.hidden = false;
  statusBox.className = "status error";
  statusBox.setAttribute("role", "alert");
  statusBox.replaceChildren(el("p", "", message));

  const retry = el("button", "btn", "Try again");
  retry.type = "button";
  retry.addEventListener("click", loadPortfolio);
  statusBox.append(retry);
}

function renderHero(info) {
  const box = $("#heroContent");
  box.replaceChildren();

  const figure = el("figure", "hero-photo");
  figure.append(makeImage(info.profileImage, info.profileAlt, 220, 220));

  const text = el("div", "hero-text");
  const name = el("h1", "", info.name);
  name.id = "heroName";
  text.append(name, el("p", "role", info.title), el("p", "tagline", info.tagline));

  const actions = el("p", "hero-actions");
  actions.append(makeLink(info.ctaLink, info.ctaText, "btn"));
  text.append(actions);

  box.append(figure, text);
}

function renderAbout(about) {
  const box = $("#aboutContent");
  box.replaceChildren();

  about.paragraphs.forEach((paragraph) => box.append(el("p", "", paragraph)));

  const columns = el("div", "about-columns");

  const interests = el("div");
  interests.append(el("h3", "", "Interests"), chipList(about.interests));

  const goals = el("div");
  const goalList = el("ul", "goal-list");
  about.goals.forEach((goal) => goalList.append(el("li", "", goal)));
  goals.append(el("h3", "", "Goals"), goalList);

  columns.append(interests, goals);
  box.append(columns);
}

function renderSkills(skills) {
  const grid = $("#skillsGrid");
  grid.replaceChildren();

  skills.forEach((group) => {
    const card = el("article", "skill-card");
    card.append(el("h3", "", group.category), chipList(group.items));
    grid.append(card);
  });
}

function buildProjectCard(project) {
  const card = el("article", "project-card");
  card.dataset.category = project.category || "";

  card.append(makeImage(project.image, project.imageAlt));

  const body = el("div", "project-body");
  if (project.category) body.append(el("p", "project-category", project.category));
  body.append(
    el("h3", "", project.title),
    el("p", "", project.description),
    chipList(project.technologies, true)
  );

  const links = el("p", "project-links");
  links.append(makeLink(project.link, project.linkLabel || "View project", "btn small"));
  body.append(links);

  card.append(body);
  return card;
}

function renderProjects(projects) {
  const filters = $("#projectFilters");
  const grid = $("#projectGrid");
  filters.replaceChildren();
  grid.replaceChildren();

  // Filter buttons come from the categories found in the JSON
  const categories = ["All", ...new Set(projects.map((p) => p.category).filter(Boolean))];
  categories.forEach((category, index) => {
    const button = el("button", "filter-btn", category);
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === 0));
    button.addEventListener("click", () => applyFilter(category));
    filters.append(button);
  });

  projects.forEach((project) => grid.append(buildProjectCard(project)));
}

function applyFilter(category) {
  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.textContent === category));
  });
  document.querySelectorAll(".project-card").forEach((card) => {
    card.hidden = !(category === "All" || card.dataset.category === category);
  });
}

function renderEducation(records) {
  const list = $("#educationList");
  list.replaceChildren();

  records.forEach((record) => {
    const card = el("article", "edu-card");
    card.append(
      el("h3", "", record.program),
      el("p", "where", record.institution),
      el("p", "when", record.period),
      el("p", "", record.description)
    );
    list.append(card);
  });
}

function renderContact(contact, info, socialLinks) {
  const box = $("#contactContent");
  box.replaceChildren();

  box.append(el("p", "", contact.message));

  const actions = el("ul", "contact-links");
  const emailItem = el("li");
  emailItem.append(makeLink("mailto:" + info.email, info.email, "btn"));
  actions.append(emailItem);

  socialLinks.forEach((social) => {
    const item = el("li");
    item.append(makeLink(social.url, social.label, "btn outline"));
    actions.append(item);
  });

  box.append(actions);
}

function renderFooter(info, footer) {
  $("#footerText").textContent =
    "\u00A9 " + new Date().getFullYear() + " " + info.name + ". " + footer.note;
}

function renderPortfolio(data) {
  document.title = data.personalInfo.name + " | Portfolio";
  $("#brand").textContent = data.personalInfo.displayName;

  renderHero(data.personalInfo);
  renderAbout(data.about);
  renderSkills(data.skills);
  renderProjects(data.projects);
  renderEducation(data.education);
  renderContact(data.contact, data.personalInfo, data.socialLinks);
  renderFooter(data.personalInfo, data.footer);
}

async function loadPortfolio() {
  showLoading();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error("Request failed with status " + response.status);
    }
    const data = await response.json();
    renderPortfolio(data);
    statusBox.hidden = true;
    main.dataset.state = "ready";
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target) target.scrollIntoView();
  } catch (error) {
    console.error("Could not load the portfolio:", error);
    showError(
      "The portfolio could not be loaded. Check that data/portfolio.json exists and is valid JSON, " +
      "and open the site through a web server or GitHub Pages instead of double clicking the file."
    );
  }
}

/* Interactions */

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 1. Dark and light mode (remembers the choice)
function setupTheme() {
  const root = document.documentElement;
  const button = $("#themeBtn");

  function apply(theme) {
    root.dataset.theme = theme;
    button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    button.setAttribute("aria-pressed", String(theme === "dark"));
  }

  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* storage blocked */ }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved || (prefersDark ? "dark" : "light"));

  button.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked */ }
  });
}

// 2. Mobile menu
function setupMenu() {
  const button = $("#menuBtn");
  const nav = $("#siteNav");

  function setOpen(open) {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Close" : "Menu";
  }

  button.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
}

// 3. Back to top button
function setupBackToTop() {
  const button = $("#topBtn");
  window.addEventListener("scroll", () => {
    button.hidden = window.scrollY < 400;
  }, { passive: true });
  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });
}

// 4. Highlight the menu link of the page you are scrolled to
function setupActiveNav() {
  if (!("IntersectionObserver" in window)) return;
  const links = [...document.querySelectorAll(".site-nav a")];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((link) => {
        const active = link.getAttribute("href") === "#" + entry.target.id;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  links.forEach((link) => {
    const section = document.querySelector(link.getAttribute("href"));
    if (section) observer.observe(section);
  });
}

// 5. The project filter is set up inside renderProjects() and applyFilter().

loadPortfolio();
setupTheme();
setupMenu();
setupBackToTop();
setupActiveNav();
