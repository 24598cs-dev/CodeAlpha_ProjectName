"use strict";

/* ---------- Data: edit this list to use your own photos ---------- */
// [picsum id, title, category, width, height]
const photos = [
  [1015, "River valley",      "Nature",       3, 2],
  [237,  "Black puppy",       "Animals",      4, 3],
  [1040, "Hillside castle",   "Architecture", 4, 3],
  [1080, "Strawberries",      "Food",         1, 1],
  [1018, "Mountain ridge",    "Nature",       3, 2],
  [1074, "Resting lioness",   "Animals",      4, 5],
  [1048, "Glass towers",      "Architecture", 4, 5],
  [429,  "Raspberries",       "Food",         3, 2],
  [1016, "Canyon walls",      "Nature",       4, 3],
  [1025, "Pug in a blanket",  "Animals",      3, 2],
  [1067, "City from above",   "Architecture", 3, 2],
  [425,  "Coffee beans",      "Food",         4, 3],
  [29,   "Summit view",       "Nature",       3, 2],
  [1084, "Walruses",          "Animals",      4, 3],
  [1031, "City architecture", "Architecture", 3, 2],
  [292,  "Fresh ingredients", "Food",         3, 2],
].map(([id, title, category, w, h]) => ({
  title,
  category,
  ratio: w / h,
  // To use local files, replace these with paths such as "images/river.jpg"
  small: `https://picsum.photos/id/${id}/${w * 200}/${h * 200}`,
  large: `https://picsum.photos/id/${id}/${w * 400}/${h * 400}`,
  thumb: `https://picsum.photos/id/${id}/144/104`,
}));

const effects = {
  Original: "none",
  "Black & white": "grayscale(1)",
  Sepia: "sepia(.8)",
  Vivid: "saturate(1.7) contrast(1.1)",
  Cool: "hue-rotate(15deg) saturate(.85) brightness(1.05)",
};

/* ---------- State and elements ---------- */
const state = { category: "All", query: "", visible: photos, index: 0 };
const $ = (id) => document.getElementById(id);

const gallery = $("gallery");
const lightbox = $("lightbox");
const lbImage = $("lbImage");

/* ---------- Helpers ---------- */
function createButton(className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.addEventListener("click", onClick);
  return button;
}

function setPressed(group, active) {
  [...group.children].forEach((b) => b.setAttribute("aria-pressed", b === active));
}

/* ---------- Gallery ---------- */
function renderGallery() {
  const query = state.query.trim().toLowerCase();

  state.visible = photos.filter((p) =>
    (state.category === "All" || p.category === state.category) &&
    `${p.title} ${p.category}`.toLowerCase().includes(query)
  );

  gallery.replaceChildren(...state.visible.map((photo, i) => {
    const li = document.createElement("li");
    li.className = "card";
    li.style.setProperty("--r", photo.ratio);
    li.style.animationDelay = `${i * 35}ms`;

    const button = createButton("", () => openLightbox(i));
    button.innerHTML = `
      <img src="${photo.small}" alt="${photo.title}" loading="lazy">
      <span class="caption">
        <strong>${photo.title}</strong>
        <span>${photo.category}</span>
      </span>`;

    li.append(button);
    return li;
  }));

  const count = state.visible.length;
  $("status").textContent = `Showing ${count} of ${photos.length} photos`;
  $("empty").hidden = count > 0;
}

function renderFilters() {
  const categories = ["All", ...new Set(photos.map((p) => p.category))];

  categories.forEach((name) => {
    const total = name === "All" ? photos.length : photos.filter((p) => p.category === name).length;
    const button = createButton("btn", () => {
      state.category = name;
      setPressed($("filters"), button);
      renderGallery();
    });
    button.innerHTML = `${name}<small>${total}</small>`;
    button.setAttribute("aria-pressed", name === state.category);
    $("filters").append(button);
  });
}

/* ---------- Lightbox ---------- */
function openLightbox(index) {
  $("thumbs").replaceChildren(...state.visible.map((photo, i) => {
    const button = createButton("", () => showPhoto(i));
    button.setAttribute("aria-label", photo.title);
    button.innerHTML = `<img src="${photo.thumb}" alt="">`;
    return button;
  }));

  const single = state.visible.length < 2;
  $("prev").hidden = single;
  $("next").hidden = single;

  applyEffect("Original");
  lightbox.showModal();          // native dialog keeps keyboard focus inside
  document.body.classList.add("locked");
  showPhoto(index);
}

function showPhoto(index) {
  const total = state.visible.length;
  state.index = (index + total) % total;   // wraps around at both ends
  const photo = state.visible[state.index];

  lbImage.classList.add("loading");
  lbImage.src = photo.large;
  lbImage.alt = photo.title;

  $("lbTitle").textContent = photo.title;
  $("lbCategory").textContent = photo.category;
  $("lbCount").textContent = `${state.index + 1} of ${total}`;

  [...$("thumbs").children].forEach((thumb, i) => {
    thumb.setAttribute("aria-current", i === state.index);
    if (i === state.index) thumb.scrollIntoView({ block: "nearest", inline: "center" });
  });

  // Preload neighbours so next/previous feels instant
  [1, -1].forEach((step) => {
    new Image().src = state.visible[(state.index + step + total) % total].large;
  });
}

function applyEffect(name) {
  lbImage.style.filter = effects[name];
  const active = [...$("effects").children].find((b) => b.textContent === name);
  setPressed($("effects"), active);
}

Object.keys(effects).forEach((name) => {
  const button = createButton("btn", () => applyEffect(name));
  button.textContent = name;
  $("effects").append(button);
});

/* ---------- Events ---------- */
lbImage.addEventListener("load", () => lbImage.classList.remove("loading"));
lbImage.addEventListener("error", () => {
  lbImage.classList.remove("loading");
  $("lbCategory").textContent = "This photo could not load. Check your connection.";
});

$("prev").addEventListener("click", () => showPhoto(state.index - 1));
$("next").addEventListener("click", () => showPhoto(state.index + 1));
$("close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("close", () => document.body.classList.remove("locked"));

// Click on the empty area around the photo to close
$("stage").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) lightbox.close();
});

// Arrow keys (Escape is handled by <dialog> itself)
lightbox.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showPhoto(state.index - 1);
  if (e.key === "ArrowRight") showPhoto(state.index + 1);
});

// Swipe on touch screens
let startX = null;
$("stage").addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
$("stage").addEventListener("touchend", (e) => {
  if (startX === null) return;
  const distance = e.changedTouches[0].clientX - startX;
  if (Math.abs(distance) > 50) showPhoto(state.index + (distance < 0 ? 1 : -1));
  startX = null;
});

$("search").addEventListener("input", (e) => {
  state.query = e.target.value;
  renderGallery();
});

$("reset").addEventListener("click", () => {
  state.category = "All";
  state.query = "";
  $("search").value = "";
  setPressed($("filters"), $("filters").firstElementChild);
  renderGallery();
});

/* ---------- Start ---------- */
renderFilters();
renderGallery();
