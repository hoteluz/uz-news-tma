let editingNewsId = null;

async function loadAdminDashboard() {
  if (!isAdminUser) return;
  await loadAdminStats();
  await loadAdminNewsList();
  await loadAdminReportsList();
  await loadAdminSlidesList();
  await loadAdminFeedAdsList();
  await loadAdminObjectsList();
  await loadAdminContactsForm();
}

function normalizeAdminTabKey(tabKey = "") {
  const k = String(tabKey || "").trim().toLowerCase();
  if (k === "report" || k === "local" || k === "reels") return "reports";
  if (k === "feedads" || k === "ad") return "ads";
  if (k === "slide") return "slides";
  if (k === "object") return "objects";
  if (k === "contact") return "contacts";
  return k;
}

async function switchAdminTab(btnEl, tabKey) {
  const normalized = normalizeAdminTabKey(tabKey);

  document.querySelectorAll(".a-tab, .admin-tab-btn").forEach((b) => {
    b.classList.remove("active");
  });
  if (btnEl) {
    btnEl.classList.add("active");
  }

  document.querySelectorAll(".admin-panel, [id^='admin-tab-'], [id^='adm-tab-']").forEach((p) => {
    p.classList.remove("active");
    p.style.display = "none";
  });

  const targetPanel =
    document.getElementById(`admin-tab-${normalized}`) ||
    document.getElementById(`adm-tab-${normalized}`) ||
    document.getElementById(`admin-tab-${tabKey}`) ||
    document.getElementById(`adm-tab-${tabKey}`);

  if (targetPanel) {
    targetPanel.classList.add("active");
    targetPanel.style.display = "block";
  }

  if (normalized === "reports") {
    await loadAdminReportsList();
  } else if (normalized === "news") {
    await loadAdminNewsList();
  } else if (normalized === "slides") {
    await loadAdminSlidesList();
  } else if (normalized === "ads") {
    await loadAdminFeedAdsList();
  } else if (normalized === "objects") {
    await loadAdminObjectsList();
  } else if (normalized === "contacts") {
    await loadAdminContactsForm();
  }
}

async function loadAdminStats() {
  const [uRes, nRes, rRes, oRes] = await Promise.all([
    db.from("users").select("id", { count: "exact", head: true }),
    db.from("news").select("id", { count: "exact", head: true }).neq("category", "local"),
    db.from("news").select("id", { count: "exact", head: true }).eq("category", "local"),
    db.from("new_objects").select("id", { count: "exact", head: true })
  ]);

  const uEl = document.getElementById("stat-users");
  const nEl = document.getElementById("stat-news");
  const rEl = document.getElementById("stat-reports");
  const oEl = document.getElementById("stat-objects");

  if (uEl) uEl.textContent = String(uRes.count ?? 0);
  if (nEl) nEl.textContent = String(nRes.count ?? 0);
  if (rEl) rEl.textContent = String(rRes.count ?? 0);
  if (oEl) oEl.textContent = String(oRes.count ?? 0);
}

function resetAdminNewsForm() {
  editingNewsId = null;
  const form = document.getElementById("adm-news-form");
  if (form) form.reset();

  const hiddenId = document.getElementById("adm-edit-news-id");
  if (hiddenId) hiddenId.value = "";

  const formTitle = document.getElementById("adm-news-form-title");
  if (formTitle) formTitle.textContent = "Yangi yangilik qo'shish";

  const submitBtn = document.getElementById("adm-news-submit-btn");
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "Tasdiqlash va chiqarish";
  }

  ["adm-news-img-preview", "adm-news-video-preview"].forEach((id) => {
    const box = document.getElementById(id);
    if (box) {
      box.style.display = "none";
      box.innerHTML = "";
    }
  });

  const regSel = document.getElementById("adm-news-region");
  if (regSel && [...regSel.options].some((o) => o.value === "uzbekistan")) {
    regSel.value = "uzbekistan";
    if (typeof syncDistrictSelect === "function") {
      syncDistrictSelect("adm-news-region", "adm-news-district", "adm-news-district-wrap", true);
    }
  }
}

function cancelEditNews() {
  resetAdminNewsForm();
}

function resolveAdminNewsRegion() {
  const regIdVal = document.getElementById("adm-news-region")?.value || "uzbekistan";
  if (regIdVal === "uzbekistan" || regIdVal === "ALL") {
    return "O'zbekiston (Respublika)";
  }
  const regionObj = typeof REGIONS_DATA !== "undefined" ? REGIONS_DATA.find((r) => r.id === regIdVal) : null;
  const distVal = document.getElementById("adm-news-district")?.value;
  if (distVal && distVal !== "ALL") {
    return `${regionObj ? regionObj.uz_lat : regIdVal} — ${distVal}`;
  }
  return regionObj ? regionObj.uz_lat : regIdVal;
}

async function saveAdminNews(e) {
  e.preventDefault();
  const form = e.target;
  const submitBtn = document.getElementById("adm-news-submit-btn") || form.querySelector("button[type='submit']");

  const category = document.getElementById("adm-news-cat")?.value || "uzbekistan";
  const region = resolveAdminNewsRegion();

  const titleUz = (document.getElementById("adm-news-title-uz")?.value || "").trim();
  const contentUz = (document.getElementById("adm-news-content-uz")?.value || "").trim();
  let titleRu = (document.getElementById("adm-news-title-ru")?.value || "").trim();
  let contentRu = (document.getElementById("adm-news-content-ru")?.value || "").trim();

  if (!titleUz || !contentUz) {
    alert("Sarlavha va matnni to'ldiring!");
    return;
  }

  const imgFile = document.getElementById("adm-news-img-file")?.files?.[0];
  const vidFile = document.getElementById("adm-news-video-file")?.files?.[0];

  const existingId = editingNewsId || document.getElementById("adm-edit-news-id")?.value || "";
  const existingItem = existingId ? window._admNewsMap?.[existingId] : null;

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Yuklanmoqda...";
    }

    if (!titleRu && typeof translateTextApi === "function") {
      const latTitle = typeof hasCyrillic === "function" && hasCyrillic(titleUz) ? cyrillicToLatin(titleUz) : titleUz;
      titleRu = await translateTextApi(latTitle, "uz", "ru");
    }
    if (!contentRu && typeof translateTextApi === "function") {
      const latBody = typeof hasCyrillic === "function" && hasCyrillic(contentUz) ? cyrillicToLatin(contentUz) : contentUz;
      contentRu = await translateTextApi(latBody, "uz", "ru");
    }

    let imageUrl =
      existingItem && existingItem.media_type !== "video"
        ? existingItem.media_url || ""
        : "";
    let videoUrl =
      existingItem?.video_url ||
      (existingItem?.media_type === "video" ? existingItem.media_url || "" : "");

    if (imgFile) {
      imageUrl = await uploadFileToStorage(imgFile, "news_images");
    }
    if (vidFile) {
      videoUrl = await uploadFileToStorage(vidFile, "news_videos");
    }

    const finalMediaUrl = imageUrl || videoUrl || "";
    const finalMediaType = imageUrl ? "image" : videoUrl ? "video" : "none";

    const payload = {
      category,
      region,
      title_uz: titleUz,
      content_uz: contentUz,
      title_ru: titleRu,
      content_ru: contentRu,
      media_url: finalMediaUrl,
      media_type: finalMediaType,
      status: "approved",
      is_approved: true
    };

    if (!existingId) {
      payload.author_id = currentUser?.id || ADMIN_TELEGRAM_ID;
      payload.expires_at = new Date(Date.now() + 30 * 86400000).toISOString();
    }

    const payloadWithVideo = videoUrl ? { ...payload, video_url: videoUrl } : payload;

    let dbError = null;
    if (existingId) {
      const res = await db.from("news").update(payloadWithVideo).eq("id", existingId);
      dbError = res.error;
      if (dbError && String(dbError.message || "").includes("video_url")) {
        const retry = await db.from("news").update(payload).eq("id", existingId);
        dbError = retry.error;
      }
    } else {
      const res = await db.from("news").insert(payloadWithVideo);
      dbError = res.error;
      if (dbError && String(dbError.message || "").includes("video_url")) {
        const retry = await db.from("news").insert(payload);
        dbError = retry.error;
      }
    }

    if (dbError) throw new Error(dbError.message);

    resetAdminNewsForm();

    await loadAdminStats();
    await loadAdminNewsList();
    if (typeof loadNews === "function") await loadNews();
    if (typeof refreshUnreadBadge === "function") await refreshUnreadBadge();

    alert(existingId ? "Yangilik yangilandi va forma tozalandi!" : "Yangilik joylandi va forma tozalandi!");
  } catch (err) {
    alert("Xato: " + err.message);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Tasdiqlash va chiqarish";
    }
  }
}

async function loadAdminNewsList() {
  const listEl = document.getElementById("adm-news-list");
  if (!listEl) return;

  const { data, error } = await db
    .from("news")
    .select("*")
    .neq("category", "local")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    listEl.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  window._admNewsMap = {};
  (data || []).forEach((item) => {
    window._admNewsMap[item.id] = item;
  });

  if (!data || !data.length) {
    listEl.innerHTML = `<div class="loader">Yangiliklar yo'q</div>`;
    return;
  }

  listEl.innerHTML = data
    .map((item) => {
      const title = typeof getDisplayTextByLang === "function" ? getDisplayTextByLang(item, "title") : item.title_uz;
      const hasImg = Boolean(item.media_type !== "video" && item.media_url);
      const hasVid = Boolean(item.video_url || item.media_type === "video");
      return `
        <div class="admin-item-card">
          <div class="admin-item-top">
            <span>${title}</span>
            <span class="status-pill status-approved">${item.category}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">
            ${formatLocationDisplay(item.region)} • ${formatExactDateTime(item.created_at)}
            ${hasImg ? " • 🖼 Rasm bor" : ""}${hasVid ? " • 🎬 Video bor" : ""}
          </div>
          <div class="admin-actions">
            <button type="button" class="btn-edit" onclick="startEditAdminNews('${item.id}')">Tahrirlash</button>
            <button type="button" class="btn-del" onclick="deleteAdminNews('${item.id}')">O'chirish</button>
          </div>
        </div>`;
    })
    .join("");
}

function startEditAdminNews(id) {
  const item = window._admNewsMap?.[id];
  if (!item) return;

  editingNewsId = id;
  document.getElementById("adm-edit-news-id").value = id;
  document.getElementById("adm-news-form-title").textContent = "Yangilikni tahrirlash";
  document.getElementById("adm-news-cat").value = item.category || "uzbekistan";
  document.getElementById("adm-news-title-uz").value = item.title_uz || "";
  document.getElementById("adm-news-content-uz").value = item.content_uz || "";
  document.getElementById("adm-news-title-ru").value = item.title_ru || "";
  document.getElementById("adm-news-content-ru").value = item.content_ru || "";

  const imgPrev = document.getElementById("adm-news-img-preview");
  if (imgPrev) {
    if (item.media_type !== "video" && item.media_url) {
      imgPrev.style.display = "block";
      imgPrev.innerHTML = `<img src="${item.media_url}" alt="Rasm" />`;
    } else {
      imgPrev.style.display = "none";
      imgPrev.innerHTML = "";
    }
  }

  const vidPrev = document.getElementById("adm-news-video-preview");
  const vidUrl = item.video_url || (item.media_type === "video" ? item.media_url : "");
  if (vidPrev) {
    if (vidUrl) {
      vidPrev.style.display = "block";
      vidPrev.innerHTML = `<video src="${vidUrl}" controls playsinline></video>`;
    } else {
      vidPrev.style.display = "none";
      vidPrev.innerHTML = "";
    }
  }

  document.getElementById("adm-news-form")?.scrollIntoView({ behavior: "smooth" });
}

async function deleteAdminNews(id) {
  if (!confirm("Bu yangilikni o'chirishni tasdiqlaysizmi?")) return;
  const { error } = await db.from("news").delete().eq("id", id);
  if (error) {
    alert("O'chirishda xato: " + error.message);
    return;
  }
  if (editingNewsId === id) resetAdminNewsForm();
  await loadAdminStats();
  await loadAdminNewsList();
  await loadAdminReportsList();
  if (typeof loadNews === "function") await loadNews();
  if (typeof loadReels === "function") await loadReels();
}

function getAdminReportsContainer() {
  return (
    document.getElementById("adm-reports-list") ||
    document.getElementById("admin-reports-list") ||
    document.getElementById("admin-tab-reports") ||
    document.getElementById("adm-tab-reports")
  );
}

async function loadAdminReportsList() {
  const listEl = getAdminReportsContainer();
  if (!listEl) return;

  listEl.style.display = "block";
  listEl.innerHTML = `<div class="loader">Reportajlar yuklanmoqda...</div>`;

  const { data, error } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    listEl.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  if (!data || !data.length) {
    listEl.innerHTML = `<div class="loader">Reportajlar yo'q</div>`;
    return;
  }

  listEl.innerHTML = data
    .map((r) => {
      const isApp = r.status === "approved" || Boolean(r.is_approved);
      const vidUrl = r.video_url || r.media_url || "";
      const title = typeof decodeHtmlEntities === "function" ? decodeHtmlEntities(r.title_uz || "Reportaj") : r.title_uz || "Reportaj";
      const desc = typeof decodeHtmlEntities === "function" ? decodeHtmlEntities(r.content_uz || "") : r.content_uz || "";
      return `
        <div class="admin-item-card" style="padding:12px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:10px;background:#fff;">
          <div class="admin-item-top" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span><b>${title}</b></span>
            <span class="status-pill ${isApp ? "status-approved" : "status-pending"}">${isApp ? "Tasdiqlangan" : "Kutilmoqda"}</span>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin:4px 0 8px;">${formatLocationDisplay(r.region)} • ${formatExactDateTime(r.created_at)}</div>
          ${desc ? `<div style="font-size:13px;margin-bottom:8px;">${desc}</div>` : ""}
          ${vidUrl ? `<video src="${vidUrl}" controls playsinline preload="metadata" style="width:100%;max-height:220px;border-radius:8px;margin-bottom:8px;"></video>` : ""}
          <div class="admin-actions" style="display:flex;gap:8px;">
            ${!isApp ? `<button type="button" class="btn-approve" onclick="approveReport('${r.id}')">Tasdiqlash</button>` : ""}
            <button type="button" class="btn-del" onclick="deleteAdminNews('${r.id}')">O'chirish</button>
          </div>
        </div>`;
    })
    .join("");
}

async function approveReport(id) {
  try {
    const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
    const { error } = await db
      .from("news")
      .update({
        status: "approved",
        is_approved: true,
        expires_at: expiresAt
      })
      .eq("id", id);

    if (error) {
      alert("Tasdiqlashda xato: " + error.message);
      return;
    }

    alert("Reportaj tasdiqlandi!");
    await loadAdminStats();
    await loadAdminReportsList();
    if (typeof loadReels === "function") await loadReels();
    if (typeof loadNews === "function") await loadNews();
  } catch (err) {
    alert("Xato: " + err.message);
  }
}

async function saveTopSlide(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  const slotNumber = Number(document.getElementById("adm-slide-slot")?.value || 1);
  const file = document.getElementById("adm-slide-img-file")?.files?.[0];
  const linkUrl = (document.getElementById("adm-slide-link")?.value || "").trim();
  const days = Number(document.getElementById("adm-slide-days")?.value || 7);

  if (!file) return;

  try {
    btn.disabled = true;
    btn.textContent = "Yuklanmoqda...";
    const imageUrl = await uploadFileToStorage(file, "slides");
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db
      .from("top_slides")
      .upsert(
        { slot_number: slotNumber, image_url: imageUrl, link_url: linkUrl, expires_at: expiresAt },
        { onConflict: "slot_number" }
      );
    if (error) throw new Error(error.message);

    e.target.reset();
    const prev = document.getElementById("adm-slide-img-preview");
    if (prev) {
      prev.style.display = "none";
      prev.innerHTML = "";
    }
    await loadAdminSlidesList();
    if (typeof loadTopSlides === "function") await loadTopSlides();
    alert("Slayd saqlandi!");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Slaydni saqlash";
  }
}

async function loadAdminSlidesList() {
  const listEl = document.getElementById("adm-slides-list");
  if (!listEl) return;
  const { data } = await db.from("top_slides").select("*").order("slot_number", { ascending: true });
  listEl.innerHTML = (data || [])
    .map(
      (s) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>${s.slot_number}-slayd</span>
          <span style="font-size:12px;color:var(--text-muted);">Klik: ${Number(s.clicks_count || 0)}</span>
        </div>
        <div style="font-size:12px;color:var(--text-muted);">Muddati: ${formatExactDateTime(s.expires_at)}</div>
      </div>`
    )
    .join("");
}

async function saveFeedAd(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  const title = (document.getElementById("adm-ad-title")?.value || "").trim();
  const description = (document.getElementById("adm-ad-desc")?.value || "").trim();
  const file = document.getElementById("adm-ad-img-file")?.files?.[0];
  const linkUrl = (document.getElementById("adm-ad-link")?.value || "").trim();
  const days = Number(document.getElementById("adm-ad-days")?.value || 7);

  try {
    btn.disabled = true;
    btn.textContent = "Yuklanmoqda...";
    const imageUrl = file ? await uploadFileToStorage(file, "feed_ads") : "";
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db.from("feed_ads").insert({
      title,
      description,
      image_url: imageUrl,
      link_url: linkUrl,
      is_active: true,
      expires_at: expiresAt
    });
    if (error) throw new Error(error.message);

    e.target.reset();
    const prev = document.getElementById("adm-ad-img-preview");
    if (prev) {
      prev.style.display = "none";
      prev.innerHTML = "";
    }
    await loadAdminFeedAdsList();
    if (typeof loadNews === "function") await loadNews();
    alert("Lenta reklama qo'shildi!");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Lenta reklama qo'shish";
  }
}

async function loadAdminFeedAdsList() {
  const listEl = document.getElementById("adm-feedads-list");
  if (!listEl) return;
  const { data } = await db.from("feed_ads").select("*").order("created_at", { ascending: false }).limit(20);
  listEl.innerHTML = (data || [])
    .map(
      (ad) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>${ad.title}</span>
          <button type="button" class="btn-del" onclick="deleteFeedAd('${ad.id}')">O'chirish</button>
        </div>
        <div style="font-size:12px;color:var(--text-muted);">Muddati: ${formatExactDateTime(ad.expires_at)}</div>
      </div>`
    )
    .join("");
}

async function deleteFeedAd(id) {
  await db.from("feed_ads").delete().eq("id", id);
  await loadAdminFeedAdsList();
  if (typeof loadNews === "function") await loadNews();
}

async function saveNewObject(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  const region =
    typeof getSelectedLocationString === "function"
      ? getSelectedLocationString("adm-obj-region", "adm-obj-district")
      : document.getElementById("adm-obj-region")?.value || "O'zbekiston (Respublika)";
  const title = (document.getElementById("adm-obj-title")?.value || "").trim();
  const description = (document.getElementById("adm-obj-desc")?.value || "").trim();
  const file = document.getElementById("adm-obj-media-file")?.files?.[0];
  const addressOrLink = (document.getElementById("adm-obj-link")?.value || "").trim();
  const days = Number(document.getElementById("adm-obj-days")?.value || 30);

  if (!file) return;

  try {
    btn.disabled = true;
    btn.textContent = "Yuklanmoqda...";
    const mediaType = file.type.startsWith("video/") ? "video" : "image";
    const mediaUrl = await uploadFileToStorage(file, "objects");
    const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

    const { error } = await db.from("new_objects").insert({
      region,
      title,
      description,
      media_url: mediaUrl,
      media_type: mediaType,
      address_or_link: addressOrLink,
      is_paid_active: true,
      expires_at: expiresAt
    });
    if (error) throw new Error(error.message);

    e.target.reset();
    const prev = document.getElementById("adm-obj-media-preview");
    if (prev) {
      prev.style.display = "none";
      prev.innerHTML = "";
    }
    await loadAdminStats();
    await loadAdminObjectsList();
    if (typeof loadNewObjects === "function") await loadNewObjects();
    alert("Obyekt joylandi!");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Obyektni joylash";
  }
}

async function loadAdminObjectsList() {
  const listEl = document.getElementById("adm-objects-list");
  if (!listEl) return;
  const { data } = await db.from("new_objects").select("*").order("created_at", { ascending: false }).limit(20);
  listEl.innerHTML = (data || [])
    .map(
      (o) => `
      <div class="admin-item-card">
        <div class="admin-item-top">
          <span>${o.title}</span>
          <button type="button" class="btn-del" onclick="deleteNewObject('${o.id}')">O'chirish</button>
        </div>
        <div style="font-size:12px;color:var(--text-muted);">${formatLocationDisplay(o.region)} • ${formatExactDateTime(o.created_at)}</div>
      </div>`
    )
    .join("");
}

async function deleteNewObject(id) {
  await db.from("new_objects").delete().eq("id", id);
  await loadAdminStats();
  await loadAdminObjectsList();
  if (typeof loadNewObjects === "function") await loadNewObjects();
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
  const payload = {
    id: 1,
    telegram: (document.getElementById("adm-c-tg")?.value || "").trim(),
    phone: (document.getElementById("adm-c-phone")?.value || "").trim(),
    email: (document.getElementById("adm-c-email")?.value || "").trim(),
    note: (document.getElementById("adm-c-note")?.value || "").trim()
  };

  const { error } = await db.from("app_contacts").upsert(payload, { onConflict: "id" });
  if (error) {
    alert(error.message);
    return;
  }
  if (typeof loadContactsBox === "function") await loadContactsBox();
  alert("Kontaktlar saqlandi!");
}
