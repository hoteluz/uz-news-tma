const SUPABASE_URL = "https://jblffjpplymscvxjnkwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KuIISaYHAxxeSVlxz8BQiQ_jY1jjjzh";
const ADMIN_TELEGRAM_ID = 8495733514;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

let currentLang = "uz"; // 'uz' | 'lat' | 'ru'
let currentCategory = "ALL";
let currentUser = null;

document.addEventListener("DOMContentLoaded", async () => {
  applyLanguageUI();
  await registerTelegramUser();
  await loadTopSlides();
  await loadNews();
  await loadMarketAndSponsors();
});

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
  } catch (err) {
    console.error("User upsert:", err);
  }
}

function cycleLanguage() {
  if (currentLang === "uz") currentLang = "lat";
  else if (currentLang === "lat") currentLang = "ru";
  else currentLang = "uz";

  applyLanguageUI();
  loadNews();
  loadReels();
  loadNewObjects();
}

function applyLanguageUI() {
  const btn = document.getElementById("lang-toggle");
  if (!btn) return;
  if (currentLang === "uz") btn.textContent = "ЎЗБ";
  else if (currentLang === "lat") btn.textContent = "LOT";
  else btn.textContent = "РУС";
}

function toLatin(text = "") {
  const map = {
    "А":"A","Б":"B","В":"V","Г":"G","Д":"D","Е":"E","Ё":"Yo","Ж":"J","З":"Z","И":"I","Й":"Y",
    "К":"K","Л":"L","М":"M","Н":"N","О":"O","П":"P","Р":"R","С":"S","Т":"T","У":"U","Ф":"F",
    "Х":"X","Ц":"Ts","Ч":"Ch","Ш":"Sh","Щ":"Sh","Ъ":"","Ы":"I","Ь":"","Э":"E","Ю":"Yu","Я":"Ya",
    "Ў":"O'","Қ":"Q","Ғ":"G'","Ҳ":"H",
    "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"yo","ж":"j","з":"z","и":"i","й":"y",
    "к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f",
    "х":"x","ц":"ts","ч":"ch","ш":"sh","щ":"sh","ъ":"","ы":"i","ь":"","э":"e","ю":"yu","я":"ya",
    "ў":"o'","қ":"q","ғ":"g'","ҳ":"h"
  };
  return text.split("").map((ch) => (map[ch] !== undefined ? map[ch] : ch)).join("");
}

function localizeText(uzText = "", ruText = "") {
  if (currentLang === "ru" && ruText) return ruText;
  if (currentLang === "lat") return toLatin(uzText);
  return uzText;
}

function openPage(pageName, btnEl) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  const target = document.getElementById(`page-${pageName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  if (pageName === "home") loadNews();
  if (pageName === "reels") loadReels();
  if (pageName === "objects") loadNewObjects();
  if (pageName === "market") loadMarketAndSponsors();
  if (pageName === "admin") loadAdminDashboard();
}

async function loadTopSlides() {
  const track = document.getElementById("top-slider-track");
  const dots = document.getElementById("slider-dots");
  if (!track || !dots) return;

  const nowIso = new Date().toISOString();
  const { data, error } = await db
    .from("top_slides")
    .select("*")
    .gt("expires_at", nowIso)
    .order("slot_number", { ascending: true });

  if (error || !data || data.length === 0) {
    track.innerHTML = `
      <div class="slide-item">
        <img src="https://placehold.co/800x320/1d4ed8/ffffff?text=KUN24+%E2%80%A2+5+Reklama+Slaydi" alt="Slide" />
        <span class="slide-badge">Reklama</span>
      </div>`;
    dots.innerHTML = `<span class="dot active"></span>`;
    return;
  }

  track.innerHTML = data
    .map(
      (s) => `
      <div class="slide-item" onclick="handleSlideClick(${s.slot_number}, '${s.link_url || ""}')">
        <img src="${s.image_url}" alt="Slide ${s.slot_number}" />
        <span class="slide-badge">Reklama #${s.slot_number}</span>
      </div>`
    )
    .join("");

  dots.innerHTML = data
    .map((_, idx) => `<span class="dot ${idx === 0 ? "active" : ""}"></span>`)
    .join("");

  track.onscroll = () => {
    const activeIdx = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    dots.querySelectorAll(".dot").forEach((d, i) => d.classList.toggle("active", i === activeIdx));
  };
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

async function loadNews() {
  const feed = document.getElementById("news-feed");
  if (!feed) return;
  feed.innerHTML = `<div class="loader">Yuklanmoqda...</div>`;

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
    feed.innerHTML = `<div class="loader">Baza xatosi: ${error.message}</div>`;
    return;
  }

  const { data: adsList } = await db
    .from("feed_ads")
    .select("*")
    .eq("is_active", true)
    .gt("expires_at", nowIso);

  if (!newsList || newsList.length === 0) {
    feed.innerHTML = `<div class="loader">Hozircha yangiliklar yo'q. Admin paneldan yangilik qo'shing.</div>`;
    return;
  }

  let html = "";
  let adIndex = 0;

  newsList.forEach((item, index) => {
    const title = localizeText(item.title_uz, item.title_ru);
    const content = localizeText(item.content_uz, item.content_ru);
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
            <span class="tag-badge">${item.region || "Umumiy"}</span>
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
          <span class="ad-label">Reklama</span>
          ${ad.image_url ? `<img class="news-media" src="${ad.image_url}" alt="${ad.title}" style="margin-bottom:10px;border-radius:12px;" />` : ""}
          <h4 class="news-title">${ad.title}</h4>
          <p class="news-text">${ad.description || ""}</p>
          ${ad.link_url ? `<a class="obj-link-btn" href="${ad.link_url}" target="_blank">${ad.button_text || "Batafsil"}</a>` : ""}
        </div>`;
    }
  });

  feed.innerHTML = html;
}

async function loadReels() {
  const container = document.getElementById("reels-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">Yuklanmoqda...</div>`;

  const nowIso = new Date().toISOString();
  const { data, error } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = `<div class="loader">Xatolik: ${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">Hozircha xalq reportajlari yo'q</div>`;
    return;
  }

  container.innerHTML = data
    .map((item) => {
      const title = localizeText(item.title_uz, item.title_ru);
      const content = localizeText(item.content_uz, item.content_ru);
      return `
        <article class="news-card">
          ${item.media_url ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>` : ""}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${item.region}</span>
              <span>30 kun saqlanadi</span>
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
  container.innerHTML = `<div class="loader">Yuklanmoqda...</div>`;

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
    container.innerHTML = `<div class="loader">Xatolik: ${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">Bu hududda yangi obyektlar yo'q</div>`;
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
          ? `<a class="obj-link-btn" href="${obj.address_or_link}" target="_blank">Bog'lanish / Manzil</a>`
          : `<div style="margin-top:8px;font-size:13px;font-weight:700;">📍 ${obj.address_or_link}</div>`
        : "";

      return `
        <article class="news-card">
          ${mediaHtml}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">🏢 ${obj.region}</span>
              <span>Yangi obyekt</span>
            </div>
            <h3 class="news-title">${localizeText(obj.title)}</h3>
            <p class="news-text">${localizeText(obj.description)}</p>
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

  if (error) return alert("Xatolik: " + error.message);
  alert("Reportaj joylandi!");
  e.target.reset();
  openPage("reels", document.querySelectorAll(".nav-btn")[1]);
}

async function loadMarketAndSponsors() {
  const sponsorsBox = document.getElementById("sponsors-container");
  const pricesBox = document.getElementById("market-prices-box");
  if (!sponsorsBox || !pricesBox) return;

  const { data } = await db.from("market_and_sponsors").select("*").eq("id", 1).single();
  if (!data) return;

  sponsorsBox.innerHTML = `
    <a class="sponsor-box" href="${data.weather_sponsor_link || "#"}" target="_blank">
      <img src="${data.weather_sponsor_logo || "https://placehold.co/240x80/e2e8f0/0f172a?text=Ob-havo+Homiyi"}" alt="Weather sponsor" />
      <small>Ob-havo homiysi</small>
    </a>
    <a class="sponsor-box" href="${data.market_sponsor_link || "#"}" target="_blank">
      <img src="${data.market_sponsor_logo || "https://placehold.co/240x80/e2e8f0/0f172a?text=Bozor+Homiyi"}" alt="Market sponsor" />
      <small>Bozor homiysi</small>
    </a>`;

  pricesBox.innerHTML = `
    <h3 style="margin-bottom:10px;font-size:16px;font-weight:800;">🛒 Kunlik asosiy narxlar</h3>
    <div class="price-row"><span>🥩 Go'sht</span><strong>${data.meat_price}</strong></div>
    <div class="price-row"><span>🌻 Yog'</span><strong>${data.oil_price}</strong></div>
    <div class="price-row"><span>🥔 Kartoshka</span><strong>${data.potato_price}</strong></div>
    <div class="price-row"><span>🧅 Piyoz</span><strong>${data.onion_price}</strong></div>`;
}

function switchAdminTab(btnEl, tabName) {
  document.querySelectorAll(".a-tab").forEach((t) => t.classList.remove("active"));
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
        <button class="del-btn" onclick="deleteRow('top_slides', 'slot_number', ${s.slot_number})">O'chirish</button>
      </div>`
    )
    .join("");

  const { data: ads } = await db.from("feed_ads").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-feedads-list").innerHTML = (ads || [])
    .map(
      (a) => `
      <div class="admin-item">
        <span>${a.title}</span>
        <button class="del-btn" onclick="deleteRow('feed_ads', 'id', '${a.id}')">O'chirish</button>
      </div>`
    )
    .join("");

  const { data: objs } = await db.from("new_objects").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-objects-list").innerHTML = (objs || [])
    .map(
      (o) => `
      <div class="admin-item">
        <span>[${o.region}] ${o.title}</span>
        <button class="del-btn" onclick="deleteRow('new_objects', 'id', '${o.id}')">O'chirish</button>
      </div>`
    )
    .join("");

  const { data: newsRows } = await db.from("news").select("*").order("created_at", { ascending: false }).limit(25);
  document.getElementById("adm-news-list").innerHTML = (newsRows || [])
    .map(
      (n) => `
      <div class="admin-item">
        <span>${n.title_uz}</span>
        <button class="del-btn" onclick="deleteRow('news', 'id', '${n.id}')">O'chirish</button>
      </div>`
    )
    .join("");
}

async function saveAdminNews(e) {
  e.preventDefault();
  const category = document.getElementById("adm-news-cat").value;
  const region = document.getElementById("adm-news-region").value.trim();
  const titleUz = document.getElementById("adm-news-title-uz").value.trim();
  const contentUz = document.getElementById("adm-news-content-uz").value.trim();
  const mediaUrl = document.getElementById("adm-news-media").value.trim();
  const mediaType = /\.(mp4|mov|webm)$/i.test(mediaUrl) ? "video" : "image";

  const { error } = await db.from("news").insert({
    category,
    region,
    title_uz: titleUz,
    content_uz: contentUz,
    media_url: mediaUrl,
    media_type: mediaUrl ? mediaType : null,
    author_id: ADMIN_TELEGRAM_ID,
    is_approved: true
  });

  if (error) return alert("Xatolik: " + error.message);
  alert("Yangilik joylandi!");
  e.target.reset();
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

  if (error) return alert("Xatolik: " + error.message);
  alert("Slayd saqlandi!");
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

  if (error) return alert("Xatolik: " + error.message);
  alert("Reklama qo'shildi!");
  e.target.reset();
  loadAdminLists();
}

async function saveNewObject(e) {
  e.preventDefault();
  const region = document.getElementById("adm-obj-region").value.trim();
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

  if (error) return alert("Xatolik: " + error.message);
  alert("Obyekt joylandi!");
  e.target.reset();
  loadAdminDashboard();
}

async function saveMarketAndSponsors(e) {
  e.preventDefault();
  const payload = {
    id: 1,
    weather_sponsor_logo: document.getElementById("adm-w-logo").value.trim() || null,
    weather_sponsor_link: document.getElementById("adm-w-link").value.trim() || null,
    market_sponsor_logo: document.getElementById("adm-m-logo").value.trim() || null,
    market_sponsor_link: document.getElementById("adm-m-link").value.trim() || null,
    meat_price: document.getElementById("adm-p-meat").value.trim(),
    oil_price: document.getElementById("adm-p-oil").value.trim(),
    potato_price: document.getElementById("adm-p-potato").value.trim(),
    onion_price: document.getElementById("adm-p-onion").value.trim(),
    updated_at: new Date().toISOString()
  };

  const { error } = await db.from("market_and_sponsors").upsert(payload);
  if (error) return alert("Xatolik: " + error.message);
  alert("Bozor va homiylar yangilandi!");
  loadMarketAndSponsors();
}

async function deleteRow(tableName, column, value) {
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from(tableName).delete().eq(column, value);
  if (error) return alert("O'chirishda xatolik: " + error.message);
  loadAdminDashboard();
}
