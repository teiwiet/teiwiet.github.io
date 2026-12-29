// ===== ELEMENTS =====
const musicDesktopIcon = document.getElementById("musicDesktopIcon");
const musicWindow = document.getElementById("musicWindow");
const closeMusic = document.getElementById("closeMusic");


const videoPlayer = document.getElementById("videoPlayer");
const nowPlayingText = document.getElementById("nowPlayingText");

const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");
const loopBtn = document.getElementById("loopBtn");
const volumeSlider = document.getElementById("volumeSlider");

// gắn vào window để youtube.js (file khác) đọc/ghi chung được trạng thái này
window.loopMode = false;
window.shuffleMode = false;
const playlistEl = document.getElementById("playlist");

// ===== PLAYLIST =====
// Tự liệt kê mọi file nhạc trong thư mục music/ trên GitHub, giống cơ chế WriteUp
// (blog.js) => chỉ cần thả file .mp4/.mp3/... vào music/, push lên là nó tự hiện.
const MUSIC_REPO = "teiwiet/teiwiet.github.io";
const MUSIC_DIR = "music";
const MUSIC_EXT_RE = /\.(mp4|webm|m4a|mp3|ogg)$/i;

// Ghim vài bài lên đầu playlist (đúng thứ tự liệt kê ở đây); bài không có trong list này
// thì xếp sau, theo alphabet như cũ. Thêm/bớt tên file ở đây để đổi thứ tự.
const PRIORITY_ORDER = [
    "Avicii-Without You.mp4",
    "Coldplay-Yellow.mp4",
    "Coldplay-Everglow.mp4",
];

let playlist = [];
let musicIndexLoaded = false;
let musicIndexRequest;

let currentIndex = 0;
let loadedIndex = -1; // bài đang nằm trong video (để khỏi nạp lại, giữ buffer)
// Share a single observer for local previews and YouTube metadata.
const trackLoaders = new Map();
const trackObserver = typeof IntersectionObserver === "undefined" ? null :
    new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const load = trackLoaders.get(entry.target);
            trackObserver.unobserve(entry.target);
            trackLoaders.delete(entry.target);
            if (load) load();
        }
    }, { root: playlistEl.parentElement, rootMargin: "60px 0px" });

function whenTrackVisible(item, load) {
    if (!trackObserver) return load();
    trackLoaders.set(item, load);
    trackObserver.observe(item);
}

// ===== PARSE TÊN BÀI =====
// "music/Avicii-Without You.mp4" -> { artist: "Avicii", title: "Without You" }
function parseTrack(rawSrc) {
    const fileName = rawSrc.split("/").pop().replace(/\.[^/.]+$/, "");
    const dash = fileName.indexOf("-");
    if (dash > 0) {
        return {
            artist: fileName.slice(0, dash).trim(),
            title: fileName.slice(dash + 1).trim()
        };
    }
    return { artist: "", title: fileName };
}

function formatTrackName(rawSrc) {
    const { artist, title } = parseTrack(rawSrc);
    return artist ? artist + " – " + title : title;
}

// ===== TỰ BẮT THUMBNAIL TỪ VIDEO =====
// Decode one preview at a time and release the video as soon as it is drawn.
let thumbnailQueue = Promise.resolve();
function generateThumbnail(rawSrc, imgEl, done) {
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "metadata";
    v.playsInline = true;
    const cleanup = () => {
        clearTimeout(timeout);
        v.onloadedmetadata = v.onseeked = v.onerror = null;
        v.removeAttribute("src");
        v.load();
        done();
    };
    const timeout = setTimeout(cleanup, 8000);
    v.onloadedmetadata = () => {
        // tua tới ~ giây thứ 3 (hoặc giữa bài nếu ngắn hơn)
        const t = Math.min(3, (v.duration || 6) / 2);
        try { v.currentTime = t; } catch (e) { cleanup(); }
    };

    v.onseeked = () => {
        try {
            const canvas = document.createElement("canvas");
            canvas.width = 80;
            canvas.height = 60;
            canvas.getContext("2d").drawImage(v, 0, 0, canvas.width, canvas.height);
            imgEl.src = canvas.toDataURL("image/jpeg", 0.7);
        } catch (e) {
            console.log("Thumb fail:", rawSrc, e);
        }
        cleanup();
    };
    v.onerror = cleanup;
    v.src = encodeURI(rawSrc);
}

function queueThumbnail(item, src, thumb) {
    whenTrackVisible(item, () => {
        thumbnailQueue = thumbnailQueue.then(() => {
            if (trackObserver && !item.getClientRects().length) {
                queueThumbnail(item, src, thumb);
                return;
            }
            return new Promise(done => generateThumbnail(src, thumb, done));
        });
    });
}

// ===== RENDER PLAYLIST =====
// Chỉ xoá/vẽ lại các mục mp4 (KHÔNG đụng vào .yt-item) — playlist giờ tải bất đồng bộ
// (chờ GitHub API) nên có thể chạy sau khi youtube.js đã chèn sẵn các bài YouTube vào
// cùng <ul>; xoá hết innerHTML sẽ mất luôn mấy bài đó.
function renderPlaylist() {
    playlistEl.querySelectorAll(".playlist-item:not(.yt-item)").forEach(el => el.remove());
    const firstYt = playlistEl.querySelector(".yt-item"); // mốc để chèn mp4 lên trước, giữ đúng thứ tự cũ

    playlist.forEach((src, i) => {
        const { artist, title } = parseTrack(src);

        const li = document.createElement("li");
        li.className = "playlist-item";
        li.dataset.index = i;

        const thumb = document.createElement("img");
        thumb.className = "pl-thumb";
        thumb.alt = "";
        thumb.src = "/pictures/CDPlayer_Icon.png";

        const meta = document.createElement("div");
        meta.className = "pl-meta";
        meta.innerHTML =
            '<span class="pl-name">' + title + '</span>' +
            (artist ? '<span class="pl-artist">' + artist + '</span>' : '');

        li.appendChild(thumb);
        li.appendChild(meta);

        // 1 click chọn + phát luôn cho đỡ phải double click
        li.onclick = () => playTrack(i);
        playlistEl.insertBefore(li, firstYt); // firstYt = null -> insertBefore hoạt động như appendChild

        if (!navigator.connection?.saveData && /\.(mp4|webm)$/i.test(src)) {
            queueThumbnail(li, src, thumb);
        }
    });
}

// ===== HIGHLIGHT BÀI ĐANG PHÁT =====
function setActiveTrack(index) {
    playlistEl.querySelectorAll(".playlist-item").forEach(item => {
        item.classList.toggle("active", Number(item.dataset.index) === index);
    });
}

// ===== CHỌN & PHÁT 1 BÀI BẤT KỲ =====
function playTrack(index) {
    currentIndex = index;
    loadVideo(index);            // no-op nếu bài đã nạp sẵn
    videoPlayer.currentTime = 0; // bấm chọn thì luôn phát lại từ đầu
    videoPlayer.play().catch(err => console.log("Play blocked:", err));
}

// ===== TỰ NẠP DANH SÁCH NHẠC TỪ GITHUB =====
async function loadMusicIndex() {
    if (musicIndexLoaded) return;

    nowPlayingText.textContent = "Đang tải danh sách nhạc…";

    const api = "https://api.github.com/repos/" + MUSIC_REPO + "/contents/" + MUSIC_DIR;
    let files;
    try {
        const res = await fetch(api, { headers: { Accept: "application/vnd.github+json" } });
        if (!res.ok) throw new Error("GitHub API " + res.status);
        const data = await res.json();
        files = data.filter(f => f.type === "file" && MUSIC_EXT_RE.test(f.name));
    } catch (e) {
        if (!playlistEl.querySelector(".yt-item.active")) nowPlayingText.textContent = "Không tải được danh sách nhạc";
        console.error("Music index fetch failed:", e);
        return;
    }

    files.sort((a, b) => {
        const pa = PRIORITY_ORDER.indexOf(a.name);
        const pb = PRIORITY_ORDER.indexOf(b.name);
        if (pa !== -1 && pb !== -1) return pa - pb; // cả 2 đều ghim -> theo đúng thứ tự ghim
        if (pa !== -1) return -1;                   // chỉ a ghim -> a lên trước
        if (pb !== -1) return 1;                     // chỉ b ghim -> b lên trước
        return a.name.localeCompare(b.name);          // còn lại theo alphabet
    });
    playlist = files.map(f => MUSIC_DIR + "/" + f.name);
    musicIndexLoaded = true;

    renderPlaylist();
    if (playlistEl.querySelector(".yt-item.active")) return;
    if (!playlist.length) {
        nowPlayingText.textContent = "Chưa có file nhạc nào trong /" + MUSIC_DIR;
    } else if (musicWindow.style.display !== "none") {
        playTrack(0);
    } else if (musicWindow._tbBtn) {
        // Minimized while the index loaded. Keep Play usable without starting audio.
        loadVideo(0);
    }
}

// ===== LOAD VIDEO =====
function loadVideo(index) {
    if (!playlist.length) return;

    // đã nạp đúng bài này rồi -> giữ nguyên buffer, không tải lại
    if (index === loadedIndex) {
        setActiveTrack(index);
        return;
    }

    const rawSrc = playlist[index];
    const src = encodeURI(rawSrc);

    videoPlayer.pause();
    videoPlayer.src = src;
    videoPlayer.load();
    videoPlayer.currentTime = 0;
    videoPlayer.volume = volumeSlider.value || 0.5;

    nowPlayingText.textContent = "Now Playing – " + formatTrackName(rawSrc);
    setActiveTrack(index);
    loadedIndex = index;

    console.log("Loaded:", src);
}

// ===== OPEN WINDOW =====
function openMusicWindow() {
    musicWindow.style.display = "flex";
    musicWindow.style.top = "120px";
    musicWindow.style.left = "120px";
    musicWindow.style.width = "1060px";
    musicWindow.style.height = "520px";
    bringToFront(musicWindow);
    addTaskbarBtn(musicWindow, "🎵 Music");

    if (!document.getElementById("youtubePlaylist")) {
        const script = document.createElement("script");
        script.id = "youtubePlaylist";
        script.src = "/js/youtube.js";
        script.onerror = () => script.remove();
        document.head.appendChild(script);
    }
    if (musicIndexLoaded) {
        if (playlist.length) playTrack(0);
    } else if (!musicIndexRequest) {
        musicIndexRequest = loadMusicIndex().finally(() => { musicIndexRequest = null; });
    }
}

// ===== CLOSE WINDOW =====
closeMusic.onclick = () => {
    musicWindow.style.display = "none";
    videoPlayer.pause();
    videoPlayer.currentTime = 0;

    removeTaskbarBtn(musicWindow);
};

// ===== DESKTOP ICON =====
musicDesktopIcon.onclick = openMusicWindow;

// ===== PLAYER CONTROLS =====
playBtn.onclick = () => videoPlayer.play();
pauseBtn.onclick = () => videoPlayer.pause();

volumeSlider.oninput = (e) => {
    videoPlayer.volume = e.target.value;
};

// ===== NEXT / PREV =====
// (nếu youtube.js load được thì nó sẽ đè nextBtn.onclick bằng bản gộp cả YouTube,
// bản này chỉ chạy khi không có youtube.js hoặc playlist chỉ toàn mp4)
nextBtn.onclick = () => {
    if (!playlist.length) return;
    if (window.loopMode) {
        videoPlayer.currentTime = 0;
        videoPlayer.play().catch(() => {});
        return;
    }
    if (window.shuffleMode && playlist.length > 1) {
        let r;
        do { r = Math.floor(Math.random() * playlist.length); } while (r === currentIndex);
        currentIndex = r;
    } else {
        currentIndex++;
        if (currentIndex >= playlist.length) currentIndex = 0;
    }
    loadVideo(currentIndex);
    videoPlayer.play();
};

prevBtn.onclick = () => {
    if (!playlist.length) return;
    currentIndex--;
    if (currentIndex < 0) currentIndex = playlist.length - 1;
    loadVideo(currentIndex);
    videoPlayer.play();
};

// ===== SHUFFLE / LOOP TOGGLE =====
loopBtn.onclick = () => {
    window.loopMode = !window.loopMode;
    loopBtn.classList.toggle("active", window.loopMode);
};

shuffleBtn.onclick = () => {
    window.shuffleMode = !window.shuffleMode;
    shuffleBtn.classList.toggle("active", window.shuffleMode);
};

// ===== AUTO NEXT =====
videoPlayer.addEventListener("ended", () => {
    nextBtn.onclick();
});

// ===== DEBUG =====
videoPlayer.addEventListener("error", () => {
    console.error("VIDEO ERROR:", videoPlayer.error);
});

videoPlayer.addEventListener("loadeddata", () => {
    console.log("READY:", videoPlayer.src);
});

const minMusic = document.getElementById("minMusic");
const maxMusic = document.getElementById("maxMusic");

let isMaximized = false;

let prevState = {
    width: "",
    height: "",
    top: "",
    left: ""
};
maxMusic.onclick = () => {
    if (!isMaximized) {
        // lưu trạng thái cũ
        prevState = {
            width: musicWindow.style.width,
            height: musicWindow.style.height,
            top: musicWindow.style.top,
            left: musicWindow.style.left
        };

        // full screen
        musicWindow.style.top = "0px";
        musicWindow.style.left = "0px";
        musicWindow.style.width = "100vw";
        musicWindow.style.height = "calc(100vh - 40px)"; // trừ taskbar

        isMaximized = true;
    } else {
        // restore
        musicWindow.style.width = prevState.width;
        musicWindow.style.height = prevState.height;
        musicWindow.style.top = prevState.top;
        musicWindow.style.left = prevState.left;

        isMaximized = false;
    }
};
minMusic.onclick = () => {
    musicWindow.style.display = "none";
};
