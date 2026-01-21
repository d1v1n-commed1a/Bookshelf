import { books } from "./BS_books.js";
import { requestNewBook } from "./BS_api.js";

export function initSidebar() {
    const stack = document.getElementById("cardStack");
    const cards = Array.from(stack.querySelectorAll(".memo-card"));

    function applyStackOrder() {
        let offsetIndex = 0;
        cards.forEach((card) => {
            if (card.classList.contains("active")) {
                card.style.setProperty("--x", "0px");
                card.style.setProperty("--y", "0px");
                card.style.zIndex = 100;
            } else {
                offsetIndex++;
                const maxX = 18;
                const maxY = 8;
                const x = Math.min(offsetIndex * 6, maxX);
                const y = Math.min(offsetIndex * 3, maxY);
                card.style.setProperty("--x", `${x}px`);
                card.style.setProperty("--y", `${y}px`);
                card.style.zIndex = 100 - offsetIndex;
            }
        });
    }

    function setActive(targetCard) {
        cards.forEach((c) => c.classList.remove("active"));
        targetCard.classList.add("active");
        stack.prepend(targetCard);
        const reordered = Array.from(stack.querySelectorAll(".memo-card"));
        cards.length = 0;
        cards.push(...reordered);
        applyStackOrder();
    }

    function findBookByIsbn(isbn) {
        return books.find((b) => b.isbn === isbn);
    }

    function filterBooksByKeyword(keyword) {
        const k = (keyword ?? "").trim().toLowerCase();
        if (!k) return books;

        return books.filter((b) => {
            return (
                String(b.title ?? "").toLowerCase().includes(k) ||
                String(b.author ?? "").toLowerCase().includes(k) ||
                String(b.publisher ?? "").toLowerCase().includes(k)
            );
        });
    }

    function setSelectOptions(selectEl, list, labelFn) {
        if (!selectEl) return;
        selectEl.innerHTML = "";
        for (const b of list) {
            const opt = document.createElement("option");
            opt.value = b.isbn;
            opt.textContent = labelFn ? labelFn(b) : b.title;
            selectEl.appendChild(opt);
        }
    }

    /* Book List */
    const stockCheck = document.querySelector(
        '.memo-card[data-index="1"] input[name="stockCheck"]'
    );
    const bookListEl = document.getElementById("bookList");
    const categorySelect = document.getElementById("categorySelect");

    function clearList() {
        if (!bookListEl) return;
        bookListEl.innerHTML = "";
    }

    function appendBookCard(book, idx) {
        const li = document.createElement("li");
        li.className = "book-card";

        const stockText = book.stock >= 1 ? `${book.stock}권` : "품절";
        const stockClass = book.stock >= 1 ? "in" : "out";
        const priceText = `${Number(book.price ?? 0).toLocaleString()}원`;

        li.innerHTML = `
            <h4 class="book-title">${idx}. ${book.title}</h4>
            <p class="book-meta">저자: ${book.author} | 출판사: ${book.publisher}${book.year ? ` | ${book.year}` : ""}</p>
            <p class="book-row book-price">가격: ${priceText}</p>
            <p class="book-row book-stock ${stockClass}">재고: ${stockText}</p>
        `;
        bookListEl.appendChild(li);
    }

    function getAllCategories() {
        const set = new Set();
        for (const b of books) {
            if (b.category) set.add(b.category);
        }
        return Array.from(set);
    }

    function initCategoryOptions() {
        if (!categorySelect) return;

        const current = categorySelect.value;
        categorySelect.innerHTML = "";

        const allOpt = document.createElement("option");
        allOpt.value = "";
        allOpt.textContent = "전체";
        categorySelect.appendChild(allOpt);

        const categories = getAllCategories();
        for (const c of categories) {
            const opt = document.createElement("option");
            opt.value = c;
            opt.textContent = c;
            categorySelect.appendChild(opt);
        }

        const canRestore = Array.from(categorySelect.options).some(o => o.value === current);
        categorySelect.value = canRestore ? current : "";
    }

    function renderBookListByCheck() {
        const onlyInStock = stockCheck?.checked ?? false;
        const selectedCategory = categorySelect?.value ?? "";

        let filtered = books;

        if (selectedCategory) filtered = filtered.filter(b => b.category === selectedCategory);
        if (onlyInStock) filtered = filtered.filter(b => b.stock >= 1);

        clearList();

        let idx = 1;
        for (const book of filtered) {
            appendBookCard(book, idx);
            idx++;
        }

        window.dispatchEvent(
            new CustomEvent("stockFilterChanged", { detail: { onlyInStock } })
        );
    }

    /* Shopping cart */
    const cartSearch = document.getElementById("cartSearch");
    const cartSelect = document.getElementById("cartSelect");
    const cartQty = document.getElementById("cartQty");
    const addToCartBtn = document.getElementById("addToCartBtn");
    const cartList = document.getElementById("cartList");
    const avgPriceEl = document.getElementById("avgPrice");

    let cart = [];

    function calcCartTotalAndCount() {
        let total = 0;
        let count = 0;

        for (const item of cart) {
            const book = findBookByIsbn(item.isbn);
            if (!book) continue;

            const q = Math.max(0, Number(item.qty) || 0);
            total += Number(book.price || 0) * q;
            count += q;
        }
        return { total, count };
    }

    function renderAvgPriceFromCart() {
        if (!avgPriceEl) return;
        const { total, count } = calcCartTotalAndCount();
        const avg = count === 0 ? 0 : total / count;
        avgPriceEl.textContent = `${Math.round(avg).toLocaleString()}원`;
    }

    function renderCart() {
        if (!cartList) return;
        cartList.innerHTML = "";

        for (const item of cart) {
            const book = findBookByIsbn(item.isbn);
            if (!book) continue;

            const q = Math.max(1, Number(item.qty) || 1);
            const lineTotal = Number(book.price || 0) * q;

            const li = document.createElement("li");
            li.className = "cart-item";
            li.innerHTML = `
                <div>
                    <div><strong>${book.title}</strong></div>
                    <small>수량: ${q}권 · 합계: ${lineTotal.toLocaleString()}원</small>
                </div>
                <button class="cart-remove" type="button" data-isbn="${item.isbn}">🗑️</button>
            `;
            cartList.appendChild(li);
        }

        renderAvgPriceFromCart();
    }

    function addToCart(isbn, qty) {
        const book = findBookByIsbn(isbn);
        if (!book) return;

        const q = Math.max(1, Number(qty) || 1);

        if (book.stock <= 0) {
            alert("품절 도서는 장바구니에 담을 수 없습니다.");
            return;
        }

        const existing = cart.find((x) => x.isbn === isbn);
        const currentQty = existing ? existing.qty : 0;
        const nextQty = Math.min(book.stock, currentQty + q);

        if (existing) existing.qty = nextQty;
        else cart.push({ isbn, qty: nextQty });

        renderCart();
    }

    function removeFromCart(isbn) {
        cart = cart.filter((x) => x.isbn !== isbn);
        renderCart();
    }

    cartSearch?.addEventListener("input", () => {
        const filtered = filterBooksByKeyword(cartSearch.value);
        setSelectOptions(cartSelect, filtered, (b) => `${b.title} (${b.publisher})`);
    });

    addToCartBtn?.addEventListener("click", () => {
        const isbn = cartSelect?.value;
        if (!isbn) return;
        addToCart(isbn, cartQty?.value);
    });

    cartList?.addEventListener("click", (e) => {
        const btn = e.target.closest(".cart-remove");
        if (!btn) return;
        removeFromCart(btn.dataset.isbn);
    });

    /* 재고 추가 */
    const restockSearch = document.getElementById("restockSearch");
    const restockSelect = document.getElementById("restockSelect");
    const restockQty = document.getElementById("restockQty");
    const restockBtn = document.getElementById("restockBtn");
    const restockCurrent = document.getElementById("restockCurrent");
    const restockAfter = document.getElementById("restockAfter");

    function renderRestockCurrent() {
        if (!restockSelect || !restockCurrent) return;
        const book = findBookByIsbn(restockSelect.value);
        restockCurrent.textContent = book ? `${book.stock}권` : "-";
    }

    function restock(isbn, qty) {
        const book = findBookByIsbn(isbn);
        if (!book) return;

        const add = Math.max(1, Number(qty) || 1);
        book.stock = Math.max(0, Number(book.stock || 0) + add);

        if (restockAfter) restockAfter.textContent = `${book.stock}권`;
        renderRestockCurrent();

        renderBookListByCheck();

        window.dispatchEvent(
            new CustomEvent("inventoryChanged", { detail: { isbn, stock: book.stock } })
        );
    }

    restockSearch?.addEventListener("input", () => {
        const filtered = filterBooksByKeyword(restockSearch.value);
        setSelectOptions(restockSelect, filtered, (b) => `${b.title} (${b.publisher})`);
        renderRestockCurrent();
    });

    restockSelect?.addEventListener("change", renderRestockCurrent);

    restockBtn?.addEventListener("click", () => {
        const isbn = restockSelect?.value;
        if (!isbn) return;
        restock(isbn, restockQty?.value);
    });

    /* 도서 요청 */
    const requestCard = stack.querySelector('.memo-card[data-index="4"]');
    const requestForm = requestCard?.querySelector("#requestForm");
    const requestBtn = requestCard?.querySelector("#requestBtn");
    const requestStatus = requestCard?.querySelector("#requestStatus");

    function getFormBook() {
        const title = requestForm?.querySelector("#reqTitle")?.value?.trim() ?? "";
        const author = requestForm?.querySelector("#reqAuthor")?.value?.trim() ?? "";
        const publisher = requestForm?.querySelector("#reqPublisher")?.value?.trim() ?? "";
        const year = Number(requestForm?.querySelector("#reqYear")?.value ?? 0);
        const isbn = requestForm?.querySelector("#reqIsbn")?.value?.trim() ?? "";
        const price = Number(requestForm?.querySelector("#reqPrice")?.value ?? 0);
        const stock = Number(requestForm?.querySelector("#reqStock")?.value ?? 0);
        const category = requestForm?.querySelector("#reqCategory")?.value?.trim() ?? "";
        return { title, author, publisher, year, isbn, price, stock, category };
    }

    function isIsbnDuplicated(isbn) {
        return books.some((b) => b.isbn === isbn);
    }

    requestForm?.addEventListener("submit", async (e) => {
        e.preventDefault();

        const book = getFormBook();
        if (!requestStatus) return;

        if (!book.title || !book.author || !book.publisher || !book.isbn) {
            requestStatus.textContent = "필수 항목(제목/저자/출판사/ISBN)을 입력해 주세요.";
            return;
        }
        if (isIsbnDuplicated(book.isbn)) {
            requestStatus.textContent = "이미 등록된 ISBN 입니다.";
            return;
        }

        requestStatus.textContent = "요청 중입니다... 잠시만 기다려주세요.";
        if (requestBtn) requestBtn.disabled = true;

        try {
            const savedBook = await requestNewBook(book);

            books.push(savedBook);

            initCategoryOptions();
            renderBookListByCheck();

            setSelectOptions(cartSelect, books, (b) => `${b.title} (${b.publisher})`);
            setSelectOptions(restockSelect, books, (b) => `${b.title} (${b.publisher})`);

            requestStatus.textContent = "요청이 완료되었습니다! 도서가 목록/책장에 반영됩니다.";

            window.dispatchEvent(new CustomEvent("booksUpdated"));
        } catch (err) {
            console.error(err);
            requestStatus.textContent = "요청 중 오류가 발생했습니다. 콘솔을 확인해 주세요.";
        } finally {
            if (requestBtn) requestBtn.disabled = false;
        }
    });

    stack?.addEventListener("click", (e) => {
        const tab = e.target.closest(".tab");
        if (!tab) return;

        const card = tab.closest(".memo-card");
        setActive(card);

        if (card.dataset.index === "1") renderBookListByCheck();
        if (card.dataset.index === "2") renderCart();
        if (card.dataset.index === "3") renderRestockCurrent();
    });

    /* 초기 렌더 */
    const firstCard = stack?.querySelector('.memo-card[data-index="1"]');
    if (firstCard) setActive(firstCard);

    initCategoryOptions();
    categorySelect?.addEventListener("change", renderBookListByCheck);
    stockCheck?.addEventListener("change", renderBookListByCheck);
    renderBookListByCheck();

    setSelectOptions(cartSelect, books, (b) => `${b.title} (${b.publisher})`);
    renderCart();

    setSelectOptions(restockSelect, books, (b) => `${b.title} (${b.publisher})`);
    renderRestockCurrent();
}

initSidebar();