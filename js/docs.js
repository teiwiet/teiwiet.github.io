// docs.js — cửa sổ Projects và danh sách dự án lấy từ CV

// ===== DỮ LIỆU DỰ ÁN =====
const DOC_ICON = "/pictures/help_book_computer-0.png";

const projects = [
  {
    id: "firmware-exploit",
    name: "Firmware Exploitation Research",
    summary: "End-to-end security research on multiple MIPS-based routers — from hardware-level firmware extraction through emulation and analysis to working exploits.",
    bullets: [
      "Acquired firmware at the hardware level: after probing the PCB for UART and getting only garbled output, dumped firmware directly from SPI flash with a CH341A programmer instead of relying on vendor binaries.",
      "Unpacked filesystems with binwalk and emulated services in QEMU (user- & system-mode) for dynamic analysis; recovered hardcoded credentials and private keys via static analysis.",
      "Built working exploits for two known vulnerabilities: a command injection achieving arbitrary command execution (validated under GDB), and a stack buffer overflow in TP-Link WR740N httpd, assessed on a no-ASLR MIPS target."
    ],
    tech: ["MIPS", "Ghidra", "Binwalk", "QEMU", "GDB", "CH341A", "UART", "SPI flash"],
    // netgear/tplink writeup chưa viết riêng -> trỏ vào mục WriteUp trong site
    // thay vì link ngoài chết; thêm blog.id để trỏ thẳng bài cụ thể khi viết xong.
    links: [
      { label: "Read WriteUp", writeup: true }
    ]
  },
  {
    id: "binary-fuzzer",
    name: "Binary Fuzzer",
    summary: "Mutation-based firmware fuzzer written in Rust, targeting MIPS/ARM binaries via QEMU user-mode emulation.",
    bullets: [
      "Implemented a multi-strategy mutator (bit flip, byte flip, format string injection, path traversal, null bytes) with crash-driven corpus growth.",
      "Developed an ELF static analyzer that scores and prioritizes high-risk binaries by dangerous function presence (strcpy, system, execve) and input entry points (recv, scanf).",
      "Designed a modular harness supporting both native and QEMU execution modes with configurable timeout handling."
    ],
    tech: ["Rust", "QEMU", "MIPS", "ARM", "ELF"],
    links: []
  },
  {
    id: "kprowl",
    name: "kprowl — eBPF Sandbox",
    summary: "An eBPF-based dynamic analysis sandbox (C + libbpf) that traces an untrusted binary's runtime behavior — process execution, file access, and network connections — without modifying the target or using a heavyweight VM.",
    bullets: [
      "Implemented process-tree scoping via a BPF hash map seeded before execve (pipe-synchronized fork/exec) and sched_process_fork propagation, isolating the target and its descendants from system-wide noise.",
      "Attached BPF programs to kernel tracepoints (execve, openat, connect, fork/exit), streaming events to user space through a BPF ring buffer with CO-RE for cross-kernel portability.",
      "Added structured JSON output, loader/runtime noise filtering, and a process-tree / timeline report."
    ],
    tech: ["C", "libbpf", "eBPF", "CO-RE", "Linux Kernel"],
    links: []
  },
  {
    id: "fw-analyzer",
    name: "Firmware Security Analyzer",
    summary: "An automated CLI firmware security analysis pipeline for IoT firmware.",
    bullets: [
      "Implemented firmware extraction and architecture detection (MIPS/ARM) using binwalk and ELF inspection.",
      "Built static scanners to detect hardcoded credentials, private keys, and unsafe functions in extracted filesystems.",
      "Implemented heuristics to identify command injection patterns and dangerous system calls.",
      "Detected embedded web servers and CGI endpoints, surfacing potential web attack surfaces."
    ],
    tech: ["Binwalk", "ELF", "MIPS", "ARM", "CLI"],
    links: []
  },
  {
    id: "os-dev",
    name: "OS Development",
    status: "Ongoing",
    summary: "A hobby x86 operating system built from scratch in C and Assembly.",
    bullets: [
      "Implemented bootloader interaction and early kernel initialization.",
      "Built simple framebuffer-based graphics modules for basic rendering.",
      "Exploring low-level system components and kernel architecture."
    ],
    tech: ["C", "Assembly", "x86", "Bare-metal"],
    links: []
  }
];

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
    : '<p>' + file.summary + '</p>' + projectTags(file));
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
  selectFile(item, projects.find(p => p.id === item.dataset.id) || secretFile);
});

// Share a project without including tracking parameters or the current filter.
const projectHash = p => "#project/" + p.id;
let copyTimer;

function showProjectLink(project) {
  clearTimeout(copyTimer);
  copyProjectLink.textContent = "Copy link";
  projectToolbar.hidden = !project;
  const hash = project ? projectHash(project) : "";
  projectUrl.value = project ? location.href.split(/[?#]/)[0] + hash : "";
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
  const file = projects.find(p => projectHash(p) === location.hash);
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
  const p = projects.find(x => x.id === id);
  if (!p) return;

  showProjectLink(p);
  projectTitle.textContent = p.name;

  let html = projectHeader(p);

  // overview
  html += '<fieldset><legend>Overview</legend><p>' + p.summary + '</p></fieldset>';

  // highlights
  html += '<fieldset><legend>Highlights</legend><ul class="project-bullets">';
  p.bullets.forEach(b => { html += '<li>' + b + '</li>'; });
  html += '</ul></fieldset>';

  html += '<fieldset><legend>Tech</legend>' + projectTags(p) + '</fieldset>';

  // links
  if (p.links && p.links.length) {
    html += '<fieldset><legend>Links</legend><div class="project-links">';
    p.links.forEach(l => {
      if (l.writeup) {
        html += '<a class="link-btn" href="#" data-open-writeup="' + (l.blogId || "") + '">' + l.label + '</a>';
      } else {
        html += '<a class="link-btn" href="' + l.url + '" target="_blank" rel="noopener">' + l.label + '</a>';
      }
    });
    html += '</div></fieldset>';
  }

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
projectContent.addEventListener("click", (e) => {
  const a = e.target.closest("[data-open-writeup]");
  if (!a) return;
  e.preventDefault();

  projectWindow.style.display = "none"; // nhường chỗ cho cửa sổ WriteUp
  openBlogWindow(); // định nghĩa trong blog.js

  const blogId = a.dataset.openWriteup;
  if (blogId) {
    // đợi index bài viết nạp xong (loadBlogIndex chạy async trong openBlogWindow) rồi mở đúng bài
    const tryOpen = () => {
      if (!blogIndexLoaded) { setTimeout(tryOpen, 150); return; }
      if (blogs.some(b => b.id === blogId)) openBlog(blogId);
    };
    tryOpen();
  }
});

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
