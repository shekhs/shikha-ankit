(() => {
  const MEMBER_NAME_KEY = "shiank_member_name_v1";
  const MEMBER_EMAIL_KEY = "shiank_member_email_v1";

  // Views
  const setupView = document.getElementById("setupView");
  const loginView = document.getElementById("loginView");
  const dashboardView = document.getElementById("dashboardView");

  // Setup Form
  const quickConfigForm = document.getElementById("quickConfigForm");
  const setupUrlInput = document.getElementById("setupUrlInput");
  const setupKeyInput = document.getElementById("setupKeyInput");
  const resetConfigBtn = document.getElementById("resetConfigBtn");

  // Login Elements
  const loginForm = document.getElementById("loginForm");
  const memberChips = document.getElementById("memberChips");
  const memberNameInput = document.getElementById("memberNameInput");
  const emailInput = document.getElementById("emailInput");
  const passwordInput = document.getElementById("passwordInput");
  const togglePasswordBtn = document.getElementById("togglePasswordBtn");
  const loginError = document.getElementById("loginError");
  const loginSubmitBtn = document.getElementById("loginSubmitBtn");

  // Dashboard Elements
  const signedInMember = document.getElementById("signedInMember");
  const logoutBtn = document.getElementById("logoutBtn");
  const seedPromptBanner = document.getElementById("seedPromptBanner");
  const importSeedsBtn = document.getElementById("importSeedsBtn");
  const foldersList = document.getElementById("foldersList");
  const newFolderBtn = document.getElementById("newFolderBtn");
  const emptyWorkspace = document.getElementById("emptyWorkspace");
  const activeEventPanel = document.getElementById("activeEventPanel");
  const activeChapterBadge = document.getElementById("activeChapterBadge");
  const activeVisibilityBadge = document.getElementById("activeVisibilityBadge");
  const activeEventName = document.getElementById("activeEventName");
  const activeEventSubtitle = document.getElementById("activeEventSubtitle");
  const editEventBtn = document.getElementById("editEventBtn");
  const deleteEventBtn = document.getElementById("deleteEventBtn");

  // Upload Elements
  const step2EventName = document.getElementById("step2EventName");
  const dropEventLabel = document.getElementById("dropEventLabel");
  const batchCaptionInput = document.getElementById("batchCaptionInput");
  const uploadedByInput = document.getElementById("uploadedByInput");
  const dropZone = document.getElementById("dropZone");
  const photoFileInput = document.getElementById("photoFileInput");
  const browsePhotosBtn = document.getElementById("browsePhotosBtn");
  const keepOriginalCheck = document.getElementById("keepOriginalCheck");
  const uploadQueueWrap = document.getElementById("uploadQueueWrap");
  const uploadProgressText = document.getElementById("uploadProgressText");
  const uploadProgressPct = document.getElementById("uploadProgressPct");
  const uploadProgressFill = document.getElementById("uploadProgressFill");
  const uploadQueueList = document.getElementById("uploadQueueList");

  // Grid Elements
  const gridEventTitle = document.getElementById("gridEventTitle");
  const gridPhotoCount = document.getElementById("gridPhotoCount");
  const adminPhotosGrid = document.getElementById("adminPhotosGrid");

  // Event Modal Elements
  const eventModal = document.getElementById("eventModal");
  const eventModalBackdrop = document.getElementById("eventModalBackdrop");
  const eventModalTitle = document.getElementById("eventModalTitle");
  const closeEventModalBtn = document.getElementById("closeEventModalBtn");
  const cancelEventModalBtn = document.getElementById("cancelEventModalBtn");
  const eventModalForm = document.getElementById("eventModalForm");
  const modalEventId = document.getElementById("modalEventId");
  const modalEventName = document.getElementById("modalEventName");
  const modalEventSubtitle = document.getElementById("modalEventSubtitle");
  const modalEventChapter = document.getElementById("modalEventChapter");
  const modalEventDate = document.getElementById("modalEventDate");
  const modalEventVisible = document.getElementById("modalEventVisible");

  const toastEl = document.getElementById("toast");

  let sb = null;
  let bucketName = "wedding-photos";
  let events = [];
  let selectedEventId = null;
  let currentMember = localStorage.getItem(MEMBER_NAME_KEY) || "Shikha";
  let toastTimer = null;
  let isUploading = false;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3400);
  }

  function slugify(text) {
    const clean = text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return clean || "event-" + Math.random().toString(36).slice(2, 7);
  }

  function uid() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function showOnly(viewEl) {
    [setupView, loginView, dashboardView].forEach((v) => v.classList.add("hidden"));
    viewEl.classList.remove("hidden");
  }

  // -------------------- Initialization & Auth --------------------
  async function boot() {
    const cfg = window.ShiankBackend.getConfig();
    bucketName = cfg.bucket || "wedding-photos";

    if (!cfg.isConfigured) {
      showOnly(setupView);
      return;
    }

    sb = window.ShiankBackend.getClient();
    if (!window.SHIANK_CONFIG.SUPABASE_URL) {
      resetConfigBtn.classList.remove("hidden");
    }

    hydrateLoginPresets(cfg);

    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      enterDashboard(data.session.user);
    } else {
      showOnly(loginView);
    }
  }

  function hydrateLoginPresets(cfg) {
    const savedName = localStorage.getItem(MEMBER_NAME_KEY);
    const savedEmail = localStorage.getItem(MEMBER_EMAIL_KEY);
    if (savedName) memberNameInput.value = savedName;
    if (savedEmail) emailInput.value = savedEmail;

    if (cfg.presets && cfg.presets.length) {
      memberChips.innerHTML = "";
      cfg.presets.forEach((p, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isActive = savedName ? savedName === p.label : idx === 0;
        btn.className = "chip" + (isActive ? " active" : "");
        btn.textContent = p.label;
        btn.addEventListener("click", () => {
          document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
          btn.classList.add("active");
          memberNameInput.value = p.label;
          if (p.email) emailInput.value = p.email;
        });
        memberChips.appendChild(btn);
      });
    }
  }

  quickConfigForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const url = setupUrlInput.value.trim();
    const key = setupKeyInput.value.trim();
    if (!url || !key) return;
    window.ShiankBackend.saveOverrideConfig(url, key);
    window.ShiankBackend.resetClient();
    boot();
  });

  resetConfigBtn.addEventListener("click", () => {
    window.ShiankBackend.clearOverrideConfig();
    window.ShiankBackend.resetClient();
    showOnly(setupView);
  });

  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.textContent = isHidden ? "Hide" : "Show";
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = "Signing in...";

    currentMember = memberNameInput.value.trim() || "Family";
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    localStorage.setItem(MEMBER_NAME_KEY, currentMember);
    localStorage.setItem(MEMBER_EMAIL_KEY, email);

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = "Open Upload Studio";

    if (error) {
      loginError.textContent = error.message || "Could not sign in. Check your email & password.";
      loginError.classList.remove("hidden");
      return;
    }

    passwordInput.value = "";
    enterDashboard(data.user);
  });

  logoutBtn.addEventListener("click", async () => {
    await sb.auth.signOut();
    showOnly(loginView);
  });

  async function enterDashboard(user) {
    currentMember = localStorage.getItem(MEMBER_NAME_KEY) || user?.email?.split("@")[0] || "Family";
    signedInMember.textContent = currentMember;
    uploadedByInput.value = currentMember;
    showOnly(dashboardView);
    await loadEvents();
  }

  // -------------------- Load Events & Photos --------------------
  async function loadEvents() {
    const { data: evRows, error: evErr } = await sb
      .from("events")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (evErr) {
      showToast("Error loading events: " + evErr.message);
      return;
    }

    const { data: phRows, error: phErr } = await sb
      .from("photos")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (phErr) {
      showToast("Error loading photos: " + phErr.message);
      return;
    }

    const map = new Map();
    (phRows || []).forEach((p) => {
      if (!map.has(p.event_id)) map.set(p.event_id, []);
      map.get(p.event_id).push(p);
    });

    events = (evRows || []).map((ev) => {
      const photos = map.get(ev.id) || [];
      return { ...ev, photos, photo_count: photos.length };
    });

    seedPromptBanner.classList.toggle("hidden", (phRows || []).length > 0 || events.length === 0);

    if (!selectedEventId || !events.some((ev) => ev.id === selectedEventId)) {
      selectedEventId = events.length ? events[0].id : null;
    }

    renderFoldersList();
    renderActiveWorkspace();
  }

  function renderFoldersList() {
    foldersList.innerHTML = "";
    events.forEach((ev, idx) => {
      const item = document.createElement("div");
      item.className = "folder-item" + (ev.id === selectedEventId ? " active" : "");
      item.innerHTML = `
        <div class="folder-info">
          <div class="folder-name">
            <span>${escapeHtml(ev.name)}</span>
            ${ev.is_visible ? "" : `<span class="folder-hidden-tag">Hidden</span>`}
          </div>
          <div class="folder-meta">${ev.photo_count} ${ev.photo_count === 1 ? "photo" : "photos"}</div>
        </div>
        <div class="folder-order-btns">
          <button type="button" class="order-btn move-up" title="Move Up" ${idx === 0 ? "disabled" : ""}>&uarr;</button>
          <button type="button" class="order-btn move-down" title="Move Down" ${idx === events.length - 1 ? "disabled" : ""}>&darr;</button>
        </div>
      `;

      item.addEventListener("click", (e) => {
        if (e.target.closest(".order-btn")) return;
        selectedEventId = ev.id;
        renderFoldersList();
        renderActiveWorkspace();
      });

      item.querySelector(".move-up").addEventListener("click", () => swapOrder(idx, idx - 1));
      item.querySelector(".move-down").addEventListener("click", () => swapOrder(idx, idx + 1));

      foldersList.appendChild(item);
    });
  }

  async function swapOrder(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= events.length) return;
    const copy = [...events];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);

    for (let i = 0; i < copy.length; i++) {
      await sb.from("events").update({ sort_order: i + 1 }).eq("id", copy[i].id);
    }
    await loadEvents();
    showToast("Updated event order on wedding site");
  }

  function renderActiveWorkspace() {
    const ev = events.find((item) => item.id === selectedEventId);
    if (!ev) {
      emptyWorkspace.classList.remove("hidden");
      activeEventPanel.classList.add("hidden");
      return;
    }

    emptyWorkspace.classList.add("hidden");
    activeEventPanel.classList.remove("hidden");

    activeChapterBadge.textContent = ev.chapter_label || "Chapter";
    activeVisibilityBadge.textContent = ev.is_visible ? "Live on Wedding Site" : "Hidden from Public";
    activeVisibilityBadge.classList.toggle("hidden-public", !ev.is_visible);
    activeEventName.textContent = ev.name;
    activeEventSubtitle.textContent = [ev.subtitle, ev.event_date].filter(Boolean).join(" • ") || "Ready for photos";
    step2EventName.textContent = ev.name;
    dropEventLabel.textContent = ev.name;
    gridEventTitle.textContent = ev.name;
    gridPhotoCount.textContent = String(ev.photos.length);

    renderPhotosGrid(ev);
  }

  function renderPhotosGrid(ev) {
    adminPhotosGrid.innerHTML = "";
    if (!ev.photos.length) {
      adminPhotosGrid.innerHTML = `<p style="color:#6d5850;grid-column:1/-1;">No photos in <strong>${escapeHtml(ev.name)}</strong> yet. Tap <em>Select Photos to Upload</em> above!</p>`;
      return;
    }

    ev.photos.forEach((photo) => {
      const card = document.createElement("div");
      card.className = "admin-photo-card";

      const eventOptions = events
        .map(
          (opt) =>
            `<option value="${opt.id}" ${opt.id === ev.id ? "selected" : ""}>Move to: ${escapeHtml(opt.name)}</option>`
        )
        .join("");

      card.innerHTML = `
        <a class="admin-photo-thumb" href="${photo.original_url || photo.web_url}" target="_blank" rel="noopener" title="Open full size">
          <img src="${photo.thumb_url}" alt="${escapeHtml(photo.caption || ev.name)}" loading="lazy" />
        </a>
        <div class="admin-photo-body">
          <input type="text" class="photo-caption-input" value="${escapeHtml(photo.caption)}" placeholder="Write a short memory/caption..." />
          <div class="photo-byline">Added by ${escapeHtml(photo.uploaded_by || "Family")}</div>
          <div class="photo-actions-row">
            <select class="photo-move-select">${eventOptions}</select>
            <button type="button" class="btn-icon-danger">Remove</button>
          </div>
        </div>
      `;

      const captionInput = card.querySelector(".photo-caption-input");
      captionInput.addEventListener("change", async () => {
        const { error } = await sb
          .from("photos")
          .update({ caption: captionInput.value.trim() })
          .eq("id", photo.id);
        if (error) showToast("Could not save caption: " + error.message);
        else showToast("Caption saved!");
      });

      const moveSelect = card.querySelector(".photo-move-select");
      moveSelect.addEventListener("change", async () => {
        const targetId = Number(moveSelect.value);
        const { error } = await sb
          .from("photos")
          .update({ event_id: targetId })
          .eq("id", photo.id);
        if (error) {
          showToast("Could not move photo: " + error.message);
          return;
        }
        await loadEvents();
        showToast("Moved photo to selected event!");
      });

      const delBtn = card.querySelector(".btn-icon-danger");
      delBtn.addEventListener("click", async () => {
        if (!confirm("Remove this photo from the wedding album?")) return;
        const pathsToDelete = [photo.storage_path, photo.thumb_path, photo.original_path].filter(Boolean);
        if (pathsToDelete.length) {
          await sb.storage.from(bucketName).remove(pathsToDelete);
        }
        const { error } = await sb.from("photos").delete().eq("id", photo.id);
        if (error) {
          showToast("Error removing photo: " + error.message);
          return;
        }
        await loadEvents();
        showToast("Photo removed");
      });

      adminPhotosGrid.appendChild(card);
    });
  }

  // -------------------- One-Click Sample Photos Import --------------------
  importSeedsBtn.addEventListener("click", async () => {
    const seeds = window.SHIANK_SEED_EVENTS || [];
    if (!seeds.length) return;

    importSeedsBtn.disabled = true;
    importSeedsBtn.textContent = "Loading sample photos...";

    let imported = 0;
    for (const seedEv of seeds) {
      const targetEv = events.find((e) => e.slug === seedEv.slug);
      const seedPhoto = (seedEv.photos || [])[0];
      if (!targetEv || !seedPhoto) continue;

      try {
        const resp = await fetch(seedPhoto.web_url);
        if (!resp.ok) continue;
        const blob = await resp.blob();
        const file = new File([blob], `${seedEv.slug}.jpg`, { type: "image/jpeg" });
        await uploadSinglePhotoToEvent(file, targetEv, seedPhoto.caption, "Wedding Archive", false);
        imported++;
      } catch (err) {
        console.warn("Seed import skip:", seedEv.slug, err);
      }
    }

    importSeedsBtn.disabled = false;
    importSeedsBtn.textContent = "Load 9 Sample Photos";
    await loadEvents();
    showToast(`Loaded ${imported} sample photos into your wedding folders!`);
  });

  // -------------------- Event Modal (Create / Edit / Delete) --------------------
  function openEventModal(ev = null) {
    if (ev) {
      eventModalTitle.textContent = "Rename or Edit Event";
      modalEventId.value = String(ev.id);
      modalEventName.value = ev.name;
      modalEventSubtitle.value = ev.subtitle || "";
      modalEventChapter.value = ev.chapter_label || "";
      modalEventDate.value = ev.event_date || "";
      modalEventVisible.checked = Boolean(ev.is_visible);
    } else {
      eventModalTitle.textContent = "Create New Event Folder";
      modalEventId.value = "";
      modalEventName.value = "";
      modalEventSubtitle.value = "";
      modalEventChapter.value = `Chapter ${events.length + 1}`;
      modalEventDate.value = "";
      modalEventVisible.checked = true;
    }
    eventModal.classList.remove("hidden");
    modalEventName.focus();
  }

  function closeEventModal() {
    eventModal.classList.add("hidden");
  }

  newFolderBtn.addEventListener("click", () => openEventModal(null));
  editEventBtn.addEventListener("click", () => {
    const ev = events.find((e) => e.id === selectedEventId);
    if (ev) openEventModal(ev);
  });
  closeEventModalBtn.addEventListener("click", closeEventModal);
  cancelEventModalBtn.addEventListener("click", closeEventModal);
  eventModalBackdrop.addEventListener("click", closeEventModal);

  eventModalForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = modalEventId.value;
    const name = modalEventName.value.trim();
    if (!name) return;

    const payload = {
      name,
      subtitle: modalEventSubtitle.value.trim(),
      chapter_label: modalEventChapter.value.trim(),
      event_date: modalEventDate.value.trim(),
      is_visible: modalEventVisible.checked,
    };

    if (id) {
      const { error } = await sb.from("events").update(payload).eq("id", Number(id));
      if (error) {
        showToast("Could not update event: " + error.message);
        return;
      }
      closeEventModal();
      await loadEvents();
      showToast("Event folder updated!");
    } else {
      let slug = slugify(name);
      if (events.some((ev) => ev.slug === slug)) {
        slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
      }
      const nextOrder = events.reduce((m, ev) => Math.max(m, ev.sort_order || 0), 0) + 1;
      const { data, error } = await sb
        .from("events")
        .insert({ ...payload, slug, sort_order: nextOrder })
        .select()
        .single();

      if (error) {
        showToast("Could not create event: " + error.message);
        return;
      }
      closeEventModal();
      selectedEventId = data.id;
      await loadEvents();
      showToast(`Created "${name}" — live on the wedding website!`);
    }
  });

  deleteEventBtn.addEventListener("click", async () => {
    const ev = events.find((e) => e.id === selectedEventId);
    if (!ev) return;
    const warn =
      ev.photo_count > 0
        ? `Delete "${ev.name}" and all ${ev.photo_count} photo(s) inside it?`
        : `Delete empty folder "${ev.name}"?`;
    if (!confirm(warn)) return;

    const storagePaths = [];
    (ev.photos || []).forEach((p) => {
      if (p.storage_path) storagePaths.push(p.storage_path);
      if (p.thumb_path) storagePaths.push(p.thumb_path);
      if (p.original_path) storagePaths.push(p.original_path);
    });
    if (storagePaths.length) {
      await sb.storage.from(bucketName).remove(storagePaths);
    }

    const { error } = await sb.from("events").delete().eq("id", ev.id);
    if (error) {
      showToast("Could not delete folder: " + error.message);
      return;
    }

    selectedEventId = null;
    await loadEvents();
    showToast(`Deleted "${ev.name}"`);
  });

  // -------------------- Client-Side Image Optimization & Friendly Batch Upload --------------------
  async function resizeImageToJpegBlob(file, maxEdge, quality) {
    const imgUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = imgUrl;
      });

      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const scale = Math.min(1, maxEdge / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, targetW, targetH);

      return await new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Canvas export failed"))),
          "image/jpeg",
          quality
        );
      });
    } finally {
      URL.revokeObjectURL(imgUrl);
    }
  }

  async function uploadSinglePhotoToEvent(file, ev, caption, uploadedBy, keepOriginal) {
    const idPrefix = `${ev.slug}/${uid()}`;
    const thumbPath = `${idPrefix}_thumb.jpg`;
    const webPath = `${idPrefix}_web.jpg`;

    const [thumbBlob, webBlob] = await Promise.all([
      resizeImageToJpegBlob(file, 900, 0.82),
      resizeImageToJpegBlob(file, 2000, 0.9),
    ]);

    const upThumb = await sb.storage.from(bucketName).upload(thumbPath, thumbBlob, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
    if (upThumb.error) throw upThumb.error;

    const upWeb = await sb.storage.from(bucketName).upload(webPath, webBlob, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
    });
    if (upWeb.error) throw upWeb.error;

    const thumbUrl = sb.storage.from(bucketName).getPublicUrl(thumbPath).data.publicUrl;
    const webUrl = sb.storage.from(bucketName).getPublicUrl(webPath).data.publicUrl;
    let originalUrl = webUrl;
    let originalPath = "";

    if (keepOriginal) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const origPath = `${idPrefix}_orig.${ext}`;
      const upOrig = await sb.storage.from(bucketName).upload(origPath, file, {
        cacheControl: "31536000",
      });
      if (!upOrig.error) {
        originalPath = origPath;
        originalUrl = sb.storage.from(bucketName).getPublicUrl(origPath).data.publicUrl;
      }
    }

    const { error: dbErr } = await sb.from("photos").insert({
      event_id: ev.id,
      storage_path: webPath,
      thumb_path: thumbPath,
      original_path: originalPath,
      web_url: webUrl,
      thumb_url: thumbUrl,
      original_url: originalUrl,
      caption: caption || "",
      uploaded_by: uploadedBy || currentMember,
      sort_order: Date.now() % 100000000,
    });
    if (dbErr) throw dbErr;
  }

  browsePhotosBtn.addEventListener("click", () => photoFileInput.click());

  photoFileInput.addEventListener("change", () => {
    if (photoFileInput.files.length) {
      handleBatchUpload(photoFileInput.files);
      photoFileInput.value = "";
    }
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
    });
  });

  dropZone.addEventListener("drop", (e) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleBatchUpload(e.dataTransfer.files);
    }
  });

  async function handleBatchUpload(fileList) {
    if (isUploading) return;
    const ev = events.find((e) => e.id === selectedEventId);
    if (!ev) return;

    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(f.name));
    if (!files.length) {
      showToast("Please select photo files (JPG, PNG, or WebP).");
      return;
    }

    isUploading = true;
    browsePhotosBtn.disabled = true;
    const caption = batchCaptionInput.value.trim();
    const uploadedBy = uploadedByInput.value.trim() || currentMember;
    const keepOriginal = keepOriginalCheck.checked;

    uploadQueueWrap.classList.remove("hidden");
    uploadQueueList.innerHTML = "";
    uploadProgressFill.style.width = "0%";
    uploadProgressPct.textContent = "0%";

    const queueRows = files.map((file) => {
      const row = document.createElement("div");
      row.className = "queue-item";
      row.innerHTML = `
        <span class="queue-item-name">${escapeHtml(file.name)}</span>
        <span class="queue-badge">Waiting</span>
      `;
      uploadQueueList.appendChild(row);
      return row.querySelector(".queue-badge");
    });

    let successCount = 0;
    for (let i = 0; i < files.length; i++) {
      const badge = queueRows[i];
      badge.textContent = "Uploading...";
      badge.className = "queue-badge active";
      uploadProgressText.textContent = `Uploading photo ${i + 1} of ${files.length}...`;

      try {
        await uploadSinglePhotoToEvent(files[i], ev, caption, uploadedBy, keepOriginal);
        badge.textContent = "Done ✓";
        badge.className = "queue-badge done";
        successCount++;
      } catch (err) {
        console.error("Upload failed:", err);
        badge.textContent = "Failed";
        badge.className = "queue-badge err";
      }

      const pct = Math.round(((i + 1) / files.length) * 100);
      uploadProgressFill.style.width = `${pct}%`;
      uploadProgressPct.textContent = `${pct}%`;
    }

    isUploading = false;
    browsePhotosBtn.disabled = false;
    batchCaptionInput.value = "";
    await loadEvents();
    showToast(`Added ${successCount} of ${files.length} photo(s) to ${ev.name}!`);
    setTimeout(() => {
      uploadQueueWrap.classList.add("hidden");
    }, 3500);
  }

  boot();
})();
