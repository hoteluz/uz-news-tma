const SUPABASE_URL = "https://jblffjpplymscvxjnkwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KuIISaYHAxxeSVlxz8BQiQ_jY1jjjzh";
const ADMIN_TELEGRAM_ID = 8495733514;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

let currentLang = "uz"; // 'uz' | 'ru'
let currentCategory = "ALL";
let currentUser = null;
let slideIndex = 0;
let slideCount = 1;
let slideAutoTimer = null;

const REGIONS = [
  { val: "Toshkent shahri", uz: "Toshkent shahri", ru: "г. Ташкент" },
  { val: "Toshkent viloyati", uz: "Toshkent viloyati", ru: "Ташкентская область" },
  { val: "Andijon", uz: "Andijon", ru: "Андижан" },
  { val: "Buxoro", uz: "Buxoro", ru: "Бухара" },
  { val: "Farg'ona", uz: "Farg'ona", ru: "Фергана" },
  { val: "Jizzax", uz: "Jizzax", ru: "Джизак" },
  { val: "Namangan", uz: "Namangan", ru: "Наманган" },
  { val: "Navoiy", uz: "Navoiy", ru: "Навои" },
  { val: "Qashqadaryo", uz: "Qashqadaryo", ru: "Кашкадарья" },
  { val: "Qoraqalpog'iston", uz: "Qoraqalpog'iston", ru: "Каракалпакстан" },
  { val: "Samarqand", uz: "Samarqand", ru: "Самарканд" },
  { val: "Sirdaryo", uz: "Sirdaryo", ru: "Сырдарья" },
  { val: "Surxondaryo", uz: "Surxondaryo", ru: "Сурхандарья" },
  { val: "Xorazm", uz: "Xorazm", ru: "Хорезм" }
];

const I18N = {
  uz: {
    all_regions: "Barcha hududlar",
    cat_all: "Barchasi",
    cat_uz: "O'zbekiston",
    cat_world: "Dunyo",
    cat_local: "Xalq reportaj",
    reels_title: "Xalq reportajlari",
    reels_sub: "3 daqiqalik videolar (30 kun saqlanadi)",
    obj_title: "Yangi ochilgan obyektlar",
    obj_sub: "Hudud bo'yicha saralash",
    up_title: "Reportaj yuborish",
    up_sub: "Hududingizdagi yangilik yoki video reportajni yuboring",
    lbl_region: "Hudud",
    lbl_title: "Sarlavha",
    lbl_desc: "Tavsif",
    lbl_video: "Video havolasi (.mp4)",
    btn_submit_rep: "Reportajni joylash",
    adm_title: "Admin panel",
    adm_sub: "Yangiliklar, 5 ta slayd, lenta reklama va obyektlar",
    st_users: "Foydalanuvchi",
    st_news: "Yangilik",
    st_obj: "Obyekt",
    tab_news: "Yangilik",
    tab_slides: "5 Slayd",
    tab_ads: "Lenta reklama",
    tab_obj: "Obyektlar",
    lbl_cat: "Bo'lim",
    btn_pub_news: "Yangilikni chiqarish",
    btn_save_slide: "Slaydni saqlash",
    btn_add_ad: "Lenta reklama qo'shish",
    btn_add_obj: "Obyektni joylash",
    nav_home: "Asosiy",
    nav_reels: "Reportaj",
    nav_obj: "Obyektlar",
    nav_upload: "Yuklash",
    nav_admin: "Admin",
    loading: "Yuklanmoqda...",
    empty_news: "Hozircha yangiliklar yo'q",
    empty_reels: "Hozircha xalq reportajlari yo'q",
    empty_obj: "Bu hududda yangi obyektlar yo'q",
    ad_badge: "Reklama",
    details_btn: "Batafsil",
    delete_btn: "O'chirish",
    days_30: "30 kun saqlanadi",
    new_obj_badge: "Yangi obyekt"
  },
  ru: {
    all_regions: "Все регионы",
    cat_all: "Все",
    cat_uz: "Узбекистан",
    cat_world: "Мир",
    cat_local: "Народный репортаж",
    reels_title: "Народные репортажи",
    reels_sub: "Видео до 3 минут (хранятся 30 дней)",
    obj_title: "Новые объекты",
    obj_sub: "Фильтр по регионам",
    up_title: "Отправить репортаж",
    up_sub: "Отправьте новость или видеорепортаж из вашего региона",
    lbl_region: "Регион",
    lbl_title: "Заголовок",
    lbl_desc: "Описание",
    lbl_video: "Ссылка на видео (.mp4)",
    btn_submit_rep: "Опубликовать репортаж",
    adm_title: "Админ панель",
    adm_sub: "Новости, 5 слайдов, реклама в ленте и объекты",
    st_users: "Пользователи",
    st_news: "Новости",
    st_obj: "Объекты",
    tab_news: "Новости",
    tab_slides: "5 Слайдов",
    tab_ads: "Реклама в ленте",
    tab_obj: "Объекты",
    lbl_cat: "Раздел",
    btn_pub_news: "Опубликовать новость",
    btn_save_slide: "Сохранить слайд",
    btn_add_ad: "Добавить рекламу",
    btn_add_obj: "Добавить объект",
    nav_home: "Главная",
    nav_reels: "Репортаж",
    nav_obj: "Объекты",
    nav_upload: "Загрузить",
    nav_admin: "Админ",
    loading: "Загрузка...",
    empty_news: "Пока новостей нет",
    empty_reels: "Пока народных репортажей нет",
    empty_obj: "В этом регионе новых объектов нет",
    ad_badge: "Реклама",
    details_btn: "Подробнее",
    delete_btn: "Удалить",
    days_30: "Хранится 30 дней",
    new_obj_badge: "Новый объект"
  }
};

function t(key) {
  return I18N[currentLang]?.[key] || I18N.uz[key] || key;
}

function getRegionLabel(val) {
  const found = REGIONS.find((r) => r.val === val);
  return found ? found[currentLang] : val;
}

document.addEventListener("DOMContentLoaded", async () => {
  populateRegionSelects();
  applyLanguageUI();
  await registerTelegramUser();
  loadLiveWidgets();
  await loadTopSlides();
  await loadNews();
});

function populateRegionSelects() {
  const filterIds = ["home-region-filter", "objects-region-filter"];
  filterIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value || "ALL";
    el.innerHTML =
      `<option value="ALL">${t("all_regions")}</option>` +
      REGIONS.map((r) => `<option value="${r.val}">${r[currentLang]}</option>`).join("");
    el.value = prev;
  });

  const formIds = ["rep-region", "adm-news-region", "adm-obj-region"];
  formIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value || REGIONS[0].val;
    el.innerHTML = REGIONS.map((r) => `<option value="${r.val}">${r[currentLang]}</option>`).join("");
    el.value = prev;
  });
}

function toggleLanguage() {
  currentLang = currentLang === "uz" ? "ru" : "uz";
  populateRegionSelects();
  applyLanguageUI();
  loadTopSlides();
  loadNews();
  loadReels();
  loadNewObjects();
}

function applyLanguageUI() {
  const langBtn = document.getElementById("lang-toggle");
  if (langBtn) langBtn.textContent = currentLang === "uz" ? "UZ" : "RU";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });
}

async function loadLiveWidgets() {
  // 1. Real USD kursi (Markaziy bank CBU API)
  try {
    const res = await fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/");
    const json = await res.json();
    if (Array.isArray(json) && json[0]?.Rate) {
      const rate = Math.round(Number(json[0].Rate)).toLocaleString("ru-RU");
      document.getElementById("usd-value").textContent = rate;
    }
  } catch (e) {
    document.getElementById("usd-value").textContent = "—";
  }

  // 2. Real Toshkent ob-havosi (Open-Meteo API)
  try {
    const wRes = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=41.2995&longitude=69.2401&current_weather=true"
    );
    const wJson = await wRes.json();
    if (wJson?.current_weather?.temperature !== undefined) {
      const temp = Math.round(wJson.current_weather.temperature);
      const sign = temp > 0 ? `+${temp}` : `${temp}`;
      document.getElementById("weather-value").textContent = `${sign}°C`;
    }
  } catch (e) {
    document.getElementById("weather-value").textContent = "—";
  }
}

async function registerTelegramUser() {
  const tgUser = tg?.initDataUnsafe?.user;
  const effectiveId = tgUser?.id ? Number(tgUser.id) : Number(ADMIN_TELEGRAM_ID);

  if (effectiveId === Number(ADMIN_TELEGRAM_ID)) {
    const adminBtn = document.getElementById("nav-admin-btn");
    if (adminBtn) adminBtn.style.display = "flex";
  }

  if (!tgUser) return;
  currentUser = tgUser;

  try {
    await db.from("users").upsert(
      {
        id: tgUser.id,
        username: tgUser.username || "",
        full_name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ")
      },
      { onConflict: "id" }
    );
  } catch (_) {}
}

function goHomeTop() {
  const homeNav = document.querySelector('.nav-btn[data-page="home"]');
  openPage("home", homeNav);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openPage(pageName, btnEl) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${pageName}`)?.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  if (pageName === "home") loadNews();
  if (pageName === "reels") loadReels();
  if (pageName === "objects") loadNewObjects();
  if (pageName === "admin") loadAdminDashboard();
}

/* 5 SLAYD (AVTOMATIK + TUGMA + SURISH) */
async function loadTopSlides() {
  const track = document.getElementById("top-slider-track");
  const dots = document.getElementById("slider-dots");
  if (!track || !dots) return;

  if (slideAutoTimer) clearInterval(slideAutoTimer);

  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("top_slides")
    .select("*")
    .gt("expires_at", nowIso)
    .order("slot_number", { ascending: true });

  const slides =
    data && data.length > 0
      ? data
      : [
          {
            slot_number: 1,
            image_url: "https://placehold.co/800x340/e0f2fe/0369a1?text=KUN24+%E2%80%A2+1-Slayd",
            link_url: ""
          },
          {
            slot_number: 2,
            image_url: "https://placehold.co/800x340/eff6ff/1d4ed8?text=KUN24+%E2%80%A2+2-Slayd",
            link_url: ""
          },
          {
            slot_number: 3,
            image_url: "https://placehold.co/800x340/f0f9ff/0284c7?text=KUN24+%E2%80%A2+3-Slayd",
            link_url: ""
          }
        ];

  slideCount = slides.length;
  slideIndex = 0;

  track.innerHTML = slides
    .map(
      (s) => `
      <div class="slide-item" onclick="handleSlideClick(${s.slot_number}, '${s.link_url || ""}')">
        <img src="${s.image_url}" alt="Slide ${s.slot_number}" />
        <span class="slide-badge">${t("ad_badge")} #${s.slot_number}</span>
      </div>`
    )
    .join("");

  dots.innerHTML = slides
    .map((_, idx) => `<span class="dot ${idx === 0 ? "active" : ""}"></span>`)
    .join("");

  track.onscroll = () => {
    const activeIdx = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    slideIndex = activeIdx;
    dots.querySelectorAll(".dot").forEach((d, i) => d.classList.toggle("active", i === activeIdx));
  };

  if (slideCount > 1) {
    slideAutoTimer = setInterval(() => moveSlide(1), 4500);
  }
}

function moveSlide(step) {
  const track = document.getElementById("top-slider-track");
  if (!track || slideCount <= 1) return;
  slideIndex = (slideIndex + step + slideCount) % slideCount;
  track.scrollTo({ left: slideIndex * track.clientWidth, behavior: "smooth" });
}

async function handleSlideClick(slotNumber, linkUrl) {
  try {
    await db.rpc("increment_slide_click", { slot_num: slotNumber });
  } catch (_) {}
  if (linkUrl && tg?.openLink) tg.openLink(linkUrl);
  else if (linkUrl) window.open(linkUrl, "_blank");
}

function selectCategory(el, cat) {
  currentCategory = cat;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  el.classList.add("active");
  loadNews();
}

function pickLocalized(uzVal = "", ruVal = "") {
  if (currentLang === "ru" && ruVal && ruVal.trim()) return ruVal;
  return uzVal;
}

async function loadNews() {
  const feed = document.getElementById("news-feed");
  if (!feed) return;
  feed.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const region = document.getElementById("home-region-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("news")
    .select("*")
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  if (currentCategory !== "ALL") query = query.eq("category", currentCategory);
  if (region !== "ALL") query = query.eq("region", region);

  const { data: newsList, error } = await query;
  if (error) {
    feed.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const { data: adsList } = await db
    .from("feed_ads")
    .select("*")
    .eq("is_active", true)
    .gt("expires_at", nowIso);

  if (!newsList || newsList.length === 0) {
    feed.innerHTML = `<div class="loader">${t("empty_news")}</div>`;
    return;
  }

  let html = "";
  let adIndex = 0;

  newsList.forEach((item, index) => {
    const title = pickLocalized(item.title_uz, item.title_ru);
    const content = pickLocalized(item.content_uz, item.content_ru);
    const mediaHtml = item.media_url
      ? item.media_type === "video"
        ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>`
        : `<img class="news-media" src="${item.media_url}" alt="${title}" loading="lazy" />`
      : "";

    html += `
      <article class="news-card">
        ${mediaHtml}
        <div class="news-body">
          <div class="news-meta">
            <span class="tag-badge">${getRegionLabel(item.region)}</span>
            <span>${new Date(item.created_at).toLocaleDateString()}</span>
          </div>
          <h3 class="news-title">${title}</h3>
          <p class="news-text">${content}</p>
        </div>
      </article>`;

    if ((index + 1) % 4 === 0 && adsList && adsList.length > 0) {
      const ad = adsList[adIndex % adsList.length];
      adIndex++;
      html += `
        <div class="ad-card">
          <span class="ad-label">${t("ad_badge")}</span>
          ${ad.image_url ? `<img class="news-media" src="${ad.image_url}" alt="${ad.title}" style="margin-bottom:10px;border-radius:12px;" />` : ""}
          <h4 class="news-title">${ad.title}</h4>
          <p class="news-text">${ad.description || ""}</p>
          ${ad.link_url ? `<a class="obj-link-btn" href="${ad.link_url}" target="_blank">${t("details_btn")}</a>` : ""}
        </div>`;
    }
  });

  feed.innerHTML = html;
}

async function loadReels() {
  const container = document.getElementById("reels-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const nowIso = new Date().toISOString();
  const { data, error } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">${t("empty_reels")}</div>`;
    return;
  }

  container.innerHTML = data
    .map((item) => {
      const title = pickLocalized(item.title_uz, item.title_ru);
      const content = pickLocalized(item.content_uz, item.content_ru);
      return `
        <article class="news-card">
          ${item.media_url ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>` : ""}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${getRegionLabel(item.region)}</span>
              <span>${t("days_30")}</span>
            </div>
            <h3 class="news-title">${title}</h3>
            <p class="news-text">${content}</p>
          </div>
        </article>`;
    })
    .join("");
}

async function loadNewObjects() {
  const container = document.getElementById("objects-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const region = document.getElementById("objects-region-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("new_objects")
    .select("*")
    .eq("is_paid_active", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (region !== "ALL") query = query.eq("region", region);

  const { data, error } = await query;
  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">${t("empty_obj")}</div>`;
    return;
  }

  container.innerHTML = data
    .map((obj) => {
      const mediaHtml = obj.media_url
        ? obj.media_type === "video"
          ? `<video class="news-media" src="${obj.media_url}" controls playsinline preload="metadata"></video>`
          : `<img class="news-media" src="${obj.media_url}" alt="${obj.title}" loading="lazy" />`
        : "";

      const linkBtn = obj.address_or_link
        ? obj.address_or_link.startsWith("http")
          ? `<a class="obj-link-btn" href="${obj.address_or_link}" target="_blank">${t("details_btn")}</a>`
          : `<div style="margin-top:8px;font-size:13px;font-weight:600;color:var(--accent-strong);">${obj.address_or_link}</div>`
        : "";

      return `
        <article class="news-card">
          ${mediaHtml}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${getRegionLabel(obj.region)}</span>
              <span>${t("new_obj_badge")}</span>
            </div>
            <h3 class="news-title">${obj.title}</h3>
            <p class="news-text">${obj.description}</p>
            ${linkBtn}
          </div>
        </article>`;
    })
    .join("");
}

async function submitUserReport(e) {
  e.preventDefault();
  const region = document.getElementById("rep-region").value;
  const title = document.getElementById("rep-title").value.trim();
  const content = document.getElementById("rep-content").value.trim();
  const mediaUrl = document.getElementById("rep-media").value.trim();

  const { error } = await db.from("news").insert({
    category: "local",
    region,
    title_uz: title,
    content_uz: content,
    media_url: mediaUrl,
    media_type: "video",
    author_id: currentUser?.id || ADMIN_TELEGRAM_ID,
    is_approved: true
  });

  if (error) return alert(error.message);
  e.target.reset();
  const reelsNav = document.querySelector('.nav-btn[data-page="reels"]');
  openPage("reels", reelsNav);
}

/* ADMIN */
function switchAdminTab(btnEl, tabName) {
  document.querySelectorAll(".a-tab").forEach((tab) => tab.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`admin-tab-${tabName}`)?.classList.add("active");
}

async function loadAdminDashboard() {
  const [{ count: uCount }, { count: nCount }, { count: oCount }] = await Promise.all([
    db.from("users").select("*", { count: "exact", head: true }),
    db.from("news").select("*", { count: "exact", head: true }),
    db.from("new_objects").select("*", { count: "exact", head: true })
  ]);

  document.getElementById("stat-users").textContent = uCount || 0;
  document.getElementById("stat-news").textContent = nCount || 0;
  document.getElementById("stat-objects").textContent = oCount || 0;

  await loadAdminLists();
}

async function loadAdminLists() {
  const { data: slides } = await db.from("top_slides").select("*").order("slot_number");
  document.getElementById("adm-slides-list").innerHTML = (slides || [])
    .map(
      (s) => `
      <div class="admin-item">
        <span>Slayd #${s.slot_number} (${new Date(s.expires_at).toLocaleDateString()})</span>
        <button class="del-btn" onclick="deleteRow('top_slides', 'slot_number', ${s.slot_number})">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: ads } = await db.from("feed_ads").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-feedads-list").innerHTML = (ads || [])
    .map(
      (a) => `
      <div class="admin-item">
        <span>${a.title}</span>
        <button class="del-btn" onclick="deleteRow('feed_ads', 'id', '${a.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: objs } = await db.from("new_objects").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-objects-list").innerHTML = (objs || [])
    .map(
      (o) => `
      <div class="admin-item">
        <span>[${getRegionLabel(o.region)}] ${o.title}</span>
        <button class="del-btn" onclick="deleteRow('new_objects', 'id', '${o.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: newsRows } = await db.from("news").select("*").order("created_at", { ascending: false }).limit(25);
  document.getElementById("adm-news-list").innerHTML = (newsRows || [])
    .map(
      (n) => `
      <div class="admin-item">
        <span>${pickLocalized(n.title_uz, n.title_ru)}</span>
        <button class="del-btn" onclick="deleteRow('news', 'id', '${n.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");
}

async function saveAdminNews(e) {
  e.preventDefault();
  const category = document.getElementById("adm-news-cat").value;
  const region = document.getElementById("adm-news-region").value;
  const titleUz = document.getElementById("adm-news-title-uz").value.trim();
  const titleRu = document.getElementById("adm-news-title-ru").value.trim();
  const contentUz = document.getElementById("adm-news-content-uz").value.trim();
  const contentRu = document.getElementById("adm-news-content-ru").value.trim();
  const mediaUrl = document.getElementById("adm-news-media").value.trim();
  const mediaType = /\.(mp4|mov|webm)$/i.test(mediaUrl) ? "video" : "image";

  const { error } = await db.from("news").insert({
    category,
    region,
    title_uz: titleUz,
    title_ru: titleRu,
    content_uz: contentUz,
    content_ru: contentRu,
    media_url: mediaUrl,
    media_type: mediaUrl ? mediaType : null,
    author_id: ADMIN_TELEGRAM_ID,
    is_approved: true
  });

  if (error) return alert(error.message);
  e.target.reset();
  populateRegionSelects();
  loadAdminDashboard();
  loadNews();
}

async function saveTopSlide(e) {
  e.preventDefault();
  const slot = Number(document.getElementById("adm-slide-slot").value);
  const img = document.getElementById("adm-slide-img").value.trim();
  const link = document.getElementById("adm-slide-link").value.trim();
  const days = Number(document.getElementById("adm-slide-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("top_slides").upsert({
    slot_number: slot,
    image_url: img,
    link_url: link,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  loadTopSlides();
  loadAdminLists();
}

async function saveFeedAd(e) {
  e.preventDefault();
  const title = document.getElementById("adm-ad-title").value.trim();
  const desc = document.getElementById("adm-ad-desc").value.trim();
  const img = document.getElementById("adm-ad-img").value.trim();
  const link = document.getElementById("adm-ad-link").value.trim();
  const days = Number(document.getElementById("adm-ad-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("feed_ads").insert({
    title,
    description: desc,
    image_url: img,
    link_url: link,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  loadAdminLists();
}

async function saveNewObject(e) {
  e.preventDefault();
  const region = document.getElementById("adm-obj-region").value;
  const title = document.getElementById("adm-obj-title").value.trim();
  const desc = document.getElementById("adm-obj-desc").value.trim();
  const type = document.getElementById("adm-obj-type").value;
  const media = document.getElementById("adm-obj-media").value.trim();
  const link = document.getElementById("adm-obj-link").value.trim();
  const days = Number(document.getElementById("adm-obj-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("new_objects").insert({
    region,
    title,
    description: desc,
    media_type: type,
    media_url: media,
    address_or_link: link,
    is_paid_active: true,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  populateRegionSelects();
  loadAdminDashboard();
}

async function deleteRow(tableName, column, value) {
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from(tableName).delete().eq(column, value);
  if (error) return alert(error.message);
  loadAdminDashboard();
  loadTopSlides();
}
