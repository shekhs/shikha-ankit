(() => {
  const scrollContainer = document.getElementById("weddingScroll");
  const siteHeader = document.getElementById("siteHeader");
  const headerEventLabel = document.getElementById("headerEventLabel");
  const heroEventPills = document.getElementById("heroEventPills");
  const eventsContainer = document.getElementById("eventsContainer");
  const railDots = document.getElementById("railDots");
  const prevEventBtn = document.getElementById("prevEventBtn");
  const nextEventBtn = document.getElementById("nextEventBtn");
  const startJourneyBtn = document.getElementById("startJourneyBtn");
  const backToTopBtn = document.getElementById("backToTopBtn");

  // Drawer elements
  const chaptersDrawer = document.getElementById("chaptersDrawer");
  const openChaptersBtn = document.getElementById("openChaptersBtn");
  const closeChaptersBtn = document.getElementById("closeChaptersBtn");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerEventList = document.getElementById("drawerEventList");

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lbCloseBtn = document.getElementById("lbCloseBtn");
  const lbPrevBtn = document.getElementById("lbPrevBtn");
  const lbNextBtn = document.getElementById("lbNextBtn");
  const lbStage = document.getElementById("lbStage");
  const lbTrack = document.getElementById("lbTrack");
  const lbImage = document.getElementById("lbImage");
  const lbSpinner = document.getElementById("lbSpinner");
  const lbEventName = document.getElementById("lbEventName");
  const lbCounter = document.getElementById("lbCounter");
  const lbCaption = document.getElementById("lbCaption");
  const lbByline = document.getElementById("lbByline");
  const lbDownloadBtn = document.getElementById("lbDownloadBtn");
  const lbFilmstrip = document.getElementById("lbFilmstrip");

  let eventsData = [];
  let flatPhotos = [];
  let activeSectionIdx = -1;
  let lbFlatIndex = 0;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // -------------------- Data Load (Supabase -> Seed Fallback) --------------------
  async function loadGallery() {
    try {
      const sb = window.ShiankBackend ? window.ShiankBackend.getClient() : null;
      if (sb) {
        const { data: evRows, error: evErr } = await sb
          .from("events")
          .select("*")
          .eq("is_visible", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true });

        if (!evErr && Array.isArray(evRows) && evRows.length > 0) {
          const { data: phRows, error: phErr } = await sb
            .from("photos")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });

          const photosByEvent = new Map();
          if (!phErr && Array.isArray(phRows)) {
            phRows.forEach((p) => {
              if (!photosByEvent.has(p.event_id)) photosByEvent.set(p.event_id, []);
              photosByEvent.get(p.event_id).push(p);
            });
          }

          const seedBySlug = new Map(
            (window.SHIANK_SEED_EVENTS || []).map((s) => [s.slug, s.photos || []])
          );

          const totalLivePhotos = Array.isArray(phRows) ? phRows.length : 0;

          eventsData = evRows.map((ev) => {
            const livePhotos = photosByEvent.get(ev.id) || [];
            // If Supabase has zero photos anywhere yet, show the matching sample placeholder so the site still previews warmly
            const resolvedPhotos =
              livePhotos.length > 0
                ? livePhotos
                : totalLivePhotos === 0
                  ? seedBySlug.get(ev.slug) || []
                  : [];

            return {
              ...ev,
              photos: resolvedPhotos,
              photo_count: resolvedPhotos.length,
            };
          });

          finishRender();
          return;
        }
      }
    } catch (err) {
      console.warn("Falling back to local seed gallery:", err);
    }

    // Fallback: pre-seeded sample photos for local preview or before Supabase keys are added
    eventsData = (window.SHIANK_SEED_EVENTS || []).map((ev) => ({
      ...ev,
      photo_count: (ev.photos || []).length,
    }));
    finishRender();
  }

  function finishRender() {
    buildFlatPhotos();
    renderNavigation();
    renderEventSections();
    setupObservers();
  }

  function buildFlatPhotos() {
    flatPhotos = [];
    eventsData.forEach((ev, evIdx) => {
      (ev.photos || []).forEach((photo, pIdx) => {
        flatPhotos.push({
          ...photo,
          eventIndex: evIdx,
          photoIndexInEvent: pIdx,
          eventTotal: ev.photos.length,
          eventName: ev.name,
        });
      });
    });
  }

  function renderNavigation() {
    heroEventPills.innerHTML = "";
    drawerEventList.innerHTML = "";
    railDots.innerHTML = "";

    railDots.appendChild(createRailDot(-1, "Welcome"));

    eventsData.forEach((ev, idx) => {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "hero-pill";
      pill.textContent = ev.name;
      pill.addEventListener("click", () => scrollToEventIndex(idx));
      heroEventPills.appendChild(pill);

      const item = document.createElement("button");
      item.type = "button";
      item.className = "drawer-item";
      item.dataset.eventIndex = String(idx);
      item.innerHTML = `
        <div>
          <div class="drawer-item-title">${escapeHtml(ev.name)}</div>
          <div class="drawer-item-sub">${escapeHtml(ev.subtitle || "Wedding Celebration")}</div>
        </div>
        <span class="drawer-item-count">${ev.photo_count} ${ev.photo_count === 1 ? "photo" : "photos"}</span>
      `;
      item.addEventListener("click", () => {
        closeDrawer();
        scrollToEventIndex(idx);
      });
      drawerEventList.appendChild(item);

      railDots.appendChild(createRailDot(idx, ev.name));
    });
  }

  function createRailDot(idx, label) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "rail-dot" + (idx === -1 ? " active" : "");
    dot.dataset.eventIndex = String(idx);
    dot.setAttribute("aria-label", label);
    dot.innerHTML = `<span class="rail-dot-tooltip">${escapeHtml(label)}</span>`;
    dot.addEventListener("click", () => {
      if (idx === -1) scrollToElement(document.getElementById("hero"));
      else scrollToEventIndex(idx);
    });
    return dot;
  }

  function renderEventSections() {
    eventsContainer.innerHTML = "";

    eventsData.forEach((ev, idx) => {
      const section = document.createElement("section");
      section.className = "event-section event-snap-section";
      section.id = `event-${ev.slug}`;
      section.dataset.eventIndex = String(idx);

      const chapterText = ev.chapter_label || `Chapter ${idx + 1}`;
      const countText = `${ev.photo_count} ${ev.photo_count === 1 ? "Memory" : "Memories"}`;

      section.innerHTML = `
        <div class="event-header">
          <div>
            <div class="event-chapter-tag">
              <span>${escapeHtml(chapterText)}</span>
              ${ev.event_date ? `<span>&bull; ${escapeHtml(ev.event_date)}</span>` : ""}
            </div>
            <h2 class="event-title">${escapeHtml(ev.name)}</h2>
            ${ev.subtitle ? `<p class="event-subtitle">${escapeHtml(ev.subtitle)}</p>` : ""}
          </div>
          <div class="event-controls-wrap">
            <span class="event-photo-badge">${countText}</span>
            ${
              ev.photos.length > 0
                ? `<div class="strip-arrows">
                    <button type="button" class="strip-btn strip-prev" aria-label="Scroll photos left">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="strip-btn strip-next" aria-label="Scroll photos right">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                  </div>`
                : ""
            }
          </div>
        </div>
      `;

      if (ev.photos.length > 0) {
        const stripOuter = document.createElement("div");
        stripOuter.className = "photo-strip-outer";

        const strip = document.createElement("div");
        strip.className = "photo-strip";

        ev.photos.forEach((photo) => {
          const flatIdx = flatPhotos.findIndex((p) => p.id === photo.id);
          const card = document.createElement("article");
          card.className = "photo-card";
          card.setAttribute("tabindex", "0");
          card.setAttribute("role", "button");
          card.setAttribute("aria-label", `View ${photo.caption || ev.name} full size`);

          card.innerHTML = `
            <div class="photo-frame">
              <img src="${photo.thumb_url}" alt="${escapeHtml(photo.caption || ev.name)}" loading="lazy" />
            </div>
            <div class="photo-card-meta">
              <span class="photo-card-caption">${escapeHtml(photo.caption || ev.name)}</span>
              <span class="photo-card-zoom">View &rarr;</span>
            </div>
          `;

          card.addEventListener("click", () => {
            if (strip.dataset.justDragged === "1") return;
            openLightbox(flatIdx >= 0 ? flatIdx : 0);
          });
          card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openLightbox(flatIdx >= 0 ? flatIdx : 0);
            }
          });

          strip.appendChild(card);
        });

        enableHorizontalDrag(strip);

        const prevBtn = section.querySelector(".strip-prev");
        const nextBtn = section.querySelector(".strip-next");
        if (prevBtn && nextBtn) {
          const stepPx = () => Math.max(320, strip.clientWidth * 0.65);
          prevBtn.addEventListener("click", () => {
            strip.scrollBy({ left: -stepPx(), behavior: "smooth" });
          });
          nextBtn.addEventListener("click", () => {
            strip.scrollBy({ left: stepPx(), behavior: "smooth" });
          });
        }

        stripOuter.appendChild(strip);
        section.appendChild(stripOuter);
      } else {
        const empty = document.createElement("div");
        empty.className = "empty-event-card";
        empty.innerHTML = `
          <h3>Moments Being Curated</h3>
          <p>Photos from <strong>${escapeHtml(ev.name)}</strong> will appear here as soon as Shikha, Ankit, or family upload them.</p>
        `;
        section.appendChild(empty);
      }

      const nextTrigger = document.createElement("button");
      nextTrigger.type = "button";
      nextTrigger.className = "event-scroll-next";
      if (idx < eventsData.length - 1) {
        const nextName = eventsData[idx + 1].name;
        nextTrigger.innerHTML = `Next Event: ${escapeHtml(nextName)} &darr;`;
        nextTrigger.addEventListener("click", () => scrollToEventIndex(idx + 1));
      } else {
        nextTrigger.innerHTML = `Closing Blessings &darr;`;
        nextTrigger.addEventListener("click", () =>
          scrollToElement(document.getElementById("closingFooter"))
        );
      }
      section.appendChild(nextTrigger);

      eventsContainer.appendChild(section);
    });
  }

  function enableHorizontalDrag(strip) {
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let moved = false;

    strip.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDown = true;
      moved = false;
      startX = e.pageX;
      scrollStart = strip.scrollLeft;
      strip.classList.add("dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) moved = true;
      strip.scrollLeft = scrollStart - dx;
    });

    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      strip.classList.remove("dragging");
      if (moved) {
        strip.dataset.justDragged = "1";
        setTimeout(() => {
          strip.dataset.justDragged = "0";
        }, 60);
      }
    });
  }

  // -------------------- Vertical Scroll & Observers --------------------
  function setupObservers() {
    const sections = document.querySelectorAll(".event-snap-section");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            const idx = Number(entry.target.dataset.eventIndex);
            if (!Number.isNaN(idx)) {
              setActiveChapter(idx);
            }
          }
        });
      },
      {
        root: scrollContainer,
        threshold: 0.45,
      }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  function setActiveChapter(idx) {
    activeSectionIdx = idx;

    if (idx === -1) {
      headerEventLabel.textContent = "The Wedding Album";
    } else if (idx >= 0 && idx < eventsData.length) {
      headerEventLabel.textContent = eventsData[idx].name;
    } else {
      headerEventLabel.textContent = "With Love";
    }

    document.querySelectorAll(".rail-dot").forEach((dot) => {
      dot.classList.toggle("active", Number(dot.dataset.eventIndex) === idx);
    });

    document.querySelectorAll(".drawer-item").forEach((item) => {
      item.classList.toggle("active", Number(item.dataset.eventIndex) === idx);
    });
  }

  function scrollToElement(el) {
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToEventIndex(idx) {
    if (idx < 0) {
      scrollToElement(document.getElementById("hero"));
      return;
    }
    if (idx >= eventsData.length) {
      scrollToElement(document.getElementById("closingFooter"));
      return;
    }
    const target = document.getElementById(`event-${eventsData[idx].slug}`);
    scrollToElement(target);
  }

  scrollContainer.addEventListener("scroll", () => {
    siteHeader.classList.toggle("scrolled", scrollContainer.scrollTop > 40);
  });

  startJourneyBtn.addEventListener("click", () => {
    if (eventsData.length > 0) scrollToEventIndex(0);
  });

  backToTopBtn.addEventListener("click", () => {
    scrollToElement(document.getElementById("hero"));
  });

  prevEventBtn.addEventListener("click", () => {
    if (activeSectionIdx <= 0) scrollToEventIndex(-1);
    else if (activeSectionIdx > eventsData.length - 1) scrollToEventIndex(eventsData.length - 1);
    else scrollToEventIndex(activeSectionIdx - 1);
  });

  nextEventBtn.addEventListener("click", () => {
    if (activeSectionIdx < 0) scrollToEventIndex(0);
    else if (activeSectionIdx < eventsData.length - 1) scrollToEventIndex(activeSectionIdx + 1);
    else scrollToElement(document.getElementById("closingFooter"));
  });

  function openDrawer() {
    chaptersDrawer.classList.add("open");
    chaptersDrawer.setAttribute("aria-hidden", "false");
  }
  function closeDrawer() {
    chaptersDrawer.classList.remove("open");
    chaptersDrawer.setAttribute("aria-hidden", "true");
  }
  openChaptersBtn.addEventListener("click", openDrawer);
  closeChaptersBtn.addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);

  // -------------------- Full-Size Lightbox & Left/Right Swipe --------------------
  function openLightbox(flatIdx) {
    if (!flatPhotos.length) return;
    lbFlatIndex = Math.max(0, Math.min(flatIdx, flatPhotos.length - 1));
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    renderLightboxPhoto(0);
    renderFilmstrip();
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  function renderLightboxPhoto(animateDir = 0) {
    const item = flatPhotos[lbFlatIndex];
    if (!item) return;

    const fullSrc = item.original_url || item.web_url || item.thumb_url;
    const viewSrc = item.web_url || item.thumb_url;

    lbEventName.textContent = item.eventName;
    lbCounter.textContent = `${item.photoIndexInEvent + 1} / ${item.eventTotal}  (${lbFlatIndex + 1} of ${flatPhotos.length})`;
    lbCaption.textContent = item.caption || `${item.eventName} — Shikha & Ankit`;
    lbByline.textContent = item.uploaded_by ? `Shared by ${item.uploaded_by}` : "";
    lbDownloadBtn.href = fullSrc;

    lbSpinner.classList.add("active");
    lbTrack.style.transition = "none";
    lbTrack.style.transform = animateDir === 0 ? "translateX(0px)" : `translateX(${animateDir * 44}px)`;
    lbImage.style.opacity = "0.25";

    const loader = new Image();
    loader.onload = () => {
      lbImage.src = viewSrc;
      lbImage.alt = item.caption || item.eventName;
      lbSpinner.classList.remove("active");
      lbImage.style.opacity = "1";
      requestAnimationFrame(() => {
        lbTrack.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
        lbTrack.style.transform = "translateX(0px)";
      });
    };
    loader.onerror = () => {
      lbImage.src = item.thumb_url;
      lbSpinner.classList.remove("active");
      lbImage.style.opacity = "1";
      lbTrack.style.transform = "translateX(0px)";
    };
    loader.src = viewSrc;

    document.querySelectorAll(".lb-thumb").forEach((btn, idx) => {
      const isActive = idx === lbFlatIndex;
      btn.classList.toggle("active", isActive);
      if (isActive) btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
  }

  function renderFilmstrip() {
    lbFilmstrip.innerHTML = "";
    flatPhotos.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lb-thumb" + (idx === lbFlatIndex ? " active" : "");
      btn.title = `${p.eventName}${p.caption ? " — " + p.caption : ""}`;
      btn.innerHTML = `<img src="${p.thumb_url}" alt="" loading="lazy" />`;
      btn.addEventListener("click", () => {
        const dir = idx >= lbFlatIndex ? 1 : -1;
        lbFlatIndex = idx;
        renderLightboxPhoto(dir);
      });
      lbFilmstrip.appendChild(btn);
    });
  }

  function stepLightbox(delta) {
    if (!flatPhotos.length) return;
    lbFlatIndex = (lbFlatIndex + delta + flatPhotos.length) % flatPhotos.length;
    renderLightboxPhoto(delta);
  }

  lbCloseBtn.addEventListener("click", closeLightbox);
  lightboxBackdrop.addEventListener("click", closeLightbox);
  lbPrevBtn.addEventListener("click", () => stepLightbox(-1));
  lbNextBtn.addEventListener("click", () => stepLightbox(1));

  // Touch & Mouse Drag Left/Right Swipe
  let swipeActive = false;
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeDeltaX = 0;
  let swipeStartTime = 0;

  function onSwipeStart(clientX, clientY) {
    swipeActive = true;
    swipeStartX = clientX;
    swipeStartY = clientY;
    swipeDeltaX = 0;
    swipeStartTime = Date.now();
    lbTrack.style.transition = "none";
  }

  function onSwipeMove(clientX, clientY) {
    if (!swipeActive) return;
    const dx = clientX - swipeStartX;
    const dy = clientY - swipeStartY;
    if (Math.abs(dx) > Math.abs(dy) || Math.abs(dx) > 10) {
      swipeDeltaX = dx;
      lbTrack.style.transform = `translateX(${dx}px)`;
    }
  }

  function onSwipeEnd() {
    if (!swipeActive) return;
    swipeActive = false;
    const elapsed = Math.max(1, Date.now() - swipeStartTime);
    const velocity = Math.abs(swipeDeltaX) / elapsed;
    const threshold = 55;

    if (swipeDeltaX < -threshold || (swipeDeltaX < -22 && velocity > 0.45)) {
      stepLightbox(1);
    } else if (swipeDeltaX > threshold || (swipeDeltaX > 22 && velocity > 0.45)) {
      stepLightbox(-1);
    } else {
      lbTrack.style.transition = "transform 0.25s ease";
      lbTrack.style.transform = "translateX(0px)";
    }
    swipeDeltaX = 0;
  }

  lbStage.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      onSwipeStart(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  lbStage.addEventListener(
    "touchmove",
    (e) => {
      if (!swipeActive || e.touches.length !== 1) return;
      onSwipeMove(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  lbStage.addEventListener("touchend", onSwipeEnd);
  lbStage.addEventListener("touchcancel", onSwipeEnd);

  lbStage.addEventListener("mousedown", (e) => {
    if (e.target.closest("button, a")) return;
    onSwipeStart(e.clientX, e.clientY);
  });
  window.addEventListener("mousemove", (e) => {
    if (swipeActive) onSwipeMove(e.clientX, e.clientY);
  });
  window.addEventListener("mouseup", () => {
    if (swipeActive) onSwipeEnd();
  });

  window.addEventListener("keydown", (e) => {
    if (lightbox.classList.contains("open")) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepLightbox(-1);
      else if (e.key === "ArrowRight") stepLightbox(1);
      return;
    }
    if (chaptersDrawer.classList.contains("open") && e.key === "Escape") {
      closeDrawer();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      nextEventBtn.click();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      prevEventBtn.click();
    }
  });

  // Floating Golden Petals
  function initPetals() {
    const canvas = document.getElementById("petalsCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const petals = Array.from({ length: 18 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 2 + Math.random() * 3.5,
      vy: 0.25 + Math.random() * 0.45,
      vx: -0.25 + Math.random() * 0.5,
      alpha: 0.14 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function tick() {
      ctx.clearRect(0, 0, width, height);
      petals.forEach((p) => {
        p.y += p.vy;
        p.phase += 0.015;
        p.x += p.vx + Math.sin(p.phase) * 0.25;
        if (p.y > height + 10) {
          p.y = -10;
          p.x = Math.random() * width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase);
        ctx.fillStyle = `rgba(184, 135, 59, ${p.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  initPetals();
  loadGallery();
})();
