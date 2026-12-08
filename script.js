"use strict";

const songInput = document.querySelector("#song-input");
const song = document.querySelector("#birthday-song");
const musicButton = document.querySelector("#music-button");
const musicLabel = document.querySelector("#music-label");
const musicStatus = document.querySelector("#music-status");
const removeSongButton = document.querySelector("#remove-song-button");
const songDatabaseName = "parth-birthday-site";
const songStoreName = "media";
const songRecordKey = "birthday-song";
const sharedSongUrl = "assets/birthday-song.mp3";
let activeSongUrl = "";

function openSongDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("Persistent storage is unavailable in this browser."));
      return;
    }

    const request = window.indexedDB.open(songDatabaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(songStoreName);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open song storage."));
    request.onblocked = () => reject(new Error("Song storage is blocked by another browser tab."));
  });
}

function runSongTransaction(mode, operation) {
  return openSongDatabase().then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction(songStoreName, mode);
    const request = operation(transaction.objectStore(songStoreName));
    let result;

    request.onsuccess = () => {
      result = request.result;
    };
    transaction.oncomplete = () => {
      database.close();
      resolve(result);
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error("Could not update song storage."));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("Song storage was interrupted."));
    };
  }));
}

function setSong(blob, fileName) {
  if (activeSongUrl) URL.revokeObjectURL(activeSongUrl);
  activeSongUrl = URL.createObjectURL(blob);
  song.src = activeSongUrl;
  musicLabel.textContent = "Play our song";
  musicButton.setAttribute("aria-label", `Play ${fileName}`);
  removeSongButton.hidden = false;
}

document.querySelector("#music-button").addEventListener("click", () => {
  if (!song.src) {
    songInput.click();
    return;
  }

  if (song.paused) {
    song.play().catch(() => {
      musicStatus.textContent = "The selected song could not be played. Try choosing another audio file.";
    });
  } else {
    song.pause();
  }
});

songInput.addEventListener("change", async () => {
  const file = songInput.files[0];
  if (!file) return;

  setSong(file, file.name);
  musicStatus.textContent = "Saving your song in this browser...";
  try {
    await runSongTransaction("readwrite", (store) => store.put({ blob: file, name: file.name }, songRecordKey));
    musicStatus.textContent = "Song saved. It will stay here until you remove it.";
  } catch (error) {
    musicStatus.textContent = `Could not save the song permanently: ${error.message}`;
  }
});

song.addEventListener("play", () => {
  musicButton.classList.add("is-playing");
  musicLabel.textContent = "Pause our song";
  musicButton.setAttribute("aria-label", "Pause the birthday song");
  musicStatus.textContent = "The birthday song is playing.";
});

song.addEventListener("pause", () => {
  musicButton.classList.remove("is-playing");
  musicLabel.textContent = song.src ? "Play our song" : "Add our song";
  musicButton.setAttribute("aria-label", song.src ? "Play the birthday song" : "Choose a song");
});

removeSongButton.addEventListener("click", async () => {
  musicStatus.textContent = "Removing the saved song...";
  try {
    await runSongTransaction("readwrite", (store) => store.delete(songRecordKey));
    song.pause();
    song.src = sharedSongUrl;
    song.load();
    if (activeSongUrl) URL.revokeObjectURL(activeSongUrl);
    activeSongUrl = "";
    removeSongButton.hidden = true;
    musicLabel.textContent = "Play our song";
    musicButton.setAttribute("aria-label", "Play the birthday song");
    musicStatus.textContent = "Your saved song was removed. Our shared birthday song is ready.";
  } catch (error) {
    musicStatus.textContent = `Could not remove the saved song: ${error.message}`;
  }
});

async function restoreSavedSong() {
  try {
    const savedSong = await runSongTransaction("readonly", (store) => store.get(songRecordKey));
    if (!savedSong) {
      musicStatus.textContent = "Our shared birthday song is ready. Press play to listen.";
      return;
    }
    if (!(savedSong.blob instanceof Blob) || typeof savedSong.name !== "string") {
      throw new Error("The saved song data is invalid.");
    }

    setSong(savedSong.blob, savedSong.name);
    musicStatus.textContent = "Your saved song is ready. It will stay until you remove it.";
  } catch (error) {
    musicStatus.textContent = `Could not restore the saved song: ${error.message}`;
  }
}

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const progressFill = document.querySelector("#scroll-progress-fill");
function updateScrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressFill.style.width = `${progress}%`;
}
window.addEventListener("scroll", updateScrollProgress, { passive: true });
updateScrollProgress();
restoreSavedSong();

const floatingHearts = document.querySelector(".floating-hearts");
for (let index = 0; index < 12; index += 1) {
  const heart = document.createElement("span");
  heart.className = "floating-heart";
  heart.textContent = index % 2 ? "♡" : "✦";
  heart.style.left = `${8 + Math.random() * 84}%`;
  heart.style.setProperty("--duration", `${12 + Math.random() * 13}s`);
  heart.style.setProperty("--delay", `${Math.random() * 12}s`);
  heart.style.fontSize = `${12 + Math.random() * 12}px`;
  floatingHearts.append(heart);
}
