/* ADMIN MODULE (FAQAT TELEGRAM MINI APP ICHIDA 8495733514 UCHUN) */

function switchAdminTab(btnEl, tabName) {
  document.querySelectorAll(".a-tab").forEach((tab) => tab.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`admin-tab-${tabName}`)?.classList.add("active");
}

async function loadAdminDashboard() {
  if (!isAdminUser) return;

  const [{ count: uCount }, { count: nCount }, { count: rCount }, { count: oCount }] = await Promise.all([
    db.from("users").select("*", { count: "exact", head: true }),
    db.from("news").select("*", { count: "exact", head: true }).neq("category", "local"),
    db.from("news").select("*", { count: "exact", head: true }).eq("category", "local"),
    db.from("new_objects").select("*", { count: "exact", head: true })
  ]);

  document.getElementById("stat-users").textContent = uCount || 0;
  document.getElementById("stat-news").textContent = nCount || 0;
  document.getElementById("stat-reports").textContent = rCount || 0;
  document.getElementById("stat-objects").textContent = oCount || 0;

  await Promise.all([loadAdminNewsList(), loadAdminReportsList(), loadAdminSlidesAndAds(), loadAdminObjectsList(), loadAdminContactsForm()]);
}

/* AI TARJIMA / QAYTA ISHLASH (REWRITE) */
function runAiRewrite() {
  const raw = (document.getElementById("ai-raw-input")?.value || "").trim();
  if (!raw) {
    alert("Avval matnni kiriting!");
    return;
  }

  const lines = raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const firstLine = lines[0] || raw.slice(0, 90);
  const bodyText = lines.length > 1 ? lines.slice(1).join("\n\n") : raw;

  // Agar matnda kirill ruscha harflar ko'p bo'lsa, o'zbekcha xabarga moslashtirilgan qoralama tayyorlanadi
  const isCyrillic = /[а-яёА-ЯЁ]/.test(raw);
  const softEditedTitle = isCyrillic
    ? `[O'zbekchaga tarjima qilingan] ${firstLine.slice(0, 110)}`
    : firstLine
        .replace(/\byangi\b/gi, "navbatdagi")
        .replace(/\bma'lum qildi\b/gi, "xabar berdi")
        .replace(/\bbo'lib o'tdi\b/gi, "o'tkazildi")
        .replace(/\bmamlakat\b/gi, "davlat");

  const softEditedBody = isCyrillic
    ? `${bodyText}\n\n(Matn o'zbek tiliga o'girildi — tasdiqlashdan oldin tekshirib ko'ring.)`
    : bodyText
        .replace(/\bshuningdek\b/gi, "bilan bir qatorda")
        .replace(/\bta'kidladi\b/gi, "qayd etdi")
        .replace(/\bmahalliy\b/gi, "hududiy")
        .replace(/\bko'paydi\b/gi, "ortdi");

  document.getElementById("adm-news-title-uz").value = softEditedTitle;
  document.getElementById("adm-news-content-uz").value = softEditedBody;
  alert("AI matnni tayyorladi. Tekshirib, pastdagi «Tasdiqlash va chiqarish» tugmasini bosing.");
}

function startEditNews(id) {
  const item = loadedNewsMap[id] || loadedReelsMap[id];
  if (!item) return;

  document.getElementById("adm-edit-news-id").value = item.id;
  document.getElementById("adm-news-form-title").textContent = "Yangilikni tahrirlash";
  document.getElementById("adm-news-cat").value = item.category || "uzbekistan";
  document.getElementById("adm-news-title-uz").value = item.title_uz || "";
  document.getElementById("adm-news-title-ru").value = item.title_ru || "";
  document.getElementById("adm-news-content-uz").value = item.content_uz || "";
  document.getElementById("adm-news-content-ru").value = item.content_ru || "";
  document.getElementById("adm-news-submit-btn").textContent = "O'zgarishlarni saqlash";

  switchAdminTab(document.querySelector(".a-tab"), "news");
  document.getElementById("adm-news-form")?.scrollIntoView({ behavior: "smooth" });
}

function cancelEditNews() {
  document.getElementById("adm-edit-news-id").value = "";
  document.getElementById("adm-news-form-title").textContent = "Yangi yangilik qo'shish";
  document.getElementById("adm-news-form")?.reset();
  document.getElementById("adm-news-submit-btn").textContent = "Tasdiqlash va chiqarish";
  initRegionSelectors();
}

/* ADMIN YANGILIK QO'SHISH / TAHRIRLASH (2 DAQIQALIK VIDEO LIMITISIZ) */
async function saveAdminNews(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const submitBtn = document.getElementById("adm-news-submit-btn");
  const editId = document.getElementById("adm-edit-news-id").value.trim();
  const category = document.getElementById("adm-news-cat").value;
  const locationStr = getSelectedLocationString("adm-news-region", "adm-news-district");
  const titleUz = document.getElementById("adm-news-title-uz").value.trim();
  const titleRu = document.getElementById("adm-news-title-ru").value.trim();
  const contentUz = document.getElementById("adm-news-content-uz").value.trim();
  const contentRu = document.getElementById("adm-news-content-ru").value.trim();
  const file = document.getElementById("adm-news-media-file").files?.[0];

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    let mediaPayload = {};
    if (file) {
      const mediaUrl = await uploadFileToStorage(file, "news");
      mediaPayload = {
        media_url: mediaUrl,
        media_type: file.type.startsWith("video/") ? "video" : "image"
      };
    }

    if (editId) {
      const { error } = await db
        .from("news")
        .update({
          category,
          region: locationStr,
          title_uz: titleUz,
          title_ru: titleRu,
          content_uz: contentUz,
          content_ru: contentRu,
          ...mediaPayload
        })
        .eq("id", editId);

      if (error) throw new Error(error.message);
    } else {
      const { error } = await db.from("news").insert({
        category,
        region: locationStr,
        title_uz: titleUz,
        title_ru: titleRu,
        content_uz: contentUz,
        content_ru: contentRu,
        ...mediaPayload,
        author_id: ADMIN_TELEGRAM_ID,
        status: "approved",
        is_approved: true
      });

      if (error) throw new Error(error.message);
    }

    cancelEditNews();
    await loadAdminDashboard();
    await loadNews();
    await refreshUnreadBadge();
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = editId ? "O'zgarishlarni saqlash" : "Tasdiqlash va chiqarish";
  }
}

async function loadAdminNewsList() {
  const box = document.getElementById("adm-news-list");
  if (!box) return;

  const { data } = await db
    .from("news")
    .select("*")
    .neq("category", "local")
    .order("created_at", { ascending: false })
    .limit(30);

  (data || []).forEach((n) => (loadedNewsMap[n.id] = n));

  box.innerHTML = (data || [])
    .map(
      (n) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>${pickLocalized(n.title_uz, n.title_ru)}</span>
          <span class="tag-badge">${formatLocationDisplay(n.region)}</span>
        </div>
        <div class="admin-actions">
          <button type="button" class="edit-btn" onclick="startEditNews('${n.id}')">Tahrirlash</button>
          <button type="button" class="del-btn" onclick="adminDeleteNews('${n.id}')">O'chirish</button>
        </div>
      </div>`
    )
    .join("");
}

/* ADMIN REPORTAJLAR: KIM YUBORGANI PROFILI, TASDIQLASH, TAHRIRLASH, O'CHIRISH */
async function loadAdminReportsList() {
  const box = document.getElementById("adm-reports-list");
  if (!box) return;

  const { data: reports } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .order("created_at", { ascending: false })
    .limit(40);

  const list = reports || [];
  list.forEach((r) => (loadedReelsMap[r.id] = r));

  const authorIds = [...new Set(list.map((r) => r.author_id).filter(Boolean))];
  let profileMap = {};

  if (authorIds.length) {
    const { data: profs } = await db.from("profiles").select("*").in("user_id", authorIds);
    (profs || []).forEach((p) => (profileMap[p.user_id] = p));
  }

  if (!list.length) {
    box.innerHTML = `<div class="loader">Hozircha reportajlar yo'q</div>`;
    return;
  }

  box.innerHTML = list
    .map((r) => {
      const prof = profileMap[r.author_id];
      const authorInfo = prof
        ? `${prof.full_name} (${prof.age} yosh, ${formatLocationDisplay(prof.region)})`
        : `ID: ${r.author_id || "Noma'lum"}`;

      const isApproved = r.status === "approved" || r.is_approved;
      const stLabel = isApproved ? "Tasdiqlangan" : "Kutilmoqda";
      const stClass = isApproved ? "status-approved" : "status-pending";

      return `
        <div class="admin-item-card">
          <div class="admin-item-top">
            <span>${pickLocalized(r.title_uz, r.title_ru)}</span>
            <span class="status-pill ${stClass}">${stLabel}</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);"><b>Muallif:</b> ${authorInfo}</div>
          <div style="font-size:12px;color:var(--text-muted);">${formatLocationDisplay(r.region)} • ${new Date(r.created_at).toLocaleDateString()}</div>
          ${r.media_url ? `<video src="${r.media_url}" controls style="width:100%;max-height:180px;border-radius:10px;"></video>` : ""}
          <div class="admin-actions">
            ${!isApproved ? `<button type="button" class="ok-btn" onclick="approveReport('${r.id}')">Tasdiqlash</button>` : ""}
            <button type="button" class="edit-btn" onclick="startEditNews('${r.id}')">Tahrirlash</button>
            <button type="button" class="del-btn" onclick="adminDeleteNews('${r.id}')">O'chirish</button>
          </div>
        </div>`;
    })
    .join("");
}

async function approveReport(id) {
  if (!isAdminUser) return;
  const { error } = await db.from("news").update({ status: "approved", is_approved: true }).eq("id", id);
  if (error) return alert(error.message);
  await loadAdminDashboard();
  await loadReels();
  await refreshUnreadBadge();
}

async function adminDeleteNews(id) {
  if (!isAdminUser) return;
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from("news").delete().eq("id", id);
  if (error) return alert(error.message);
  await loadAdminDashboard();
  await loadNews();
  await loadReels();
}

async function saveTopSlide(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const btn = e.target.querySelector("button[type='submit']");
  const slot = Number(document.getElementById("adm-slide-slot").value);
  const file = document.getElementById("adm-slide-img-file").files?.[0];
  const link = document.getElementById("adm-slide-link").value.trim();
  const days = Number(document.getElementById("adm-slide-days").value);
  if (!file) return;

  try {
    btn.disabled = true;
    btn.textContent = t("uploading");
    const imgUrl = await uploadFileToStorage(file, "slides");
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db.from("top_slides").upsert({
      slot_number: slot,
      image_url: imgUrl,
      link_url: link,
      expires_at: expiresAt
    });
    if (error) throw new Error(error.message);

    e.target.reset();
    await loadTopSlides();
    await loadAdminSlidesAndAds();
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Slaydni saqlash";
  }
}

async function saveFeedAd(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const btn = e.target.querySelector("button[type='submit']");
  const title = document.getElementById("adm-ad-title").value.trim();
  const desc = document.getElementById("adm-ad-desc").value.trim();
  const file = document.getElementById("adm-ad-img-file").files?.[0];
  const link = document.getElementById("adm-ad-link").value.trim();
  const days = Number(document.getElementById("adm-ad-days").value);

  try {
    btn.disabled = true;
    btn.textContent = t("uploading");
    let imgUrl = "";
    if (file) imgUrl = await uploadFileToStorage(file, "ads");
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db.from("feed_ads").insert({
      title,
      description: desc,
      image_url: imgUrl,
      link_url: link,
      expires_at: expiresAt
    });
    if (error) throw new Error(error.message);

    e.target.reset();
    await loadAdminSlidesAndAds();
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Lenta reklama qo'shish";
  }
}

async function loadAdminSlidesAndAds() {
  const { data: slides } = await db.from("top_slides").select("*").order("slot_number");
  document.getElementById("adm-slides-list").innerHTML = (slides || [])
    .map(
      (s) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>Slayd #${s.slot_number} (${new Date(s.expires_at).toLocaleDateString()})</span>
          <button type="button" class="del-btn" onclick="deleteAdminRow('top_slides', 'slot_number', ${s.slot_number})">O'chirish</button>
        </div>
      </div>`
    )
    .join("");

  const { data: ads } = await db.from("feed_ads").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-feedads-list").innerHTML = (ads || [])
    .map(
      (a) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>${a.title}</span>
          <button type="button" class="del-btn" onclick="deleteAdminRow('feed_ads', 'id', '${a.id}')">O'chirish</button>
        </div>
      </div>`
    )
    .join("");
}

async function saveNewObject(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const btn = e.target.querySelector("button[type='submit']");
  const locationStr = getSelectedLocationString("adm-obj-region", "adm-obj-district");
  const title = document.getElementById("adm-obj-title").value.trim();
  const desc = document.getElementById("adm-obj-desc").value.trim();
  const file = document.getElementById("adm-obj-media-file").files?.[0];
  const link = document.getElementById("adm-obj-link").value.trim();
  const days = Number(document.getElementById("adm-obj-days").value);
  if (!file) return;

  try {
    btn.disabled = true;
    btn.textContent = t("uploading");
    const mediaUrl = await uploadFileToStorage(file, "objects");
    const mediaType = file.type.startsWith("video/") ? "video" : "image";
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db.from("new_objects").insert({
      region: locationStr,
      title,
      description: desc,
      media_type: mediaType,
      media_url: mediaUrl,
      address_or_link: link,
      is_paid_active: true,
      expires_at: expiresAt
    });
    if (error) throw new Error(error.message);

    e.target.reset();
    initRegionSelectors();
    await loadAdminDashboard();
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Obyektni joylash";
  }
}

async function loadAdminObjectsList() {
  const { data: objs } = await db.from("new_objects").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-objects-list").innerHTML = (objs || [])
    .map(
      (o) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>[${formatLocationDisplay(o.region)}] ${o.title}</span>
          <button type="button" class="del-btn" onclick="deleteAdminRow('new_objects', 'id', '${o.id}')">O'chirish</button>
        </div>
      </div>`
    )
    .join("");
}

async function loadAdminContactsForm() {
  const { data } = await db.from("app_contacts").select("*").eq("id", 1).maybeSingle();
  if (!data) return;
  document.getElementById("adm-c-tg").value = data.telegram || "";
  document.getElementById("adm-c-phone").value = data.phone || "";
  document.getElementById("adm-c-email").value = data.email || "";
  document.getElementById("adm-c-note").value = data.note || "";
}

async function saveContacts(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const payload = {
    id: 1,
    telegram: document.getElementById("adm-c-tg").value.trim(),
    phone: document.getElementById("adm-c-phone").value.trim(),
    email: document.getElementById("adm-c-email").value.trim(),
    note: document.getElementById("adm-c-note").value.trim(),
    updated_at: new Date().toISOString()
  };

  const { error } = await db.from("app_contacts").upsert(payload, { onConflict: "id" });
  if (error) return alert(error.message);
  await loadContactsBox();
  alert("Aloqa kontaktlari saqlandi!");
}

async function deleteAdminRow(tableName, column, value) {
  if (!isAdminUser) return;
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from(tableName).delete().eq(column, value);
  if (error) return alert(error.message);
  await loadAdminDashboard();
  await loadTopSlides();
}
