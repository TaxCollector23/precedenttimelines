const form = document.querySelector("#timelineForm");
const topicInput = document.querySelector("#topic");
const maxEventsInput = document.querySelector("#maxEvents");
const submitButton = document.querySelector("#submitButton");
const statusBox = document.querySelector("#status");
const empty = document.querySelector("#empty");
const results = document.querySelector("#results");
const resultTopic = document.querySelector("#resultTopic");
const resultMeta = document.querySelector("#resultMeta");
const timelineEl = document.querySelector("#timeline");
const sourcesEl = document.querySelector("#sources");
const jsonOutput = document.querySelector("#jsonOutput");
const eventCount = document.querySelector("#eventCount");
const sourceCount = document.querySelector("#sourceCount");
const copyJson = document.querySelector("#copyJson");
const downloadJson = document.querySelector("#downloadJson");

let currentTimeline = null;

function setStatus(message, error = false) {
  if (!message) {
    statusBox.classList.add("hidden");
    statusBox.classList.remove("error");
    statusBox.textContent = "";
    return;
  }

  statusBox.textContent = message;
  statusBox.classList.toggle("error", error);
  statusBox.classList.remove("hidden");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function confidenceLabel(confidence) {
  if (confidence >= 0.8) return "high confidence";
  if (confidence >= 0.6) return "medium confidence";
  return "low confidence";
}

function renderTimeline(timeline) {
  currentTimeline = timeline;
  empty.classList.add("hidden");
  results.classList.remove("hidden");

  resultTopic.textContent = timeline.topic;
  const mode = timeline.offlineFallback ? "offline fallback" : "live web research";
  resultMeta.textContent = `${timeline.eventCount} events · ${timeline.sourcePages.length} source pages · ${mode} · generated ${new Date(timeline.generatedAt).toLocaleString()}`;
  eventCount.textContent = `${timeline.eventCount} events`;
  sourceCount.textContent = `${timeline.sourcePages.length} sources`;

  timelineEl.innerHTML = timeline.events.map((event) => `
    <article class="event">
      <div class="date">${escapeHtml(event.date)}</div>
      <div class="eventBody">
        <h4>${escapeHtml(event.title)}</h4>
        <p>${escapeHtml(event.description)}</p>
        <div class="eventMeta">
          <span>${escapeHtml(event.precision)}</span>
          <span>${confidenceLabel(event.confidence)}</span>
          <a href="${escapeHtml(event.source.url)}" target="_blank" rel="noreferrer">${escapeHtml(event.source.title)}</a>
        </div>
      </div>
    </article>
  `).join("");

  sourcesEl.innerHTML = timeline.sourcePages.map((source) => `
    <a class="source" href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">
      ${escapeHtml(source.title)}
      <span>${escapeHtml(source.url)}</span>
    </a>
  `).join("");

  jsonOutput.textContent = JSON.stringify(timeline, null, 2);
}

async function buildTimeline(event) {
  event.preventDefault();

  const topic = topicInput.value.trim();
  const maxEvents = Number(maxEventsInput.value || 18);

  if (!topic) {
    setStatus("Enter a topic first.", true);
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Researching…";
  setStatus("Researching source pages and extracting dated events...");
  results.classList.add("hidden");

  try {
    const res = await fetch("/api/timeline", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ topic, maxEvents })
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Timeline generation failed.");
    }

    renderTimeline(data.timeline);
    setStatus("");
  } catch (error) {
    empty.classList.remove("hidden");
    setStatus(error.message || "Could not build timeline.", true);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Build timeline";
  }
}

form.addEventListener("submit", buildTimeline);

document.querySelectorAll("[data-topic]").forEach((button) => {
  button.addEventListener("click", () => {
    topicInput.value = button.dataset.topic;
    topicInput.focus();
  });
});

copyJson.addEventListener("click", async () => {
  if (!currentTimeline) return;

  await navigator.clipboard.writeText(JSON.stringify(currentTimeline, null, 2));
  copyJson.textContent = "Copied";
  setTimeout(() => {
    copyJson.textContent = "Copy JSON";
  }, 900);
});

downloadJson.addEventListener("click", () => {
  if (!currentTimeline) return;

  const safeTopic = currentTimeline.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "timeline";
  const blob = new Blob([JSON.stringify(currentTimeline, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${safeTopic}-timeline.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
});
