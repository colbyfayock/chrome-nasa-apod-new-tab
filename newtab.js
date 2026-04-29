const API_BASE = "https://api.nasa.gov/planetary/apod?api_key=";
const DEFAULT_KEY = "DEMO_KEY";

function getApiKey() {
  return localStorage.getItem("apod-api-key") || DEFAULT_KEY;
}

function showApiKeyPrompt() {
  const prompt = document.getElementById("api-key-prompt");
  prompt.hidden = false;

  document.getElementById("api-key-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const key = document.getElementById("api-key-input").value.trim();
    if (key) {
      localStorage.setItem("apod-api-key", key);
      prompt.hidden = true;
    }
  });

}

async function getAPODData() {
  const today = new Date().toISOString().split("T")[0];
  const cached = localStorage.getItem("apod-cache");

  if (cached) {
    const parsed = JSON.parse(cached);
    if (parsed.date === today) return { data: parsed, fromCache: true };
  }

  try {
    const response = await fetch(API_BASE + getApiKey());
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const data = await response.json();
    localStorage.setItem("apod-cache", JSON.stringify(data));
    return { data, fromCache: false };
  } catch (err) {
    if (cached) return { data: JSON.parse(cached), fromCache: true };
    throw err;
  }
}

async function loadAPOD() {
  const loading = document.getElementById("loading");
  const error = document.getElementById("error");
  const content = document.getElementById("content");

  // Show API key prompt if using demo key and not dismissed
  if (getApiKey() === DEFAULT_KEY) {
    showApiKeyPrompt();
  }

  try {
    const { data, fromCache } = await getAPODData();

    document.getElementById("title").textContent = data.title;
    document.getElementById("date").textContent = data.date;
    const img = document.getElementById("apod-image");

    loading.hidden = true;
    content.hidden = false;

    if (data.media_type === "video") {
      let mediaEl;
      if (data.url.match(/\.(mp4|webm|ogg)(\?|$)/i)) {
        mediaEl = document.createElement("video");
        mediaEl.id = "apod-video";
        mediaEl.src = data.url;
        mediaEl.autoplay = true;
        mediaEl.loop = true;
        mediaEl.muted = true;
        mediaEl.playsInline = true;
      } else {
        mediaEl = document.createElement("iframe");
        mediaEl.id = "apod-video";
        mediaEl.src = data.url;
        mediaEl.allow = "autoplay; encrypted-media";
        mediaEl.allowFullscreen = true;
      }
      img.replaceWith(mediaEl);
      requestAnimationFrame(() => content.classList.add("visible"));
    } else {
      img.src = data.url;
      img.alt = data.title;
      if (fromCache) {
        content.style.transition = "none";
        content.querySelector("#info").style.transition = "none";
        content.classList.add("visible");
      } else {
        img.onload = () => {
          content.classList.add("visible");
        };
      }

      content.addEventListener("click", () => {
        const isZoomed = content.classList.toggle("zoomed-out");
        document.body.style.background = isZoomed ? "#111" : "#000";
      });
    }
  } catch (err) {
    loading.hidden = true;
    error.hidden = false;
    error.textContent = `Failed to load: ${err.message}`;
  }
}

loadAPOD();
