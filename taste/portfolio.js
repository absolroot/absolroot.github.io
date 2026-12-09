import { animate } from "./assets/vendor/motion-mini.js";

const translations = {
  ko: {
    title: "AbsolRoot · 프로젝트", description: "AbsolRoot가 만든 LeakDex, 루페르넷, NTFS Tracer, Mail Viewer.",
    skip: "본문 바로가기", auto: "자동", languageLabel: "언어 선택", darkMode: "다크 모드",
    projectsNav: "프로젝트 바로가기",
    lufelnetName: "루페르넷", lufelnetDescription: "전 세계 플레이어가 캐릭터 육성과 전투 공략에 참고하는 페르소나5: 더 팬텀 X 팬사이트입니다. 월평균 150만 회 이상의 페이지뷰를 기록합니다.",
    lufelnetLink: "루페르넷 열기", lufelnetUrl: "https://lufel.net/kr/",
    leakdexDescription: "보도와 공식 공지에 흩어진 개인정보 유출 사고를 검색 가능한 기록으로 정리합니다. 회사나 서비스 이름으로 검색해 사건 경위와 규모, 출처를 확인할 수 있습니다.",
    leakdexLink: "LeakDex 열기",
    leakdexVideo: "LeakDex 다크 모드에서 티빙 사고를 검색해 상세를 열고, 사건 통계와 정보보호공시를 둘러보는 화면",
    ntfsDescription: "파일이 언제 이동하고 이름이 어떻게 바뀌었는지 추적하는 Windows 포렌식 도구입니다. 변경 이력을 NTFS 저널과 트랜잭션 로그의 원본 기록까지 대조할 수 있습니다.",
    sourceLink: "소스 보기",
    mailDescription: "여러 메일함을 한 번에 검색하고, 본문·헤더·첨부파일을 한 화면에서 살피는 Windows 포렌식 도구입니다. 이상 징후를 발견하면 원본 바이트까지 확인할 수 있습니다.",
    lufelnetVideo: "루페르넷 홈에서 괴도 목록과 아란·서리꽃 상세를 여는 화면",
    ntfsVideo: "NTFS Tracer에서 검색 결과로 파일 이력을 확인하는 화면",
    mailVideo: "Mail Viewer에서 메일과 첨부파일을 확인하는 화면",
  },
  en: {
    title: "AbsolRoot · Projects", description: "LeakDex, Lufelnet, NTFS Tracer, and Mail Viewer by AbsolRoot.",
    skip: "Skip to content", auto: "Auto", languageLabel: "Choose language", darkMode: "Dark mode",
    projectsNav: "Jump to a project",
    lufelnetName: "Lufelnet", lufelnetDescription: "A Persona 5: The Phantom X fan site for players worldwide, with character builds and combat guides. It averages more than 1.5 million page views a month.",
    lufelnetLink: "Visit Lufelnet", lufelnetUrl: "https://lufel.net/en/",
    leakdexDescription: "A searchable data breach archive built from news reports and official notices. Look up a company or service to see what happened, how widespread the breach was, and where the information came from.",
    leakdexLink: "Visit LeakDex",
    leakdexVideo: "A Korean-language dark mode tour of LeakDex with English subtitles covering the TVING incident, breach statistics, and security disclosures",
    ntfsDescription: "A Windows forensics tool that reconstructs when files moved and how their names changed. Trace the timeline back to the original records in the NTFS change journal and transaction log.",
    sourceLink: "View source",
    mailDescription: "Search across mailboxes, read messages and headers, and preview attachments in one Windows forensics tool. Follow suspicious findings back to the original bytes.",
    lufelnetVideo: "The English Lufelnet home page, character list, and Aran Hirano · Lumina’s guide",
    ntfsVideo: "Searching for a file and inspecting its history in NTFS Tracer",
    mailVideo: "Reading a message and inspecting its attachments in Mail Viewer",
  },
};

const languageTrigger = document.querySelector("#language");
const languageControl = languageTrigger.parentElement;
const languageMenu = document.querySelector("#language-menu");
const languageOptions = [...languageMenu.querySelectorAll("[data-language]")];
const languageCurrent = languageTrigger.querySelector(".language-current");
const storageKey = "absolroot.portfolio.language";
const localizedText = document.querySelectorAll("[data-copy]");
const localizedLabels = document.querySelectorAll("[data-label]");
const themeToggle = document.querySelector("#theme-toggle");
const root = document.documentElement;
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const themeColor = document.querySelector('meta[name="theme-color"]');
const lufelnetVideo = document.querySelector("#lufelnet-video");
const leakdexSubtitles = document.querySelector("#leakdex-subtitles").track;
const lufelnetMedia = {
  ko: [lufelnetVideo.dataset.srcKo, lufelnetVideo.dataset.posterKo],
  en: [lufelnetVideo.dataset.srcEn, lufelnetVideo.dataset.posterEn],
};

function browserLanguage() {
  for (const locale of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const language = locale?.split("-")[0].toLowerCase();
    if (language === "ko" || language === "en") return language;
  }
  return "en";
}

function savedLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === "ko" || saved === "en" ? saved : "auto";
  } catch {
    return "auto";
  }
}

function applyLanguage(preference) {
  const language = preference === "auto" ? browserLanguage() : preference;
  const copy = translations[language];
  root.lang = language;
  document.title = copy.title;
  document.querySelector('meta[name="description"]').content = copy.description;
  document.querySelector("#lufelnet-link").href = copy.lufelnetUrl;
  for (const node of localizedText) node.textContent = copy[node.dataset.copy];
  for (const node of localizedLabels) node.setAttribute("aria-label", copy[node.dataset.label]);
  for (const option of languageOptions) {
    const selected = option.dataset.language === preference;
    option.setAttribute("aria-checked", String(selected));
    if (selected) languageCurrent.textContent = option.textContent.trim();
  }
  languageTrigger.setAttribute("aria-label", `${copy.languageLabel} (${languageCurrent.textContent})`);
  themeToggle.setAttribute("aria-label", copy.darkMode);
  themeToggle.title = copy.darkMode;
  leakdexSubtitles.mode = language === "en" ? "showing" : "disabled";

  const [source, poster] = lufelnetMedia[language];
  if (lufelnetVideo.dataset.src !== source) {
    if (activeVideo === lufelnetVideo) activeVideo = undefined;
    lufelnetVideo.pause();
    lufelnetVideo.removeAttribute("src");
    lufelnetVideo.dataset.src = source;
    lufelnetVideo.poster = poster;
    lufelnetVideo.load();
    schedulePlayback();
  }
}

function updateTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : systemTheme.matches;
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeColor.content = dark ? "#15181e" : "#ffffff";
}

themeToggle.addEventListener("click", () => {
  const theme = themeToggle.getAttribute("aria-pressed") === "true" ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("absolroot.portfolio.theme", theme);
  } catch {
    // The selected theme still applies in the current document.
  }
  updateTheme();
});
systemTheme.addEventListener("change", updateTheme);
updateTheme();
themeToggle.hidden = false;

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const siteHeader = document.querySelector(".site-header");
const projectSections = [...document.querySelectorAll("main .project")];
const projectLinks = [...document.querySelectorAll(".section-nav a")];
let currentProject = 0;
let previousScrollY = Math.max(0, window.scrollY);
let scrollDistance = 0;
let scrollFrame;

function syncPageNavigation() {
  scrollFrame = undefined;
  const boundary = window.innerHeight / 2;
  const project = projectSections.findIndex(section => section.getBoundingClientRect().bottom > boundary);
  const nextProject = project === -1 ? projectSections.length - 1 : project;
  if (nextProject !== currentProject) {
    projectLinks[currentProject]?.removeAttribute("aria-current");
    projectLinks[nextProject].setAttribute("aria-current", "location");
    currentProject = nextProject;
  }

  const position = Math.max(0, window.scrollY);
  const delta = position - previousScrollY;
  previousScrollY = position;
  if (!delta) return;
  scrollDistance = Math.sign(delta) === Math.sign(scrollDistance) ? scrollDistance + delta : delta;
  if (position <= siteHeader.offsetHeight || scrollDistance <= -14) {
    siteHeader.removeAttribute("data-hidden");
  } else if (scrollDistance >= 30) {
    siteHeader.setAttribute("data-hidden", "");
  }
}

function scheduleNavigation() {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(syncPageNavigation);
}

window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" && event.clientY < 16 && siteHeader.hasAttribute("data-hidden")) {
    siteHeader.removeAttribute("data-hidden");
    scrollDistance = 0;
  }
}, { passive: true });
scheduleNavigation();

for (const [index, link] of projectLinks.entries()) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const section = projectSections[index];
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (event.detail === 0) section.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start", behavior: motionPreference.matches ? "instant" : "smooth" });
  });
}

const sectionPaging = matchMedia("(min-width: 851px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)");
let lastWheelAt = -Infinity;
let wheelDistance = 0;
let wheelHandled = false;

function pageOnWheel(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const now = performance.now();
  if (now - lastWheelAt > 170) {
    wheelDistance = 0;
    wheelHandled = false;
  }
  lastWheelAt = now;
  if (wheelHandled) {
    event.preventDefault();
    return;
  }

  const section = projectSections[currentProject];
  const bounds = section.getBoundingClientRect();
  const start = currentProject === 0 ? siteHeader.offsetHeight : 0;
  const direction = Math.sign(event.deltaY);
  const next = projectSections[currentProject + direction];
  if (!next || bounds.height > innerHeight + 1 || Math.abs(bounds.top - start) > 56) return;

  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  const distance = event.deltaY * unit;
  wheelDistance = Math.sign(wheelDistance) === direction ? wheelDistance + distance : distance;
  if (Math.abs(wheelDistance) < 64) return;
  wheelHandled = true;
  next.scrollIntoView({ block: "start", behavior: "smooth" });
}

function updateSectionPaging() {
  if (sectionPaging.matches) window.addEventListener("wheel", pageOnWheel, { passive: false });
  else window.removeEventListener("wheel", pageOnWheel);
}
sectionPaging.addEventListener("change", updateSectionPaging);
updateSectionPaging();

const sectionAnimations = {
  leakdex: [{ clipPath: ["inset(0 0 11% round 17px)", "inset(0 0 0% round 17px)"], opacity: [.84, 1] }, .52],
  lufelnet: [{ transform: ["translateY(26px)", "translateY(0)"], opacity: [.78, 1] }, .52],
  "ntfs-tracer": [{ transform: ["translateX(13px)", "translateX(0)"], opacity: [.82, 1] }, .38],
  "mail-viewer": [{ transform: ["scale(.982)", "scale(1)"], opacity: [.8, 1] }, .36],
};
const entranceEase = [.16, 1, .3, 1];
const runningEntrances = new Map();
const enteredSections = new WeakSet();

function animateEntrance(node, frames, duration, delay = 0) {
  runningEntrances.get(node)?.complete();
  const animation = animate(node, frames, { duration, ease: entranceEase, delay });
  runningEntrances.set(node, animation);
  void animation.then(() => {
    if (runningEntrances.get(node) === animation) runningEntrances.delete(node);
  });
}

const entranceObserver = new IntersectionObserver((entries) => {
  for (const { isIntersecting, intersectionRatio, target } of entries) {
    if (!isIntersecting) enteredSections.delete(target);
    if (intersectionRatio < .15 || enteredSections.has(target)) continue;
    enteredSections.add(target);
    if (motionPreference.matches) continue;
    const [frames, duration] = sectionAnimations[target.parentElement.id];
    animateEntrance(target.querySelector(".project-copy"), {
      transform: ["translateY(8px)", "translateY(0)"], opacity: [.86, 1],
    }, .32);
    animateEntrance(target.querySelector(".app-frame"), frames, duration, .035);
  }
}, { threshold: [0, .15], rootMargin: "0px 0px -9% 0px" });

for (const layout of document.querySelectorAll(".project-layout")) entranceObserver.observe(layout);
motionPreference.addEventListener("change", () => {
  if (motionPreference.matches) for (const animation of runningEntrances.values()) animation.complete();
});

const videos = [...document.querySelectorAll(".screen video")];
const visibleVideos = new Set();
let activeVideo;
let pendingStart;

function schedulePlayback() {
  clearTimeout(pendingStart);

  if (activeVideo && (document.hidden || motionPreference.matches || !visibleVideos.has(activeVideo))) {
    activeVideo.pause();
    activeVideo = undefined;
  }
  if (activeVideo || document.hidden || motionPreference.matches || !visibleVideos.size) return;

  pendingStart = setTimeout(() => {
    const viewportCenter = innerHeight / 2;
    const centerDistance = video => {
      const { top, height } = video.getBoundingClientRect();
      return Math.abs(top + height / 2 - viewportCenter);
    };
    const video = [...visibleVideos].sort((a, b) => centerDistance(a) - centerDistance(b))[0];
    if (video.ended) video.currentTime = 0;
    const source = video.dataset.src;
    if (!video.hasAttribute("src")) video.src = source;
    activeVideo = video;
    video.play().catch(() => {
      if (activeVideo === video && video.getAttribute("src") === source) activeVideo = undefined;
    });
  }, 170);
}

const observer = new IntersectionObserver((entries) => {
  for (const { intersectionRatio, target } of entries) {
    if (intersectionRatio >= .32) visibleVideos.add(target);
    else visibleVideos.delete(target);
  }
  schedulePlayback();
}, { threshold: .32 });

for (const video of videos) observer.observe(video);
window.addEventListener("scroll", () => {
  if (!activeVideo && visibleVideos.size) schedulePlayback();
}, { passive: true });
motionPreference.addEventListener("change", schedulePlayback);
document.addEventListener("visibilitychange", schedulePlayback);

let preference = savedLanguage();
applyLanguage(preference);
languageControl.hidden = false;

function openLanguageMenu(option = languageOptions.find(item => item.dataset.language === preference)) {
  languageTrigger.setAttribute("aria-expanded", "true");
  languageMenu.inert = false;
  option.focus({ preventScroll: true });
}

function closeLanguageMenu(restoreFocus = false) {
  if (languageMenu.inert) return;
  if (restoreFocus) languageTrigger.focus({ preventScroll: true });
  languageTrigger.setAttribute("aria-expanded", "false");
  languageMenu.inert = true;
}

function chooseLanguage(option) {
  preference = option.dataset.language;
  try {
    if (preference === "auto") localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, preference);
  } catch {
    // The selection still applies in the current document.
  }
  applyLanguage(preference);
  closeLanguageMenu(true);
}

languageTrigger.addEventListener("click", () => {
  if (languageMenu.inert) openLanguageMenu();
  else closeLanguageMenu(true);
});
languageTrigger.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  openLanguageMenu(event.key === "ArrowDown" ? languageOptions[0] : languageOptions.at(-1));
});
languageMenu.addEventListener("click", (event) => {
  const option = event.target.closest("[data-language]");
  if (option) chooseLanguage(option);
});
languageMenu.addEventListener("keydown", (event) => {
  const index = languageOptions.indexOf(document.activeElement);
  const count = languageOptions.length;
  const next = {
    ArrowDown: (index + 1) % count,
    ArrowUp: (index - 1 + count) % count,
    Home: 0,
    End: count - 1,
  }[event.key];
  if (event.key === "Escape") {
    event.preventDefault();
    closeLanguageMenu(true);
  } else if (event.key === "Tab") {
    closeLanguageMenu(true);
  } else if (next !== undefined) {
    event.preventDefault();
    languageOptions[next].focus({ preventScroll: true });
  }
});
languageControl.addEventListener("focusout", (event) => {
  if (!languageControl.contains(event.relatedTarget)) closeLanguageMenu();
});
document.addEventListener("pointerdown", (event) => {
  if (!languageControl.contains(event.target)) closeLanguageMenu();
});
window.addEventListener("languagechange", () => {
  if (preference === "auto") applyLanguage(preference);
});
