// 0. KONFIGURASI SUPABASE
const SUPABASE_URL = "https://bwylekcinaatruypsvrs.supabase.co";
const SUPABASE_KEY = "sb_publishable_2o9QW8XK9if0dDImKot75A_V9d44mht";
const ACCOUNTS_TABLE = "accounts";

const supabaseHeaders = {
  "apikey": SUPABASE_KEY,
  "Authorization": `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json"
};

async function fetchAccountsFromSupabase() {
  const endpoint = `${SUPABASE_URL}/rest/v1/${ACCOUNTS_TABLE}?select=*&order=id.desc`;

  const res = await fetch(endpoint, {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`
    }
  });

  const data = await res.json().catch(() => []);

  if (!res.ok) {
    throw new Error(data.message || data.msg || `HTTP ${res.status}`);
  }

  return Array.isArray(data) ? data : [];
}


// 1. BANNER BERGERAK OTOMATIS
const bannerWrapper = document.getElementById("bannerWrapper");
const bannerTrack = document.getElementById("bannerTrack");
const dotsContainer = document.getElementById("bannerDots");
const slides = document.querySelectorAll(".banner-slide");

let currentSlide = 0;
let autoSlideTimer = null;
const SLIDE_INTERVAL = 3500;

if (slides.length && dotsContainer && bannerTrack) {
  slides.forEach((_, idx) => {
    const dot = document.createElement("button");

    dot.className = `dot ${idx === 0 ? "active" : ""}`;
    dot.setAttribute("aria-label", `Banner ${idx + 1}`);

    dot.addEventListener("click", () => {
      goToSlide(idx);
      restartAutoSlide();
    });

    dotsContainer.appendChild(dot);
  });
}

const dots = document.querySelectorAll(".dot");

function goToSlide(index) {
  if (!slides.length || !bannerTrack) return;

  currentSlide = (index + slides.length) % slides.length;

  bannerTrack.style.transform = `translateX(-${currentSlide * 100}%)`;

  dots.forEach((d, i) => {
    d.classList.toggle("active", i === currentSlide);
  });
}

function startAutoSlide() {
  if (!slides.length || !bannerTrack) return;

  stopAutoSlide();

  autoSlideTimer = setInterval(() => {
    goToSlide(currentSlide + 1);
  }, SLIDE_INTERVAL);
}

function stopAutoSlide() {
  if (autoSlideTimer) clearInterval(autoSlideTimer);
}

function restartAutoSlide() {
  stopAutoSlide();
  startAutoSlide();
}

if (bannerWrapper) {
  bannerWrapper.addEventListener("mouseenter", stopAutoSlide);
  bannerWrapper.addEventListener("mouseleave", startAutoSlide);
  bannerWrapper.addEventListener("touchstart", stopAutoSlide, {
    passive: true
  });
  bannerWrapper.addEventListener("touchend", startAutoSlide, {
    passive: true
  });
}

startAutoSlide();


// 2. DATA KATALOG SUPABASE
let accounts = [];

const WA_NUMBER = "6283824512559";

let activeCategory = "ALL";
let searchQuery = "";

const catalogGrid = document.getElementById("catalogGrid");
const catalogTitle = document.getElementById("catalogTitle");
const searchInput = document.getElementById("searchInput");


async function fetchAccounts() {
  if (catalogGrid) {
    catalogGrid.innerHTML = `
      <p style="grid-column: 1 / -1; color: #64748b; font-size: 0.85rem;">
        Memuat katalog akun...
      </p>`;
  }

  try {
    const data = await fetchAccountsFromSupabase();

    accounts = data.map(item => ({
      ...item,

      title: item.name,
      category: item.game,
      img: item.image,

      strike: item.original_price
        ? "Rp " + Number(item.original_price).toLocaleString("id-ID")
        : "",

      price: "Rp " + Number(item.price).toLocaleString("id-ID"),

      desc: item.description
    }));

    renderCatalog();

  } catch (err) {
    console.error("Gagal ambil data dari Supabase:", err);

    accounts = [];

    if (catalogGrid) {
      catalogGrid.innerHTML = `
        <p style="grid-column: 1 / -1; color: #ef4444; font-size: 0.85rem;">
          Gagal memuat katalog: ${err.message}
        </p>`;
    }
  }
}


// 3. MENAMPILKAN KATALOG
function renderCatalog() {
  if (!catalogGrid) return;

  const filtered = accounts.filter((item) => {
    const matchCat =
      activeCategory === "ALL" ||
      (item.category || "").toLowerCase() === activeCategory.toLowerCase();

    const matchSearch = (item.title || "")
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    return matchCat && matchSearch;
  });

  if (catalogTitle) {
    catalogTitle.textContent =
      activeCategory === "ALL" ? "Semua Akun" : activeCategory;
  }

  if (!filtered.length) {
    catalogGrid.innerHTML = `
      <p style="grid-column: 1 / -1; color: #64748b; font-size: 0.85rem;">
        Belum ada akun di kategori ini.
      </p>`;
    return;
  }

  catalogGrid.innerHTML = filtered
    .map(
      (item) => `
      <article class="card" data-id="${item.id}">

        <div class="card-img-wrap">
          <img src="${item.img || ""}" alt="${item.title || "Akun game"}" />

          ${item.badge
            ? `<span class="promo-tag">${item.badge}</span>`
            : ""}
        </div>

        <div class="card-body">

          <span class="card-cat">${item.category || ""}</span>

          <h3 class="card-title">${item.title || ""}</h3>

          ${item.strike
            ? `<span class="price-strike">${item.strike}</span>`
            : ""}

          <span class="price-now">${item.price}</span>

        </div>
      </article>
    `
    )
    .join("");
}


// 4. FILTER KATEGORI
document.querySelectorAll(".cat-btn").forEach((btn) => {
  btn.addEventListener("click", () => {

    document.querySelectorAll(".cat-btn").forEach((b) => {
      b.classList.remove("active");
    });

    btn.classList.add("active");

    activeCategory = btn.dataset.cat;

    renderCatalog();
  });
});


// 5. PENCARIAN AKUN
if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderCatalog();
  });
}


// 6. MODAL DETAIL AKUN & WHATSAPP
const detailModal = document.getElementById("detailModal");
const closeModal = document.getElementById("closeModal");

const modalImg = document.getElementById("modalImg");
const modalCat = document.getElementById("modalCat");
const modalTitle = document.getElementById("modalTitle");
const modalStrike = document.getElementById("modalStrike");
const modalPrice = document.getElementById("modalPrice");
const modalDesc = document.getElementById("modalDesc");

const waBuyBtn = document.getElementById("waBuyBtn");


function openDetailModal(item) {
  if (!detailModal) return;

  if (modalImg) {
    modalImg.src = item.img || "";
    modalImg.alt = item.title || "";
  }

  if (modalCat) modalCat.textContent = item.category || "";

  if (modalTitle) modalTitle.textContent = item.title || "";

  if (modalStrike) modalStrike.textContent = item.strike || "";

  if (modalPrice) modalPrice.textContent = item.price || "";

  if (modalDesc) {
    modalDesc.textContent =
      item.desc || "Detail akun siap dicek bersama admin.";
  }

  if (waBuyBtn) {
    const text = encodeURIComponent(
      `Halo admin, saya mau tanya / beli akun ini:
- Judul: ${item.title}
- Kategori: ${item.category}
- Harga: ${item.price}`
    );

    waBuyBtn.href = `https://wa.me/${WA_NUMBER}?text=${text}`;
  }

  detailModal.classList.add("open");
  detailModal.setAttribute("aria-hidden", "false");
  loadProductReviews(item.id);
}

function hideDetailModal() {
  if (!detailModal) return;

  detailModal.classList.remove("open");
  detailModal.setAttribute("aria-hidden", "true");
}


// KLIK KARTU AKUN
if (catalogGrid) {
  catalogGrid.addEventListener("click", (e) => {

    const card = e.target.closest(".card");

    if (!card) return;

    const id = String(card.dataset.id);

    const selected = accounts.find(
      (acc) => String(acc.id) === id
    );

    if (selected) {
      openDetailModal(selected);
    }
  });
}


// TUTUP MODAL
if (closeModal) {
  closeModal.addEventListener("click", hideDetailModal);
}

if (detailModal) {
  detailModal.addEventListener("click", (e) => {
    if (e.target === detailModal) {
      hideDetailModal();
    }
  });
}


// 7. AMBIL DATA SAAT HALAMAN DIBUKA
fetchAccounts();


// 8. NAVIGASI TAB BAWAH
const navItems = document.querySelectorAll(".bottom-nav .nav-item");
const tabPanels = document.querySelectorAll(".tab-panel");

navItems.forEach((btn) => {

  btn.addEventListener("click", () => {

    const targetId = "tab-" + btn.dataset.tab;

    navItems.forEach((item) => {
      item.classList.remove("active");
    });

    btn.classList.add("active");

    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === targetId);
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  });

});

// ======================================
// 9. FITUR ULASAN REXZYU STORE
// ======================================

const REVIEWS_TABLE = "reviews";

let currentReviewAccountId = null;
let selectedRating = 5;

const reviewForm = document.getElementById("reviewForm");
const buyerName = document.getElementById("buyerName");
const selectedRatingInput = document.getElementById("selectedRating");
const reviewComment = document.getElementById("reviewComment");
const reviewMessage = document.getElementById("reviewMessage");
const submitReview = document.getElementById("submitReview");
const productReviewList = document.getElementById("productReviewList");
const testiList = document.getElementById("testiList");

const averageRating = document.getElementById("averageRating");
const averageStars = document.getElementById("averageStars");
const reviewCount = document.getElementById("reviewCount");


// AMBIL ULASAN YANG SUDAH DISETUJUI

async function fetchApprovedReviews(accountId = null) {
    let endpoint =
        `${SUPABASE_URL}/rest/v1/${REVIEWS_TABLE}?select=*&status=eq.approved&order=created_at.desc`;

    if (accountId !== null) {
        endpoint += `&account_id=eq.${encodeURIComponent(accountId)}`;
    }

    const response = await fetch(endpoint, {
        headers: supabaseHeaders
    });

    const data = await response.json().catch(() => []);

    if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}`);
    }

    return Array.isArray(data) ? data : [];
}


// FORMAT BINTANG

function makeStars(rating) {
    const value = Math.max(0, Math.min(5, Number(rating) || 0));

    return "★".repeat(value) + "☆".repeat(5 - value);
}


// AMANKAN TEKS ULASAN

function escapeReviewText(text) {
    return String(text ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// FORMAT TANGGAL

function formatReviewDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// TAMPILKAN ULASAN PRODUK

async function loadProductReviews(accountId) {
    currentReviewAccountId = accountId;

    if (productReviewList) {
        productReviewList.innerHTML =
            `<p class="empty-review">Memuat ulasan...</p>`;
    }

    if (averageRating) averageRating.textContent = "0.0";
    if (averageStars) averageStars.textContent = makeStars(0);
    if (reviewCount) reviewCount.textContent = "0 ulasan";

    try {
        const reviews = await fetchApprovedReviews(accountId);

        const total = reviews.reduce(
            (sum, review) => sum + Number(review.rating), 0
        );

        const average = reviews.length
            ? (total / reviews.length).toFixed(1)
            : "0.0";

        if (averageRating) {
            averageRating.textContent = average;
        }

        if (averageStars) {
            averageStars.textContent = makeStars(
                Math.round(Number(average))
            );
        }

        if (reviewCount) {
            reviewCount.textContent =
                `${reviews.length} ulasan`;
        }

        if (!productReviewList) return;

        if (!reviews.length) {
            productReviewList.innerHTML =
                `<p class="empty-review">Belum ada ulasan untuk akun ini.</p>`;
            return;
        }

        productReviewList.innerHTML = reviews.map(review => `
            <div class="review-card">

                <div class="review-card-top">
                    <span class="review-buyer">
                        ${escapeReviewText(review.buyer_name)}
                    </span>

                    <span class="review-date">
                        ${formatReviewDate(review.created_at)}
                    </span>
                </div>

                <div class="review-card-stars">
                    ${makeStars(review.rating)}
                </div>

                <p class="review-comment">
                    ${escapeReviewText(review.comment)}
                </p>

            </div>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat ulasan:", error);

        if (productReviewList) {
            productReviewList.innerHTML =
                `<p class="empty-review">Gagal memuat ulasan.</p>`;
        }
    }
}


// TAMPILKAN SEMUA ULASAN DI TAB TESTIMONI

async function loadAllReviews() {
    if (!testiList) return;

    testiList.innerHTML =
        `<p class="empty-review">Memuat testimoni...</p>`;

    try {
        const reviews = await fetchApprovedReviews();

        if (!reviews.length) {
            testiList.innerHTML =
                `<p class="empty-review">Belum ada testimoni.</p>`;
            return;
        }

        testiList.innerHTML = reviews.map(review => {
            const account = accounts.find(
                item => String(item.id) === String(review.account_id)
            );

            return `
                <div class="testi-item">

                    <div class="testi-top">
                        <strong>
                            ${escapeReviewText(review.buyer_name)}
                        </strong>

                        <span class="testi-rate">
                            ${makeStars(review.rating)}
                        </span>
                    </div>

                    <p style="font-size:.83rem;line-height:1.5;">
                        ${escapeReviewText(review.comment)}
                    </p>

                    <small style="color:#94a3b8;font-size:.72rem;">
                        ${escapeReviewText(account?.title || "Akun")}
                        · ${formatReviewDate(review.created_at)}
                    </small>

                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Gagal memuat testimoni:", error);

        testiList.innerHTML =
            `<p class="empty-review">Gagal memuat testimoni.</p>`;
    }
}


// PILIH BINTANG

const starButtons = document.querySelectorAll(
    "#starPicker button"
);

function updateStarPicker(rating) {
    selectedRating = rating;

    if (selectedRatingInput) {
        selectedRatingInput.value = rating;
    }

    starButtons.forEach(button => {
        const value = Number(button.dataset.rating);

        button.classList.toggle(
            "selected",
            value <= rating
        );
    });
}

starButtons.forEach(button => {
    button.addEventListener("click", () => {
        updateStarPicker(Number(button.dataset.rating));
    });
});

updateStarPicker(5);


// KIRIM ULASAN

if (reviewForm) {
    reviewForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = buyerName?.value.trim() || "";
        const comment = reviewComment?.value.trim() || "";

        if (!currentReviewAccountId) {
            if (reviewMessage) {
                reviewMessage.textContent =
                    "Pilih akun terlebih dahulu.";
            }
            return;
        }

        if (name.length < 2 || name.length > 40) {
            reviewMessage.textContent =
                "Nama harus 2 sampai 40 karakter.";
            return;
        }

        if (comment.length < 3 || comment.length > 1000) {
            reviewMessage.textContent =
                "Ulasan harus 3 sampai 1000 karakter.";
            return;
        }

        if (selectedRating < 1 || selectedRating > 5) {
            reviewMessage.textContent =
                "Pilih bintang terlebih dahulu.";
            return;
        }

        submitReview.disabled = true;
        submitReview.textContent = "Mengirim...";

        reviewMessage.textContent = "";

        try {
            const response = await fetch(
                `${SUPABASE_URL}/rest/v1/${REVIEWS_TABLE}`,
                {
                    method: "POST",

                    headers: {
                        ...supabaseHeaders,
                        "Prefer": "return=minimal"
                    },

                    body: JSON.stringify({
                        account_id: currentReviewAccountId,
                        buyer_name: name,
                        rating: selectedRating,
                        comment: comment,
                        status: "pending"
                    })
                }
            );

            if (!response.ok) {
                const error = await response.json().catch(() => ({}));

                throw new Error(
                    error.message || `HTTP ${response.status}`
                );
            }

            reviewMessage.style.color = "#16a34a";

            reviewMessage.textContent =
                "Ulasan berhasil dikirim. Menunggu persetujuan admin.";

            reviewForm.reset();

            updateStarPicker(5);

        } catch (error) {
            console.error("Gagal mengirim ulasan:", error);

            reviewMessage.style.color = "#dc2626";

            reviewMessage.textContent =
                "Gagal mengirim ulasan: " + error.message;

        } finally {
            submitReview.disabled = false;
            submitReview.textContent = "Kirim Ulasan";
        }
    });
}


// MUAT ULANG TESTIMONI SAAT TAB DIBUKA

document.querySelectorAll(".bottom-nav .nav-item").forEach(button => {
    button.addEventListener("click", () => {
        if (button.dataset.tab === "testi") {
            loadAllReviews();
        }
    });
});


// MUAT TESTIMONI AWAL

loadAllReviews();
