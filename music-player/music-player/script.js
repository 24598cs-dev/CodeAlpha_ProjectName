"use strict";

/* ---------- Playlist data: add your own songs here ---------- */
const songs = [
  { title: "Morning Drive",  artist: "Demo Track", src: "songs/morning-drive.mp3",  color: "#ff6b57" },
  { title: "Paper Lanterns", artist: "Demo Track", src: "songs/paper-lanterns.mp3", color: "#e0559b" },
  { title: "Neon Monsoon",   artist: "Demo Track", src: "songs/neon-monsoon.mp3",   color: "#12a89d" },
  { title: "Quiet Harbour",  artist: "Demo Track", src: "songs/quiet-harbour.mp3",  color: "#4a7dff" },
];

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const progress = $("progress");

let index = 0;
let shuffle = false;
let repeat = false;
let seeking = false;

/* ---------- Helpers ---------- */
function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* ---------- Playlist ---------- */
function addToPlaylist(song, i) {
  const li = document.createElement("li");
  li.innerHTML = `
    <button type="button" class="track">
      <span class="swatch"></span>
      <span><strong></strong><small></small></span>
      <time>--:--</time>
    </button>`;
  // textContent keeps file names from being read as HTML
  li.querySelector("strong").textContent = song.title;
  li.querySelector("small").textContent = song.artist;
  li.querySelector(".swatch").style.setProperty("--c", song.color);
  li.querySelector("button").addEventListener("click", () => {
    loadSong(i);
    play();
  });
  $("playlist").append(li);

  // Read each song's length without playing it
  const probe = new Audio();
  probe.preload = "metadata";
  probe.addEventListener("loadedmetadata", () => {
    li.querySelector("time").textContent = formatTime(probe.duration);
  });
  probe.src = song.src;
}

/* ---------- Player ---------- */
function loadSong(i) {
  index = (i + songs.length) % songs.length;   // wraps at both ends
  const song = songs[index];

  audio.src = song.src;
  $("title").textContent = song.title;
  $("artist").textContent = song.artist;
  $("duration").textContent = "0:00";
  $("current").textContent = "0:00";
  $("message").textContent = "";
  progress.value = 0;
  document.documentElement.style.setProperty("--song", song.color);

  document.querySelectorAll(".track").forEach((track, n) => {
    track.setAttribute("aria-current", n === index);
  });
}

function play() {
  audio.play().catch((error) => {
    // AbortError just means another song was chosen before this one started
    if (error.name !== "AbortError") {
      $("message").textContent = "This song could not play. Check that the file exists.";
    }
  });
}

function togglePlay() {
  audio.paused ? play() : audio.pause();
}

function randomIndex() {
  if (songs.length < 2) return index;
  let n;
  do { n = Math.floor(Math.random() * songs.length); } while (n === index);
  return n;
}

function changeSong(step) {
  const wasPlaying = !audio.paused;
  loadSong(shuffle ? randomIndex() : index + step);
  if (wasPlaying) play();
}

function updatePlayState() {
  const playing = !audio.paused;
  $("play").classList.toggle("playing", playing);
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play");
  $("record").classList.toggle("spinning", playing);
}

function updateVolume() {
  $("level").textContent = audio.muted ? "0%" : `${Math.round(audio.volume * 100)}%`;
  $("mute").setAttribute("aria-pressed", audio.muted);
}

/* ---------- Events ---------- */
$("play").addEventListener("click", togglePlay);
$("next").addEventListener("click", () => changeSong(1));
// Like most players: restart the song first, then go back
$("prev").addEventListener("click", () => {
  if (audio.currentTime > 3) audio.currentTime = 0;
  else changeSong(-1);
});

["shuffle", "repeat"].forEach((id) => {
  $(id).addEventListener("click", () => {
    const on = $(id).getAttribute("aria-pressed") !== "true";
    $(id).setAttribute("aria-pressed", on);
    if (id === "shuffle") shuffle = on;
    else repeat = on;
  });
});

audio.addEventListener("play", updatePlayState);
audio.addEventListener("pause", updatePlayState);
audio.addEventListener("loadedmetadata", () => {
  $("duration").textContent = formatTime(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  if (seeking || !audio.duration) return;
  progress.value = (audio.currentTime / audio.duration) * 100;
  $("current").textContent = formatTime(audio.currentTime);
});

// Autoplay: what happens when a song finishes
audio.addEventListener("ended", () => {
  if (repeat) return play();
  if ($("autoplay").checked) {
    loadSong(shuffle ? randomIndex() : index + 1);
    play();
  } else {
    updatePlayState();
  }
});

// Seeking: preview the time while dragging, jump on release
progress.addEventListener("input", () => {
  seeking = true;
  $("current").textContent = formatTime((progress.value / 100) * audio.duration);
});
progress.addEventListener("change", () => {
  if (audio.duration) audio.currentTime = (progress.value / 100) * audio.duration;
  seeking = false;
});

$("volume").addEventListener("input", (e) => {
  audio.volume = Number(e.target.value);
  audio.muted = false;
});
$("mute").addEventListener("click", () => { audio.muted = !audio.muted; });
audio.addEventListener("volumechange", updateVolume);

$("files").addEventListener("change", (e) => {
  [...e.target.files].forEach((file) => {
    const song = {
      title: file.name.replace(/\.[^.]+$/, ""),
      artist: "From your device",
      src: URL.createObjectURL(file),
      color: "#8b5cf6",
    };
    songs.push(song);
    addToPlaylist(song, songs.length - 1);
  });
  e.target.value = "";
});

// Keyboard shortcuts (ignored while a control is focused)
document.addEventListener("keydown", (e) => {
  if (e.target.closest("button, input")) return;
  if (e.code === "Space") { e.preventDefault(); togglePlay(); }
  if (e.code === "ArrowRight") audio.currentTime += 5;
  if (e.code === "ArrowLeft") audio.currentTime -= 5;
});

/* ---------- Start ---------- */
songs.forEach(addToPlaylist);
audio.volume = Number($("volume").value);
loadSong(0);
