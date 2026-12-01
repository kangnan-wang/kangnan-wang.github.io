(() => {
  const menu = document.querySelector(".menu-button");
  const nav = document.querySelector("#main-nav");
  const mobile = window.matchMedia("(max-width: 899px)");
  const links = [...nav.querySelectorAll("a")];

  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  }

  function syncMenu() {
    menu.hidden = !mobile.matches;
    setMenu(false);
  }

  syncMenu();
  document.documentElement.classList.add("menu-ready");
  mobile.addEventListener("change", syncMenu);
  menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") === "false"));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".masthead")) setMenu(false);
  });

  const targets = links.map(link => document.getElementById(link.hash.slice(1)));
  let requested = targets.find(section => "#" + section.id === location.hash);
  function currentLink() {
    const top = document.querySelector(".masthead").getBoundingClientRect().bottom + 40;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let active = targets[0];
    for (const section of targets) {
      if (section.getBoundingClientRect().top <= top) active = section;
    }
    if (atEnd) active = targets[targets.length - 1];
    if (requested) {
      const rect = requested.getBoundingClientRect();
      if (rect.bottom > top && rect.top < window.innerHeight && (atEnd || Math.abs(rect.top - top) < 100)) active = requested;
    }
    for (const link of links) {
      if (link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  let pending = false;
  function updateOnFrame() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      currentLink();
      pending = false;
    });
  }
  for (const link of links) {
    link.addEventListener("click", () => {
      requested = document.getElementById(link.hash.slice(1));
      if (mobile.matches) {
        setMenu(false);
        requested.setAttribute("tabindex", "-1");
        requested.focus({preventScroll: true});
      }
      updateOnFrame();
    });
  }
  function followScroll() {
    requested = null;
    updateOnFrame();
  }
  window.addEventListener("wheel", followScroll, {passive:true});
  window.addEventListener("touchmove", followScroll, {passive:true});
  document.addEventListener("keydown", event => {
    if (["ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(event.key)) followScroll();
  });
  window.addEventListener("hashchange", () => {
    requested = targets.find(section => "#" + section.id === location.hash);
    updateOnFrame();
  });
  window.addEventListener("scroll", updateOnFrame, {passive: true});
  window.addEventListener("resize", updateOnFrame);
  window.addEventListener("load", updateOnFrame);
  updateOnFrame();

})();

(() => {
  const viewer = document.querySelector("#news-viewer");
  if (!viewer || typeof viewer.showModal !== "function") return;

  const title = viewer.querySelector("h3");
  const stage = viewer.querySelector(".news-viewer-stage");
  const note = viewer.querySelector("#news-viewer-description");
  const zoom = viewer.querySelector(".news-zoom");
  const close = viewer.querySelector(".news-close");
  let opener;

  function setZoom(enlarged) {
    viewer.classList.toggle("is-zoomed", enlarged);
    zoom.setAttribute("aria-pressed", String(enlarged));
    zoom.textContent = enlarged ? "Fit to screen" : "Zoom in";
    stage.scrollTo(0, 0);
  }

  for (const link of document.querySelectorAll("#news [data-news-media]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.setAttribute("aria-controls", viewer.id);
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const isVideo = link.dataset.newsMedia === "video";
      const preview = link.querySelector("img");
      const media = document.createElement(isVideo ? "video" : "img");
      title.textContent = link.closest(".news-entry").querySelector("h3").textContent;
      note.textContent = link.dataset.description || "";
      note.hidden = !note.textContent;
      if (note.textContent) media.setAttribute("aria-describedby", note.id);
      zoom.hidden = isVideo;
      setZoom(false);

      if (isVideo) {
        media.controls = true;
        media.playsInline = true;
        media.preload = "none";
        media.poster = preview.currentSrc || preview.src;
        media.setAttribute("aria-labelledby", title.id);
      } else {
        media.alt = preview.alt;
      }
      media.src = link.href;
      stage.replaceChildren(media);
      viewer.showModal();
      if (isVideo) {
        // The labelled play link is the user's playback request. Native controls also work if it is declined.
        media.play().catch(() => {});
      }
    });
  }

  zoom.addEventListener("click", () => setZoom(!viewer.classList.contains("is-zoomed")));
  close.addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
  viewer.addEventListener("close", () => {
    if (viewer.open) return;
    const video = stage.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    stage.replaceChildren();
    opener?.focus({preventScroll: true});
  });
})();
