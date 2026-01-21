import { books } from "./BS_books.js";

const MAX_PER_SLOT = 2;

const COVER_DIR = "./media/covers";
function coverPath(isbn) {
    return `${COVER_DIR}/${isbn}.jpeg`;
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
}

function makeTextCoverDataUrl(title, author = "") {
    const safeTitle = escapeHtml(title);
    const safeAuthor = escapeHtml(author);

    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800">
    <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#f1f0e4"/>
        </linearGradient>
    </defs>

    <rect width="100%" height="100%" fill="url(#bg)"/>

    <rect x="36" y="36" width="528" height="728" rx="22"
            fill="#ffffff" opacity="0.7"/>

    <!-- 상단 라인 -->
    <line x1="90" y1="150" x2="510" y2="150"
            stroke="#6A9C89" stroke-width="3"/>

    <!-- 제목 (두 줄 대응) -->
    <foreignObject x="100" y="200" width="400" height="300">
        <div xmlns="http://www.w3.org/1999/xhtml"
                style="
                font-size:70px;
                font-weight:700;
                font-family:system-ui, sans-serif;
                color:#3E3F29;
                text-align:center;
                line-height:1.3;
                word-break:keep-all;
                ">
            ${safeTitle}
        </div>
    </foreignObject>

    <!-- 저자 -->
    <text x="300" y="460"
            text-anchor="middle"
            font-size="20"
            fill="#555">
        ${safeAuthor}
    </text>
</svg>
`.trim();

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getCoverSrc(book) {
    if (book.coverType === "text") {
        return makeTextCoverDataUrl(book.title, book.author);
    }
    return coverPath(book.isbn);
}

const SLOTS = [
    // Row 1
    { id: "R1C1", left: 4.5, top: 6, width: 14, height: 14.2 },
    { id: "R1C2", left: 22.7, top: 6, width: 14, height: 14.2 },
    { id: "R1C3_SPECIAL", left: 41.3, top: 10, width: 17, height: 18 },
    { id: "R1C4", left: 63.3, top: 6, width: 14, height: 14.2 },
    { id: "R1C5", left: 81.4, top: 6, width: 14, height: 14.2 },

    // Row 2
    { id: "R2C1", left: 4.5, top: 23.5, width: 14, height: 14.2 },
    { id: "R2C2", left: 22.7, top: 23.5, width: 14, height: 14.2 },
    { id: "R2C4", left: 63.3, top: 23.5, width: 14, height: 14.2 },
    { id: "R2C5", left: 81.4, top: 23.5, width: 14, height: 14.2 },

    // Row 3
    { id: "R3C1", left: 4.5, top: 42.8, width: 14, height: 14.2 },
    { id: "R3C2", left: 22.7, top: 42.8, width: 14, height: 14.2 },
    { id: "R3C3_SPECIAL", left: 41.3, top: 38.8, width: 17, height: 18 },
    { id: "R3C4", left: 63.3, top: 42.8, width: 14, height: 14.2 },
    { id: "R3C5", left: 81.4, top: 42.8, width: 14, height: 14.2 },

    // Row 4
    { id: "R4C1", left: 4.5, top: 61, width: 14, height: 14.2 },
    { id: "R4C2", left: 22.7, top: 61, width: 14, height: 14.2 },
    { id: "R4C3", left: 41.8, top: 61, width: 16, height: 14.2 },
    { id: "R4C4", left: 63.3, top: 61, width: 14, height: 14.2 },
    { id: "R4C5", left: 81.4, top: 61, width: 14, height: 14.2 },

    // Row 5
    { id: "R5C1", left: 4.5, top: 79.7, width: 14, height: 14.2 },
    { id: "R5C2", left: 22.7, top: 79.7, width: 14, height: 14.2 },
    { id: "R5C3", left: 41.8, top: 79.7, width: 16, height: 14.2 },
    { id: "R5C4", left: 63.3, top: 79.7, width: 14, height: 14.2 },
    { id: "R5C5", left: 81.4, top: 79.7, width: 14, height: 14.2 },
];

let shelfGrid;
let onlyInStock = false;

function createSlots() {
    if (!shelfGrid) return [];

    shelfGrid.innerHTML = "";
    const slots = [];

    for (const s of SLOTS) {
        if (s.width <= 0 || s.height <= 0) continue;

        const slot = document.createElement("div");
        slot.className = "shelf-slot";
        slot.dataset.slotId = s.id;

        slot.style.left = `${s.left}%`;
        slot.style.top = `${s.top}%`;
        slot.style.width = `${s.width}%`;
        slot.style.height = `${s.height}%`;

        shelfGrid.appendChild(slot);
        slots.push(slot);
    }
    return slots;
}

function renderShelf() {
    if (!shelfGrid) return;

    const filtered = onlyInStock ? books.filter((b) => b.stock > 0) : books;
    const slots = createSlots();

    filtered.forEach((book, i) => {
        const slotIndex = Math.floor(i / MAX_PER_SLOT);
        if (slotIndex >= slots.length) return;

        const img = document.createElement("img");
        img.className = "shelf-book";
        img.src = getCoverSrc(book);
        img.alt = book.title;

        const tilt = i % 2 === 0 ? -1.5 : 1.5;
        img.style.transform = `rotate(${tilt}deg)`;

        slots[slotIndex].appendChild(img);
    });
}

export function initMain() {
    window.addEventListener("load", () => {
        shelfGrid = document.getElementById("shelfGrid");

        const scrollEl = document.querySelector(".shelf-scroll");
        scrollEl.scrollLeft = (scrollEl.scrollWidth - scrollEl.clientWidth) / 2;

        const rail = document.getElementById("scrollRail");
        const thumb = document.getElementById("scrollThumb");

        const clamp01 = (v) => Math.max(0, Math.min(1, v));

        function railGeom() {
            const r = rail.getBoundingClientRect();
            const tW = thumb.getBoundingClientRect().width;
            const maxThumbX = Math.max(0, r.width - tW);
            return { r, tW, maxThumbX };
        }

        function syncThumb() {
            const { r } = railGeom();
            const maxScroll = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
            const ratio = maxScroll === 0 ? 0 : scrollEl.scrollLeft / maxScroll;

            const minThumbW = 80;
            const propW = maxScroll === 0 ? r.width : (scrollEl.clientWidth / scrollEl.scrollWidth) * r.width;
            const thumbW = Math.max(minThumbW, Math.min(r.width, propW));
            thumb.style.width = `${thumbW}px`;

            const { maxThumbX: maxX2 } = railGeom();
            thumb.style.transform = `translateX(${ratio * maxX2}px)`;
        }

        function scrollToRatio(ratio) {
            const maxScroll = Math.max(0, scrollEl.scrollWidth - scrollEl.clientWidth);
            scrollEl.scrollLeft = clamp01(ratio) * maxScroll;
            syncThumb();
        }

        let railDragging = false;
        let railStartClientX = 0;
        let railStartThumbX = 0;

        rail.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            e.stopPropagation();

            railDragging = true;
            rail.setPointerCapture(e.pointerId);
            railStartClientX = e.clientX;

            const { r, tW, maxThumbX } = railGeom();
            const clickX = e.clientX - r.left;
            const target = Math.max(0, Math.min(maxThumbX, clickX - tW / 2));

            railStartThumbX = target;
            scrollToRatio(maxThumbX === 0 ? 0 : target / maxThumbX);
        });

        document.addEventListener("pointermove", (e) => {
            if (!railDragging) return;
            const { maxThumbX } = railGeom();

            const dx = e.clientX - railStartClientX;
            const next = Math.max(0, Math.min(maxThumbX, railStartThumbX + dx));
            scrollToRatio(maxThumbX === 0 ? 0 : next / maxThumbX);
        });

        document.addEventListener("pointerup", () => {
            railDragging = false;
        });
        document.addEventListener("pointercancel", () => {
            railDragging = false;
        });

        scrollEl.addEventListener("scroll", syncThumb);
        window.addEventListener("resize", syncThumb);
        syncThumb();

        renderShelf();

        window.addEventListener("booksUpdated", () => {
            renderShelf();
        });

        window.addEventListener("stockFilterChanged", (e) => {
            onlyInStock = !!e.detail?.onlyInStock;
            renderShelf();
        });

        window.addEventListener("inventoryChanged", () => {
            renderShelf();
        });

    });
}

initMain();