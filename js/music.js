// ===== ELEMENTS =====
const musicDesktopIcon = document.getElementById("musicDesktopIcon");
const musicWindow = document.getElementById("musicWindow");
const closeMusic = document.getElementById("closeMusic");


let videoPlayer = document.getElementById("videoPlayer");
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

// Thứ tự các ô từ trên xuống trong music-previews.webp, độc lập với thứ tự phát.
// Mỗi ô 168 × 126, gấp 3 lần kích thước hiển thị trong playlist.
const PREVIEW_FILES = [
    "Avicii-Without You.mp4",
    "Coldplay-Yellow.mp4",
    "Coldplay-Everglow.mp4",
    "Avicii-Dear Boy.mp4",
    "Avicii-Wake Me Up.mp4",
    "Coldplay-Every Teardrop Is a Waterfall.mp4",
    "Cá hồi hoang - 5AM.mp4",
];

function buildPlaylist(names) {
    return [...names].sort((a, b) => {
        const pa = PRIORITY_ORDER.indexOf(a);
        const pb = PRIORITY_ORDER.indexOf(b);
        if (pa !== -1 && pb !== -1) return pa - pb; // cả 2 đều ghim -> theo đúng thứ tự ghim
        if (pa !== -1) return -1;                   // chỉ a ghim -> a lên trước
        if (pb !== -1) return 1;                     // chỉ b ghim -> b lên trước
        return a.localeCompare(b);          // còn lại theo alphabet
    }).map(name => MUSIC_DIR + "/" + name);
}

let playlist = buildPlaylist(PREVIEW_FILES);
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
    }, {
        root: playlistEl.parentElement,
        // Chuẩn bị ảnh trước khoảng 6 dòng khi cuộn danh sách YouTube.
        rootMargin: limitMusicData() ? "60px 0px" : "320px 0px"
    });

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

function limitMusicData() {
    const connection = navigator.connection;
    return connection?.saveData || connection?.effectiveType === "2g" ||
        connection?.effectiveType === "slow-2g";
}

// Ảnh bìa gốc nằm ngoài MP4 để trình duyệt đọc được khung hình đầu tiên sớm hơn.
// Chỉ cung cấp ảnh cho trình điều khiển nhạc của hệ thống sau khi đã phát.
const albumCovers = new Map([
    ["Avicii-Without You.mp4", "Avicii-Without You.png"],
    ["Coldplay-Yellow.mp4", "Coldplay-Yellow.png"],
    ["Coldplay-Everglow.mp4", "Coldplay-Everglow.jpg"],
    ["Avicii-Dear Boy.mp4", "Avicii-Dear Boy.png"],
    ["Avicii-Wake Me Up.mp4", "Avicii-Wake Me Up.png"],
]);

function updateMusicMetadata() {
    if (!navigator.mediaSession || typeof MediaMetadata === "undefined") return;
    const src = playlist[loadedIndex];
    if (!src) return;
    const cover = albumCovers.get(src.slice(MUSIC_DIR.length + 1));
    const artwork = cover && !limitMusicData()
        ? [{ src: "/pictures/music-covers/" + encodeURIComponent(cover), sizes: "1280x720" }]
        : [];
    navigator.mediaSession.metadata = new MediaMetadata({ ...parseTrack(src), artwork });
}

// Mỗi file có một video tạm dừng ở giây 0. Khi chọn bài, dùng lại chính
// phần tử đã nạp để giữ cả bộ đệm lẫn khung hình đầu tiên.
const preparedVideos = new Map();

function releaseVideo(player) {
    player.pause();
    player.removeAttribute("src");
    player.load();
}

function clearPreparedVideos() {
    preparedVideos.forEach(releaseVideo);
    preparedVideos.clear();
}

// Khung phát không bị thay khi chuyển bài. Dùng lại thanh điều khiển gốc,
// kể cả khi trỏ vào vùng đen hai bên video.
const videoFrame = document.querySelector("#musicWindow .video-wrapper");
const hoverControls = matchMedia("(hover: hover) and (pointer: fine)");
let controlsTimer;
let pointerY;

function showVideoControls() {
    clearTimeout(controlsTimer);
    if (!videoPlayer.controls) videoPlayer.controls = true;
}

function scheduleControlsHide(event) {
    if (event?.type === "pointerleave") {
        pointerY = undefined;
        if (!videoPlayer.controls) return;
    } else if (event) {
        pointerY = event.clientY;
    }
    showVideoControls();
    const player = videoPlayer;
    if (!hoverControls.matches || player.paused || player.videoHeight === 0 ||
        player.style.display === "none" || document.fullscreenElement ||
        (event?.pointerType && event.pointerType !== "mouse") || event?.buttons) return;

    controlsTimer = setTimeout(() => {
        if (player !== videoPlayer || player.paused || player.style.display === "none" ||
            document.fullscreenElement || player.matches(":focus-visible")) return;
        // Không ẩn lúc người dùng đang chọn âm lượng hoặc tua.
        if (pointerY != null && pointerY >= player.getBoundingClientRect().bottom - 72) return;
        player.controls = false;
    }, 2200);
}

videoFrame.addEventListener("pointerenter", scheduleControlsHide);
videoFrame.addEventListener("pointermove", scheduleControlsHide);
videoFrame.addEventListener("pointerleave", scheduleControlsHide);
videoFrame.addEventListener("pointerdown", showVideoControls);
videoFrame.addEventListener("focusin", showVideoControls);
videoFrame.addEventListener("keydown", showVideoControls);
hoverControls.addEventListener("change", showVideoControls);
document.addEventListener("fullscreenchange", showVideoControls);

function bindPlayer(player) {
    player.tabIndex = 0;
    player.addEventListener("canplay", () => {
        // Hạn chế tải tiếp các bài chờ khi đã có đủ dữ liệu để bắt đầu.
        if (player !== videoPlayer) player.preload = "metadata";
    });
    player.addEventListener("playing", () => {
        if (player !== videoPlayer || player.paused) return;
        scheduleControlsHide();
        updateMusicMetadata();
    });
    player.addEventListener("pause", () => {
        if (player === videoPlayer) showVideoControls();
    });
    player.addEventListener("ended", () => {
        if (player === videoPlayer && player.ended && player.style.display !== "none") {
            nextBtn.onclick();
        }
    });
    player.addEventListener("error", () => {
        // Lỗi khi nạp trước: để lần bấm sau tải lại từ nguồn.
        for (const [src, entry] of preparedVideos) {
            if (entry === player) preparedVideos.delete(src);
        }
    });
}

function preparePlaylistVideos() {
    if (musicWindow.style.display === "none" || document.hidden || limitMusicData()) return;
    for (const src of playlist) {
        if (src === playlist[loadedIndex] || preparedVideos.has(src)) continue;
        const player = document.createElement("video");
        player.playsInline = true;
        player.controls = true;
        player.muted = true;
        player.preload = "auto";
        bindPlayer(player);
        preparedVideos.set(src, player);
        player.src = encodeURI(src);
    }
}

function switchVideo(rawSrc) {
    showVideoControls();
    const old = videoPlayer;
    const oldSrc = playlist[loadedIndex];
    const prepared = preparedVideos.get(rawSrc);
    const pinned = document.fullscreenElement === old || document.pictureInPictureElement === old ||
        old.webkitDisplayingFullscreen;
    old.pause();
    preparedVideos.delete(rawSrc);

    // Chưa kịp nạp, đang tiết kiệm dữ liệu hoặc đang toàn màn hình/PiP.
    if (!prepared || prepared.error || pinned) {
        if (prepared) releaseVideo(prepared);
        old.src = encodeURI(rawSrc);
        if (!oldSrc) old.volume = volumeSlider.value || 0.5;
        return;
    }

    prepared.volume = old.volume;
    prepared.muted = old.muted;
    prepared.playbackRate = old.playbackRate;
    prepared.controls = true;
    prepared.preload = "auto";
    old.removeAttribute("id");
    prepared.id = "videoPlayer";
    videoPlayer = prepared;
    old.replaceWith(prepared);

    // Bài vừa nghe cũng sẵn sàng nếu người dùng chọn lại.
    if (oldSrc && !old.error && !limitMusicData()) {
        old.muted = true;
        old.preload = "metadata";
        if (old.currentTime !== 0) old.currentTime = 0;
        preparedVideos.set(oldSrc, old);
    } else {
        releaseVideo(old);
    }
}

// ===== ẢNH CHO VIDEO MỚI CHƯA CÓ TRONG MUSIC-PREVIEWS.WEBP =====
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
// Giữ nguyên mục YouTube khi GitHub báo danh sách file đã thay đổi.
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
        const row = PREVIEW_FILES.indexOf(src.slice(MUSIC_DIR.length + 1));
        if (row >= 0) {
            // object-fit: cover căn ảnh theo chiều rộng, chỉ để lộ đúng một ô.
            thumb.style.objectPosition = "center " + (100 * row / (PREVIEW_FILES.length - 1)) + "%";
            thumb.onerror = () => {
                thumb.onerror = null;
                thumb.src = "/pictures/CDPlayer_Icon.png";
            };
            thumb.src = "/pictures/music-previews.webp";
        } else {
            thumb.src = "/pictures/CDPlayer_Icon.png";
        }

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

        if (row < 0 && !limitMusicData() && /\.(mp4|webm)$/i.test(src)) {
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
    if (!playlist[index]) return;
    const replay = index === loadedIndex && !videoPlayer.error;
    currentIndex = index;
    loadVideo(index);
    // Chỉ tua về đầu khi phát lại. Giữ nguyên bộ đệm nếu video đã chờ ở giây 0.
    if (replay && videoPlayer.currentTime !== 0) videoPlayer.currentTime = 0;
    videoPlayer.play().catch(err => console.log("Play blocked:", err));
}

// ===== TỰ NẠP DANH SÁCH NHẠC TỪ GITHUB =====
async function loadMusicIndex() {
    if (musicIndexLoaded) return;

    const api = "https://api.github.com/repos/" + MUSIC_REPO + "/contents/" + MUSIC_DIR;
    let files;
    try {
        const res = await fetch(api, {
            headers: { Accept: "application/vnd.github+json" },
            priority: "low"
        });
        if (!res.ok) throw new Error("GitHub API " + res.status);
        const data = await res.json();
        files = data.filter(f => f.type === "file" && MUSIC_EXT_RE.test(f.name));
    } catch (e) {
        console.warn("Using bundled music list:", e);
        return;
    }

    const updated = buildPlaylist(files.map(f => f.name));
    musicIndexLoaded = true;
    if (updated.length === playlist.length && updated.every((src, i) => src === playlist[i])) return;

    // Vẫn giữ đúng bài đang phát nếu GitHub vừa thêm hoặc đổi thứ tự file.
    loadedIndex = updated.indexOf(playlist[loadedIndex]);
    currentIndex = Math.max(0, loadedIndex);
    playlist = updated;
    for (const [src, player] of preparedVideos) {
        if (playlist.includes(src)) continue;
        preparedVideos.delete(src);
        releaseVideo(player);
    }
    renderPlaylist();
    preparePlaylistVideos();
    if (playlistEl.querySelector(".yt-item.active")) return;
    if (loadedIndex >= 0) {
        setActiveTrack(loadedIndex);
    } else if (!playlist.length) {
        videoPlayer.pause();
        videoPlayer.removeAttribute("src");
        videoPlayer.load();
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
    const rawSrc = playlist[index];
    if (!rawSrc) return;
    if (index !== loadedIndex || videoPlayer.error) {
        switchVideo(rawSrc);
        loadedIndex = index;
    }

    nowPlayingText.textContent = "Now Playing – " + formatTrackName(rawSrc);
    setActiveTrack(index);
}

// Dùng chính trình phát để giữ bộ đệm. Không phát âm thanh trước khi bấm.
function prepareFirstTrack() {
    if (loadedIndex !== -1 || musicIndexLoaded || document.hidden || limitMusicData()) return;
    videoPlayer.preload = "auto";
    loadVideo(0);
}

// music.js chạy với defer. Nạp bài đầu ngay, không chờ ảnh nền và CV tải xong.
document.addEventListener("visibilitychange", () => {
    prepareFirstTrack();
    preparePlaylistVideos();
});

// ===== OPEN WINDOW =====
function openMusicWindow() {
    const wasHidden = musicWindow.style.display === "none";
    musicWindow.style.display = "flex";
    musicWindow.style.top = "120px";
    musicWindow.style.left = "120px";
    musicWindow.style.width = "1060px";
    musicWindow.style.height = "520px";
    bringToFront(musicWindow);
    addTaskbarBtn(musicWindow, "🎵 Music");

    if (wasHidden && playlist.length) playTrack(0);
    preparePlaylistVideos();
    if (!document.getElementById("youtubePlaylist")) {
        const script = document.createElement("script");
        script.id = "youtubePlaylist";
        script.fetchPriority = "low";
        script.src = "/js/youtube.js";
        script.onerror = () => script.remove();
        document.head.appendChild(script);
    }
    if (!musicIndexLoaded && !musicIndexRequest) {
        musicIndexRequest = loadMusicIndex().finally(() => { musicIndexRequest = null; });
    }
}

// ===== CLOSE WINDOW =====
closeMusic.onclick = () => {
    musicWindow.style.display = "none";
    showVideoControls();
    clearPreparedVideos();
    videoPlayer.pause();
    if (navigator.mediaSession) navigator.mediaSession.metadata = null;
    if (videoPlayer.readyState > 0) videoPlayer.currentTime = 0;

    removeTaskbarBtn(musicWindow);
};

// ===== DESKTOP ICON =====
// Chuẩn bị sẵn cả 7 ảnh bằng một file nhỏ.
bindPlayer(videoPlayer);
renderPlaylist();
prepareFirstTrack();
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
        playTrack(currentIndex);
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
    playTrack(currentIndex);
};

prevBtn.onclick = () => {
    if (!playlist.length) return;
    currentIndex--;
    if (currentIndex < 0) currentIndex = playlist.length - 1;
    playTrack(currentIndex);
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
