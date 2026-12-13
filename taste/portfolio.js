import { animate } from "./assets/vendor/motion-mini.js";

const translations = {
  ko: {
    title: "AbsolRoot · 프로젝트", description: "AbsolRoot가 만든 LeakDex, 루페르넷, NTFS Tracer, Mail Evidence.",
    skip: "본문 바로가기", auto: "자동", languageLabel: "언어 선택", darkMode: "다크 모드",
    projectsNav: "프로젝트 바로가기",
    latestRelease: "최신 릴리스", lastCodeUpdate: "코드 업데이트", lastDeployment: "공개 배포 확인",
    lufelnetName: "루페르넷", lufelnetDescription: "페르소나5: 더 팬텀 X 팬사이트입니다. 전 세계 플레이어가 캐릭터 육성과 전투 공략에 참고합니다.",
    lufelnetStat: "월평균 페이지뷰 150만 회 이상",
    lufelnetLink: "루페르넷 열기", lufelnetUrl: "https://lufel.net/kr/",
    leakdexDescription: "보도와 공식 공지를 바탕으로 개인정보 유출 사고를 기록합니다. 회사나 서비스 이름으로 관련 사건과 출처를 찾을 수 있습니다.",
    leakdexLink: "LeakDex 열기",
    leakdexVideo: "LeakDex 다크 모드에서 티빙 사고를 검색해 상세를 열고, 사건 통계와 정보보호공시를 둘러보는 화면",
    ntfsDescription: "디스크 이미지에서 NTFS 로그를 바로 분석합니다. 파일명을 검색하면 변경 전후 이름과 이를 뒷받침하는 USN 기록을 함께 볼 수 있습니다.",
    ntfsBenchmark: "이전 파일명 첫 조회 2.24초",
    ntfsComparison: "NTFS Log Tracker 1.9 · 20.01초",
    sourceLink: "소스 보기",
    mailDescription: "디스크 이미지에서 메일을 추출하고, 회신 주소 불일치나 위장 첨부파일을 표시합니다. 해당 헤더나 바이트로 바로 이동해 근거를 확인할 수 있습니다.",
    lufelnetVideo: "루페르넷 홈에서 괴도 목록과 아란·서리꽃 상세를 여는 화면",
    ntfsVideo: "NTFS Tracer에서 검색 결과로 파일 이력을 확인하는 화면",
    mailVideo: "Mail Evidence에서 메일과 첨부파일을 확인하는 화면",
  },
  en: {
    title: "AbsolRoot · Projects", description: "LeakDex, Lufelnet, NTFS Tracer, and Mail Evidence by AbsolRoot.",
    skip: "Skip to content", auto: "Auto", languageLabel: "Choose language", darkMode: "Dark mode",
    projectsNav: "Jump to a project",
    latestRelease: "Latest release", lastCodeUpdate: "Code updated", lastDeployment: "Deployment detected",
    lufelnetName: "Lufelnet", lufelnetDescription: "Persona 5: The Phantom X character builds and combat guides for fans worldwide.",
    lufelnetStat: "1.5M+ monthly page views",
    lufelnetLink: "Visit Lufelnet", lufelnetUrl: "https://lufel.net/en/",
    leakdexDescription: "A searchable archive of data breaches, built from news reports and official notices.",
    leakdexLink: "Visit LeakDex",
    leakdexVideo: "A Korean-language dark mode tour of LeakDex with English subtitles covering the TVING incident, breach statistics, and security disclosures",
    ntfsDescription: "Analyze NTFS logs in disk images. Find a file by name and see the USN records for both sides of a rename.",
    ntfsBenchmark: "First old-name lookup · 2.24 s",
    ntfsComparison: "NTFS Log Tracker 1.9 · 20.01 s",
    sourceLink: "View source",
    mailDescription: "Extract mail from disk images. Flag disguised attachments or mismatched reply addresses, then inspect the supporting headers or bytes.",
    lufelnetVideo: "The English Lufelnet home page, character list, and Aran Hirano · Lumina’s guide",
    ntfsVideo: "Searching for a file and inspecting its history in NTFS Tracer",
    mailVideo: "Reading a message and inspecting its attachments in Mail Evidence",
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
const projectUpdateLists = document.querySelectorAll("[data-project-updates]");
let projectUpdates = {};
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

function renderProjectUpdates(language) {
  const labels = translations[language];
  const formatDate = new Intl.DateTimeFormat(language === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeZone: "Asia/Seoul",
  });
  for (const list of projectUpdateLists) {
    const update = projectUpdates[list.dataset.projectUpdates] ?? {};
    const links = [
      [update.release?.url, labels.latestRelease, update.release?.tag],
      [update.commit?.url, labels.lastCodeUpdate, update.commit?.date],
      [update.deployment?.url, labels.lastDeployment, update.deployment?.detectedAt],
    ];
    list.replaceChildren();
    for (const [index, [url, label, value]] of links.entries()) {
      if (!url || !value || !/^https:\/\/(github\.com\/absolroot\/|leakdex\.co\.kr\/$)/i.test(url)) continue;
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = url;
      link.textContent = `${label} · ${index === 0 ? value : formatDate.format(new Date(value))}`;
      item.append(link);
      list.append(item);
    }
    list.hidden = list.childElementCount === 0;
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
  renderProjectUpdates(language);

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
let scrollDirection = 1;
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
  scrollDirection = Math.sign(delta);
  scrollDistance = scrollDirection === Math.sign(scrollDistance) ? scrollDistance + delta : delta;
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

const sectionEntrances = {
  leakdex: { reveal: 18, duration: .64 },
  lufelnet: { tilt: 18, lift: 19, scale: .956, duration: .72 },
  "ntfs-tracer": { tilt: 10, lift: 12, scale: .978, duration: .57 },
  "mail-viewer": { tilt: 12, lift: 13, scale: .973, duration: .60 },
};
const entranceEase = [.16, 1, .3, 1];
const firstFrameEase = [.42, 0, .3, 1];
const runningEntrances = new Map();
const enteredSections = new WeakSet();
const stackedProjects = matchMedia("(max-width: 850px)");
const featuredLayout = document.querySelector("#leakdex .project-layout");
if (window.scrollY > siteHeader.offsetHeight) root.removeAttribute("data-featured-opening");

function animateEntrance(node, frames, duration, delay = 0, transition = {}) {
  runningEntrances.get(node)?.complete();
  const animation = animate(node, frames, { duration, ease: entranceEase, delay, ...transition });
  runningEntrances.set(node, animation);
  void animation.then(() => {
    if (runningEntrances.get(node) === animation) runningEntrances.delete(node);
  });
}

function entranceDirection() {
  return Math.sign(Math.max(0, window.scrollY) - previousScrollY) || scrollDirection;
}

function animateProjectFrame(layout, direction, opening = false) {
  const { tilt, lift, scale, reveal, duration } = sectionEntrances[layout.parentElement.id];
  const motionScale = stackedProjects.matches ? .62 : 1;
  const frame = layout.querySelector(".app-frame");
  if (reveal) {
    const delay = opening ? .19 : .02;
    const edge = (opening ? 26 : reveal) * motionScale;
    const start = direction > 0 ? `inset(0 0 ${edge}% 0)` : `inset(${edge}% 0 0 0)`;
    const frames = opening ? {
      opacity: [0, 1],
      transform: [`translateY(${22 * motionScale}px)`, "translateY(0)"],
    } : { opacity: [.8, 1] };
    const frameTransition = opening
      ? { ease: firstFrameEase, opacity: { duration: .22, delay, ease: firstFrameEase } }
      : { ease: firstFrameEase };
    animateEntrance(frame, frames, duration, delay, frameTransition);
    animateEntrance(frame.querySelector("video"), { clipPath: [start, "inset(0 0 0 0)"] }, duration, delay, { ease: firstFrameEase });
  } else {
    const start = `perspective(1200px) translateY(${lift * motionScale * direction}px) rotateX(${tilt * motionScale * direction}deg) scale(${scale})`;
    animateEntrance(frame, {
      transform: [start, "perspective(1200px) translateY(0px) rotateX(0deg) scale(1)"],
      opacity: [.85, 1],
    }, duration, .045);
  }
}

const entranceThreshold = .28;
const entranceObserver = new IntersectionObserver((entries) => {
  const direction = entranceDirection();
  for (const { isIntersecting, intersectionRatio, target } of entries) {
    if (!isIntersecting) enteredSections.delete(target);
    if (intersectionRatio < entranceThreshold || enteredSections.has(target)) continue;
    if (target === featuredLayout && root.hasAttribute("data-featured-opening")) continue;
    enteredSections.add(target);
    if (motionPreference.matches) continue;
    animateProjectFrame(target, direction);
  }
}, { threshold: [0, entranceThreshold], rootMargin: "0px 0px -7% 0px" });

for (const layout of document.querySelectorAll(".project-layout")) entranceObserver.observe(layout);

const copyElements = "h1, h2, [data-copy$='Description'], .project-stat, .project-benchmark, .resource";
const copyEntranceObserver = new IntersectionObserver((entries) => {
  const direction = entranceDirection();
  const travel = stackedProjects.matches ? .72 : 1;
  for (const { target, isIntersecting, intersectionRect, boundingClientRect, rootBounds } of entries) {
    if (!isIntersecting) {
      target.setAttribute("data-awaiting-entrance", "");
      continue;
    }
    const visibleHeight = Math.min(boundingClientRect.height * .34, (rootBounds?.height ?? innerHeight) * .26);
    if (!target.hasAttribute("data-awaiting-entrance") || intersectionRect.height < visibleHeight) continue;
    if (!motionPreference.matches && !target.matches(":focus-within")) {
      for (const [index, item] of target.querySelectorAll(copyElements).entries()) {
        const offset = (index === 0 ? 34 : index === 1 ? 24 : 16) * travel * direction;
        animateEntrance(item, {
          transform: [`translateY(${offset}px)`, "translateY(0)"],
          opacity: [.08, 1],
        }, index === 0 ? .58 : .48, .03 + .105 * index);
      }
    }
    if (target.parentElement === featuredLayout && root.hasAttribute("data-featured-opening")) {
      enteredSections.add(featuredLayout);
      if (!motionPreference.matches) animateProjectFrame(featuredLayout, 1, true);
      root.removeAttribute("data-featured-opening");
    }
    target.removeAttribute("data-awaiting-entrance");
  }
}, { threshold: [0, .1, .2, .34], rootMargin: "-28px 0px -28px" });

for (const copy of document.querySelectorAll(".project-copy")) {
  copy.setAttribute("data-awaiting-entrance", "");
  copyEntranceObserver.observe(copy);
  copy.addEventListener("focusin", () => {
    copy.removeAttribute("data-awaiting-entrance");
    if (copy.parentElement === featuredLayout) root.removeAttribute("data-featured-opening");
    for (const item of copy.querySelectorAll(copyElements)) runningEntrances.get(item)?.complete();
  });
}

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
fetch(new URL("./project-updates.json", import.meta.url), { cache: "no-cache" })
  .then(response => response.ok ? response.json() : null)
  .then(snapshot => {
    if (snapshot?.schemaVersion !== 1 || !snapshot.projects) return;
    projectUpdates = snapshot.projects;
    renderProjectUpdates(root.lang);
  })
  .catch(() => {});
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
