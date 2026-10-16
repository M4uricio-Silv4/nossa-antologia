const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const pad = (v) => String(v).padStart(2, "0");

/* Armazenamento seguro (não quebra se o navegador bloquear) */
const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignora */ } }
};

/* ---------- TOAST & PÉTALAS ---------- */
function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function petals(amount = 28) {
    for (let i = 0; i < amount; i++) {
        const p = document.createElement("span");
        p.className = "petal";
        p.style.left = `${Math.random() * 100}vw`;
        p.style.animationDelay = `${Math.random() * 0.9}s`;
        p.style.setProperty("--drift", `${Math.random() * 160 - 80}px`);
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 4800);
    }
}

/* ---------- CONTADOR ---------- */
function calendarDiff(from, to) {
    let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
    const anchor = new Date(from); anchor.setMonth(from.getMonth() + months);
    if (anchor > to) months--;
    return { years: Math.floor(months / 12), months: months % 12 };
}

function updateTimer() {
    const daysEl = $("#days");
    if (!daysEl) return;
    const start = CONFIG.startDate, now = new Date();
    const diff = Math.max(0, now - start);
    daysEl.textContent = Math.floor(diff / 86400000);
    $("#hours").textContent = pad(Math.floor(diff / 3600000) % 24);
    $("#minutes").textContent = pad(Math.floor(diff / 60000) % 60);
    $("#seconds").textContent = pad(Math.floor(diff / 1000) % 60);

    const note = $("#timeNote");
    if (!note) return;
    const { years, months } = calendarDiff(start, now);
    const parts = [];
    if (years) parts.push(`${years} ${years > 1 ? "anos" : "ano"}`);
    if (months) parts.push(`${months} ${months > 1 ? "meses" : "mês"}`);
    const day = start.getDate();
    let next = new Date(now.getFullYear(), now.getMonth(), day);
    if (next.getTime() + 86400000 <= now) next = new Date(now.getFullYear(), now.getMonth() + 1, day);
    const left = Math.ceil((next - now) / 86400000);
    const monthsary = (now.getDate() === day && now > start) ? "Hoje é dia 17: feliz mêsversário!"
        : `Próximo mêsversário em ${left} ${left === 1 ? "dia" : "dias"}.`;
    note.textContent = (parts.length ? `${parts.join(" e ")} juntos. ` : "") + monthsary;
}

/* Comemoração do 1 ano (uma vez por aparelho) */
function checkAnniversary() {
    if (!$("#days")) return;
    const oneYear = new Date(CONFIG.startDate); oneYear.setFullYear(oneYear.getFullYear() + 1);
    if (new Date() >= oneYear && !store.get("aniv1")) {
        store.set("aniv1", "1");
        setTimeout(() => { petals(60); showToast("Feliz 1 ano, meu amor! 💛"); }, 1200);
    }
}

/* ---------- CÁPSULA ---------- */
function renderCapsule(html) {
    $("#capsuleText").innerHTML = html;
    $("#capsuleBox").classList.add("opened");
    if (!store.get("capsulaAberta")) {
        store.set("capsulaAberta", "1");
        petals(40);
        showToast("A cápsula do tempo se abriu.");
    }
}

function updateCapsule() {
    const count = $("#capsuleCount");
    if (!count) return;
    const diff = CONFIG.capsuleDate - Date.now();

    if (diff <= 0) {
        if (updateCapsule.done) return;
        updateCapsule.done = true;
        clearInterval(updateCapsule.timer);
        if (CONFIG.capsuleOpenText) return renderCapsule(CONFIG.capsuleOpenText);
        /* O texto fica em outro arquivo, só carregado quando a data chega */
        const s = document.createElement("script");
        s.src = "assets/js/capsula.js";
        s.onload = () => renderCapsule(CONFIG.capsuleOpenText || "");
        s.onerror = () => { $("#capsuleText").textContent = "A cápsula já pode abrir, mas o texto ainda não chegou. Tente de novo em instantes."; updateCapsule.done = false; };
        document.head.appendChild(s);
        return;
    }
    const d = Math.floor(diff / 86400000), h = Math.floor(diff / 3600000) % 24, m = Math.floor(diff / 60000) % 60;
    count.innerHTML = `<span class="pill">${d} dias</span><span class="pill">${pad(h)} horas</span><span class="pill">${pad(m)} min</span>`;
}

/* ---------- CARTAS ---------- */
function setupLetters() {
    const list = $("#lettersList");
    if (!list || typeof LETTERS === "undefined") return;
    list.innerHTML = LETTERS.map((l, i) => `
        <article class="letter${i === 0 ? " open" : ""}">
            <button type="button" aria-expanded="${i === 0}" aria-controls="letter-${i}">${l.title}<span aria-hidden="true">+</span></button>
            <div class="letter-body" id="letter-${i}">
                <p class="letter-date">${l.date}</p>${l.body}<p class="letter-sign">${l.sign}</p>
            </div>
        </article>`).join("");

    list.addEventListener("click", (e) => {
        const btn = e.target.closest(".letter > button");
        if (!btn) return;
        const letter = btn.parentElement;
        const willOpen = !letter.classList.contains("open");
        $$(".letter").forEach((x) => { x.classList.remove("open"); x.firstElementChild.setAttribute("aria-expanded", "false"); });
        if (willOpen) {
            letter.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
            setTimeout(() => letter.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
        }
    });
}

/* ---------- MOTIVOS (sacola sem repetição) ---------- */
function setupReason() {
    const btn = $("#reasonButton");
    if (!btn) return;
    let bag = [];
    btn.addEventListener("click", () => {
        const el = $("#reasonText");
        if (!bag.length) {
            bag = [...CONFIG.reasons];
            for (let i = bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [bag[i], bag[j]] = [bag[j], bag[i]];
            }
            if (bag[0] === el.textContent && bag.length > 1) bag.push(bag.shift());
        }
        el.textContent = bag.shift();
    });
}

/* ---------- TEMA (lembra a escolha) ---------- */
function setupTheme() {
    const btn = $("#themeButton");
    if (!btn) return;
    const apply = (night) => {
        document.body.classList.toggle("is-night", night);
        btn.textContent = night ? "Dia" : "Noite";
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = night ? "#2C3540" : "#F5EDE3";
    };
    const saved = store.get("tema");
    apply(saved ? saved === "noite" : window.matchMedia("(prefers-color-scheme: dark)").matches);
    btn.addEventListener("click", () => {
        const night = !document.body.classList.contains("is-night");
        apply(night);
        store.set("tema", night ? "noite" : "dia");
    });
}

/* ---------- MIXTAPE ---------- */
function setupCassette() {
    const openBtn = $("#openPlayerBtn"), overlay = $("#mixtape-overlay");
    if (!openBtn || !overlay) return;

    const audio = new Audio(); audio.preload = "metadata";
    const wheels = $$(".wheel"), title = $("#track-title"), bar = $("#progress-bar");
    const cur = $("#current-time"), tot = $("#total-time");
    const bPlay = $("#btn-play"), bPrev = $("#btn-prev"), bNext = $("#btn-next"), bLoop = $("#btn-loop");
    const ul = $("#playlist-list");
    let index = 0, playing = false;

    const fmt = (s) => isNaN(s) ? "0:00" : `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

    CONFIG.playlist.forEach((song, i) => {
        const li = document.createElement("li");
        li.textContent = song.title; li.tabIndex = 0;
        const go = () => load(i, true);
        li.addEventListener("click", go);
        li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
        ul.appendChild(li);
    });

    function setPlaying(state) {
        playing = state;
        bPlay.textContent = state ? "⏸" : "▶";
        wheels.forEach((w) => w.classList.toggle("spinning", state));
    }
    function play() {
        audio.play().then(() => setPlaying(true)).catch(() => { setPlaying(false); showToast("Não consegui tocar essa música agora."); });
    }
    function pause() { audio.pause(); setPlaying(false); }

    function load(i, autoplay) {
        index = i;
        const song = CONFIG.playlist[i];
        audio.src = encodeURI(song.file);
        title.textContent = song.title;
        bar.value = 0; cur.textContent = "0:00"; tot.textContent = "0:00";
        $$(".playlist-list li").forEach((li, n) => li.classList.toggle("playing-now", n === i));
        if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: "Para Keliane" });
        autoplay ? play() : setPlaying(false);
    }

    const next = () => load((index + 1) % CONFIG.playlist.length, true);
    const prev = () => audio.currentTime > 3 ? (audio.currentTime = 0) : load((index - 1 + CONFIG.playlist.length) % CONFIG.playlist.length, true);

    bPlay.addEventListener("click", () => playing ? pause() : play());
    bNext.addEventListener("click", next);
    bPrev.addEventListener("click", prev);
    bLoop.addEventListener("click", () => {
        audio.loop = !audio.loop;
        bLoop.classList.toggle("active-loop", audio.loop);
        bLoop.setAttribute("aria-pressed", audio.loop);
        showToast(audio.loop ? "Música em repetição." : "Repetição desativada.");
    });
    if ("mediaSession" in navigator) {
        navigator.mediaSession.setActionHandler("nexttrack", next);
        navigator.mediaSession.setActionHandler("previoustrack", prev);
    }

    audio.addEventListener("ended", () => { if (!audio.loop) next(); });
    audio.addEventListener("error", () => { setPlaying(false); showToast(`Não achei o arquivo de "${CONFIG.playlist[index].title}".`); });
    audio.addEventListener("loadedmetadata", () => { bar.max = audio.duration; tot.textContent = fmt(audio.duration); });
    audio.addEventListener("timeupdate", () => { bar.value = audio.currentTime; cur.textContent = fmt(audio.currentTime); });
    bar.addEventListener("input", () => { audio.currentTime = bar.value; });

    const open = () => { overlay.classList.add("active"); $("#closePlayerBtn").focus(); };
    const close = () => { overlay.classList.remove("active"); openBtn.focus(); };
    openBtn.addEventListener("click", open);
    $("#closePlayerBtn").addEventListener("click", close);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay.classList.contains("active")) close(); });

    load(0, false);
}

/* ---------- REVEAL, TOPO, LIGHTBOX (álbuns) ---------- */
function setupReveal() {
    const items = $$(".reveal");
    if (!("IntersectionObserver" in window)) return items.forEach((i) => i.classList.add("visible"));
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); }
    }), { threshold: 0.02 });
    items.forEach((i) => obs.observe(i));
}

function setupToTop() {
    const btn = $("#toTop");
    if (!btn) return;
    window.addEventListener("scroll", () => btn.classList.toggle("show", window.scrollY > 900), { passive: true });
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

/* ---------- ÁLBUNS (gerados a partir de albuns.js) ---------- */
const IMG = "assets/img/";
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function setupAlbums() {
    if (typeof ALBUMS === "undefined") return;
    const grid = $("#albumGrid");
    if (grid) {
        grid.innerHTML = ALBUMS.map((a) => {
            const n = a.fotos.length, first = IMG + a.fotos[0][0];
            return `<a href="album.html?a=${a.id}" class="album-card">
                <div class="album-cover"><img src="${IMG + (a.capa || a.fotos[0][0])}" data-fallback="${first}" alt="${esc(a.titulo)}" loading="lazy"></div>
                <div class="album-info"><h3>${a.titulo}</h3><p>${a.descricao}</p><span class="pill">${n} ${n === 1 ? "foto" : "fotos"}</span></div></a>`;
        }).join("");
        /* Se a capa não existir, usa a primeira foto do álbum */
        $$("#albumGrid img[data-fallback]").forEach((img) =>
            img.addEventListener("error", () => { img.src = img.dataset.fallback; }, { once: true }));
    }
    const photos = $("#photoGrid");
    if (!photos) return;
    const album = ALBUMS.find((a) => a.id === new URLSearchParams(location.search).get("a"));
    if (!album) { photos.innerHTML = '<p class="time-note">Não encontrei esse álbum. <a href="albuns.html"><u>Voltar para os álbuns</u></a></p>'; return; }
    document.title = `${album.titulo} - Nossa Antologia`;
    $("#albumTitle").textContent = album.titulo;
    $("#albumIntro").textContent = album.intro || album.descricao;
    photos.innerHTML = album.fotos.map(([file, alt, date, note]) => `
        <figure class="photo-item"><img src="${IMG + file}" alt="${esc(alt)}" loading="lazy" decoding="async" tabindex="0">
        <figcaption>${[date, note].filter(Boolean).join(" · ")}</figcaption></figure>`).join("");
}

function setupLightbox() {
    const box = document.getElementById("lightbox");
    if (!box) return;
    const img = document.getElementById("lightbox-img"), cap = document.getElementById("lightbox-caption");
    const photos = $$(".photo-item img");
    let cur = 0, startX = 0;
    const close = () => box.classList.remove("active");
    const show = (i) => {
        cur = (i + photos.length) % photos.length;
        const p = photos[cur];
        img.src = p.src; img.alt = p.alt;
        cap.textContent = p.nextElementSibling ? p.nextElementSibling.textContent : "";
        box.classList.add("active");
    };
    photos.forEach((p, i) => {
        p.addEventListener("click", () => show(i));
        p.addEventListener("keydown", (e) => { if (e.key === "Enter") show(i); });
    });
    if (photos.length > 1) {
        [["prev", "‹", -1, "Foto anterior"], ["next", "›", 1, "Próxima foto"]].forEach(([c, t, d, label]) => {
            const b = document.createElement("button");
            b.className = `lb-nav lb-${c}`; b.textContent = t; b.setAttribute("aria-label", label);
            b.addEventListener("click", (e) => { e.stopPropagation(); show(cur + d); });
            box.appendChild(b);
        });
    }
    document.querySelector(".lightbox-close").addEventListener("click", close);
    box.addEventListener("click", (e) => { if (e.target === box) close(); });
    box.addEventListener("touchstart", (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (e) => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50 && photos.length > 1) show(cur + (dx < 0 ? 1 : -1));
    });
    window.addEventListener("keydown", (e) => {
        if (!box.classList.contains("active")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight" && photos.length > 1) show(cur + 1);
        if (e.key === "ArrowLeft" && photos.length > 1) show(cur - 1);
    });
}

/* ---------- INICIALIZAÇÃO ---------- */
setupTheme();
setupLetters();
setupReason();
setupCassette();
setupReveal();
setupToTop();
setupAlbums();
setupLightbox();

const petalBtn = $("#petalButton");
if (petalBtn) petalBtn.addEventListener("click", () => { petals(); showToast("Um abraço virtual, daqueles demorados."); });

updateTimer();
updateCapsule();
checkAnniversary();
setInterval(updateTimer, 1000);
updateCapsule.timer = setInterval(updateCapsule, 30000);

/* Easter egg: digite "teamo" */
let secret = "";
window.addEventListener("keydown", (e) => {
    if (!e.key || e.key.length !== 1) return;
    secret = (secret + e.key.toLowerCase()).slice(-5);
    if (secret === "teamo") { petals(); showToast("Você achou o segredo. Eu te amo muito!"); secret = ""; }
});