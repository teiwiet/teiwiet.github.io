// docs.js — cửa sổ Projects và danh sách dự án lấy từ CV

// ===== DỮ LIỆU DỰ ÁN =====
const DOC_ICON = "/pictures/help_book_computer-0.png";

const projects = [
  {
    id: "firmware-exploit",
    name: "Firmware Exploitation Research",
    repo: "https://github.com/teiwiet/tenda-ac10-vulnerabilities",
    advisory: "https://github.com/teiwiet/tenda-ac10-vulnerabilities/blob/main/advisory-fromAdvSetLanip.md",
    writeup: "1_tenda",
    summary: "Firmware research on the Tenda AC10 V4.0 router, with two vulnerabilities reported through VulDB.",
    bullets: [
      "Identified a stack-based buffer overflow (CVE-2026-16248) and an authentication bypass (CVE-2026-19924).",
      "Extracted firmware from SPI flash and analyzed the filesystem and services with Binwalk and QEMU.",
      "Published a technical write-up and a security advisory."
    ],
    tech: ["Binwalk", "QEMU", "CH341A", "UART", "SPI flash"]
  },
  {
    id: "kprowl",
    name: "kprowl — eBPF Dynamic Analysis Sandbox",
    repo: "https://github.com/teiwiet/kprowl",
    summary: "A Linux monitoring tool that uses eBPF to trace process activity, file access and network connections.",
    bullets: [
      "Built two monitoring modes for a single program and its children or the whole system.",
      "Made it possible to switch modes through a configuration map without recompiling.",
      "Streamed kernel events to user space through a BPF ring buffer and used CO-RE for portability across kernels."
    ],
    tech: ["C", "libbpf", "eBPF", "CO-RE", "Linux Kernel"]
  },
  {
    id: "firmlyzer",
    name: "Firmware Toolkit",
    repo: "https://github.com/teiwiet/firmlyzer",
    summary: "A Rust command-line toolkit for analyzing and testing IoT and router firmware.",
    bullets: [
      "Combined firmware unpacking, binary analysis, secret scanning and fuzz testing in one CLI.",
      "Used goblin to inspect ELF symbols and rayon to process files in parallel.",
      "Added a mutation-based fuzzer that saves inputs associated with crashes for later analysis."
    ],
    tech: ["Rust", "ELF", "CLI", "goblin", "rayon"]
  },
  {
    id: "os-dev",
    name: "Operating System Development",
    status: "Ongoing",
    repo: "https://github.com/teiwiet/TeiOS3",
    summary: "TeiOS3 is a hobby x86 operating system written in C and Assembly.",
    bullets: [
      "Implemented bootloader interaction and early kernel initialization.",
      "Built framebuffer graphics modules for basic rendering."
    ],
    tech: ["C", "Assembly", "x86", "Bare-metal"]
  }
];

// The previous portfolio listed the toolkit as two separate projects.
function findProject(id) {
  if (id === "binary-fuzzer" || id === "fw-analyzer") id = "firmlyzer";
  return projects.find(project => project.id === id);
}

// ===== ELEMENTS =====
const docsIcon = document.getElementById("docsIcon");
const docsWindow = document.getElementById("docsWindow");
const docsGrid = document.getElementById("docsGrid");
const docsStatus = document.getElementById("docsStatus");
const closeDocs = document.getElementById("closeDocs");
const minDocs = document.getElementById("minDocs");
const maxDocs = document.getElementById("maxDocs");

const projectWindow = document.getElementById("projectWindow");
const projectTitle = document.getElementById("projectTitle");
const projectContent = document.getElementById("projectContent");
const projectToolbar = document.getElementById("projectToolbar");
const projectUrl = document.getElementById("projectUrl");
const copyProjectLink = document.getElementById("copyProjectLink");
const closeProject = document.getElementById("closeProject");
const minProject = document.getElementById("minProject");
const maxProject = document.getElementById("maxProject");

// ===== BRING TO FRONT (cho nhiều cửa sổ) =====
let zCounter = 100;
function bringToFront(win) {
  win.style.zIndex = ++zCounter;
}
document.querySelectorAll(".window").forEach(win => {
  win.addEventListener("mousedown", () => bringToFront(win));
});

// ===== NÚT TASKBAR (giống Music) =====
const tbItems = document.getElementById("taskbarItems");

function addTaskbarBtn(win, label) {
  if (win._tbBtn) {            // đã có thì chỉ cập nhật nhãn
    win._tbBtn.textContent = label;
    return win._tbBtn;
  }
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.onclick = () => {
    const covered = Array.from(document.querySelectorAll(".window")).some(other =>
      other.style.display !== "none" && Number(other.style.zIndex) > Number(win.style.zIndex)
    );
    if (win.style.display === "none" || covered) {
      win.style.display = "flex";
      bringToFront(win);
    } else {
      win.style.display = "none";
    }
  };
  tbItems.appendChild(btn);
  if (mobileMode.matches) tbItems.scrollLeft = tbItems.scrollWidth;
  win._tbBtn = btn;
  return btn;
}

function removeTaskbarBtn(win) {
  if (win._tbBtn) {
    win._tbBtn.remove();
    win._tbBtn = null;
  }
}

// ===== PROJECT EXPLORER =====
const docsTech = document.getElementById("docsTech");
const docsPreview = document.getElementById("docsPreview");
const docsOpen = document.getElementById("docsOpen");
const secretFile = { id: "secret", name: "secret.txt" };
let selectedFile = projects[0];

function projectIcon(file) {
  if (file === secretFile) return '<img class="project-icon" src="' + DOC_ICON + '" alt="">';
  return `<svg class="project-icon" viewBox="0 0 32 32" aria-hidden="true">
    <use href="/pictures/projects.svg#${file.id}"></use>
  </svg>`;
}

function projectHeader(file) {
  return `<div class="project-header">
    ${projectIcon(file)}
    <div class="project-headtext">
      <div class="project-name">${file.name}</div>
      ${file.status ? '<span class="project-status">' + file.status + '</span>' : ''}
    </div>
  </div>`;
}

function projectTags(file) {
  return '<div class="project-tags">' +
    file.tech.map(t => '<span class="tag">' + t + '</span>').join("") + '</div>';
}

function projectLinks(file) {
  let links = `<a class="link-btn" href="${file.repo}" target="_blank" rel="noopener">View on GitHub</a>`;
  if (file.advisory) {
    links += `<a class="link-btn" href="${file.advisory}" target="_blank" rel="noopener">Advisory</a>`;
  }
  if (file.writeup) {
    links += `<a class="link-btn" href="/blog/${file.writeup}.md" data-open-writeup="${file.writeup}">Read write-up</a>`;
  }
  return '<div class="project-links">' + links + '</div>';
}

function selectFile(item, file) {
  selectedFile = file;
  docsGrid.querySelectorAll(".selected").forEach(el => {
    el.classList.remove("selected");
    el.setAttribute("aria-pressed", "false");
  });
  item.classList.add("selected");
  item.setAttribute("aria-pressed", "true");
  docsPreview.innerHTML = projectHeader(file) + (file === secretFile
    ? '<p>Text document</p>'
    : '<p>' + file.summary + '</p>' + projectTags(file) + projectLinks(file));
  docsPreview.scrollTop = 0;
  docsOpen.textContent = file === secretFile ? "Open in Notepad" : "Open project";
}

function openSelectedFile() {
  if (selectedFile === secretFile) openTextFile(secretFile.name, "i'm single");
  else openProject(selectedFile.id);
  projectContent.focus({ preventScroll: true });
}

function fileSubtitle(file, tech) {
  if (file === secretFile) return "Text document";
  const tags = file.tech.slice(0, 3);
  if (tech && !tags.includes(tech)) tags[2] = tech;
  return tags.join(" · ");
}

function renderDocsGrid() {
  const tech = docsTech.value;
  const files = tech ? projects.filter(p => p.tech.includes(tech)) : [...projects, secretFile];
  if (!files.includes(selectedFile)) selectedFile = files[0];
  docsGrid.innerHTML = "";
  for (const file of files) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "docs-item";
    item.dataset.id = file.id;
    item.setAttribute("aria-pressed", "false");
    item.innerHTML = projectIcon(file) +
      `<span>${file.name}<small>${fileSubtitle(file, tech)}</small></span>`;
    item.onclick = event => {
      selectFile(item, file);
      // Keyboard activation and touch open directly. A mouse click previews.
      if (mobileMode.matches || event.detail === 0 || event.pointerType === "touch") openSelectedFile();
    };
    item.ondblclick = () => { if (!mobileMode.matches) openSelectedFile(); };
    docsGrid.appendChild(item);
    if (file === selectedFile) selectFile(item, file);
  }
  docsStatus.textContent = tech
    ? `${files.length} of ${projects.length} projects`
    : `${projects.length} projects`;
}

for (const tech of [...new Set(projects.flatMap(p => p.tech))].sort((a, b) => a.localeCompare(b))) {
  const option = document.createElement("option");
  option.value = tech;
  option.textContent = tech;
  docsTech.appendChild(option);
}
docsTech.onchange = renderDocsGrid;
docsOpen.onclick = openSelectedFile;

docsGrid.addEventListener("keydown", event => {
  const items = Array.from(docsGrid.children);
  const index = items.indexOf(event.target);
  if (index < 0) return;
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  const item = items[next];
  if (!item) return;
  item.focus();
  selectFile(item, findProject(item.dataset.id) || secretFile);
});

// Keep existing portfolio bookmarks working. Copy the repository URL from the CV.
const projectHash = p => "#project/" + p.id;
let copyTimer;

function showProjectLink(project) {
  clearTimeout(copyTimer);
  copyProjectLink.textContent = "Copy link";
  projectToolbar.hidden = !project;
  const hash = project ? projectHash(project) : "";
  projectUrl.value = project?.repo || "";
  if (location.hash.startsWith("#project/") && location.hash !== hash) {
    history.replaceState(history.state, "", location.href.split("#")[0] + hash);
  }
}

projectUrl.onclick = () => projectUrl.select();
copyProjectLink.onclick = async () => {
  const url = projectUrl.value;
  try {
    await navigator.clipboard.writeText(url);
    if (projectUrl.value !== url) return;
    copyProjectLink.textContent = "Copied!";
  } catch {
    if (projectUrl.value !== url) return;
    projectUrl.focus();
    projectUrl.select();
    copyProjectLink.textContent = "Selected";
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { copyProjectLink.textContent = "Copy link"; }, 2000);
};

function openLinkedProject() {
  if (!location.hash.startsWith("#project/")) return;
  const file = findProject(location.hash.slice("#project/".length));
  if (!file) return;
  if (!file.tech.includes(docsTech.value)) docsTech.value = "";
  selectedFile = file;
  renderDocsGrid();
  openDocsWindow();
  openSelectedFile();
}

// ===== MỞ FILE TEXT (Notepad) =====
function openTextFile(filename, content) {
  showProjectLink(null);
  projectTitle.textContent = filename + " — Notepad";
  projectContent.innerHTML = '<div class="txt-file"></div>';
  projectContent.querySelector(".txt-file").textContent = content;
  projectContent.scrollTop = 0;

  projectWindow.style.display = "flex";
  bringToFront(projectWindow);
  addTaskbarBtn(projectWindow, "📄 " + filename);
}

// ===== MỞ CHI TIẾT DỰ ÁN =====
function openProject(id) {
  const p = findProject(id);
  if (!p) return;

  showProjectLink(p);
  projectTitle.textContent = p.name;

  let html = projectHeader(p);

  // overview
  html += '<fieldset><legend>Overview</legend><p>' + p.summary + '</p></fieldset>';

  html += '<fieldset><legend>Links</legend>' + projectLinks(p) + '</fieldset>';

  // highlights
  html += '<fieldset><legend>Highlights</legend><ul class="project-bullets">';
  p.bullets.forEach(b => { html += '<li>' + b + '</li>'; });
  html += '</ul></fieldset>';

  html += '<fieldset><legend>Tech</legend>' + projectTags(p) + '</fieldset>';

  projectContent.innerHTML = html;
  projectContent.scrollTop = 0;

  projectWindow.style.display = "flex";
  bringToFront(projectWindow);
  addTaskbarBtn(projectWindow, "📄 " + p.name);
}

// ===== MỞ / ĐÓNG PROJECTS =====
function openDocsWindow() {
  docsWindow.style.display = "flex";
  bringToFront(docsWindow);
  addTaskbarBtn(docsWindow, "📁 Projects");
  if (!mobileMode.matches) docsGrid.querySelector(".selected")?.focus();
}

docsIcon.onclick = openDocsWindow;

// Close: ẩn + bỏ nút taskbar | Minimize: chỉ ẩn (giữ nút để bật lại)
closeDocs.onclick = () => { docsWindow.style.display = "none"; removeTaskbarBtn(docsWindow); };
minDocs.onclick = () => { docsWindow.style.display = "none"; };

closeProject.onclick = () => {
  showProjectLink(null);
  projectWindow.style.display = "none";
  removeTaskbarBtn(projectWindow);
  if (docsWindow.style.display !== "none") {
    bringToFront(docsWindow);
    docsGrid.querySelector(".selected")?.focus();
  }
};
document.getElementById("backToProjects").onclick = () => {
  closeProject.onclick();
  if (docsWindow.style.display === "none") openDocsWindow();
};
projectWindow.addEventListener("keydown", event => {
  if (event.key === "Escape") closeProject.onclick();
});
minProject.onclick = () => { projectWindow.style.display = "none"; };

// ===== LINK "Đọc WriteUp" TRONG PROJECT -> MỞ CỬA SỔ WRITEUP =====
function openProjectWriteup(event) {
  const link = event.target.closest("[data-open-writeup]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (event.currentTarget === projectContent) projectWindow.style.display = "none";
  openBlogWindow(link.dataset.openWriteup);
}
docsPreview.addEventListener("click", openProjectWriteup);
projectContent.addEventListener("click", openProjectWriteup);

// ===== KÉO DI CHUYỂN (dùng makeDraggable từ drag.js) =====
makeDraggable(docsWindow, document.getElementById("docsWindowHeader"));
makeDraggable(projectWindow, document.getElementById("projectWindowHeader"));

// ===== PHÓNG TO / THU VỀ (dùng makeMaximizable từ resize.js) =====
makeMaximizable(docsWindow, maxDocs);
makeMaximizable(projectWindow, maxProject);

// ===== KHỞI TẠO =====
renderDocsGrid();
window.addEventListener("hashchange", openLinkedProject);
openLinkedProject();
