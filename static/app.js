const state = { files: [], selectedFile: null, model: null, busy: false, lastAnswer: "" };
const $ = (selector) => document.querySelector(selector);

async function getJson(url, options) {
  const response = await fetch(url, options);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function renderFiles() {
  const list = $("#file-list");
  list.replaceChildren();
  $("#file-count").textContent = String(state.files.length);
  $("#all-count").textContent = String(state.files.length);
  $("#empty-library").hidden = state.files.length > 0;
  for (const file of state.files) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `file-row${state.selectedFile === file.name ? " selected" : ""}`;
    button.setAttribute("aria-pressed", String(state.selectedFile === file.name));
    const icon = document.createElement("span");
    icon.className = "file-icon";
    icon.textContent = file.name.toLowerCase().endsWith(".pdf") ? "▧" : "▤";
    const label = document.createElement("span");
    label.className = "file-name";
    label.textContent = file.name;
    label.title = file.name;
    const size = document.createElement("span");
    size.className = "file-count";
    size.textContent = formatBytes(file.bytes);
    button.append(icon, label, size);
    button.addEventListener("click", () => selectFile(file.name));
    list.append(button);
  }
  const allButton = $("#all-files-button");
  allButton.classList.toggle("selected", state.selectedFile === null);
  allButton.setAttribute("aria-pressed", String(state.selectedFile === null));
  updateScope();
}

function selectFile(name) {
  state.selectedFile = name;
  renderFiles();
}

function updateScope() {
  $("#scope-label").textContent = state.selectedFile ? `Searching ${state.selectedFile}` : "Searching all documents";
}

function renderStatus(status) {
  state.files = status.files || [];
  $("#folder-name").textContent = `Folder: ${status.folder}`;
  renderFiles();
  const dot = $("#connection-dot");
  const label = $("#connection-label");
  const setup = $("#setup-banner");
  const select = $("#model-select");
  select.replaceChildren();
  if (status.ollama?.available && status.ollama.models.length) {
    dot.classList.add("connected");
    label.textContent = `${status.ollama.models.length} local model${status.ollama.models.length === 1 ? "" : "s"} ready`;
    setup.hidden = true;
    for (const model of status.ollama.models) {
      const option = document.createElement("option");
      option.value = model;
      option.textContent = model;
      select.append(option);
    }
    state.model = select.value;
    select.disabled = false;
    $("#ask-button").disabled = !state.files.length;
  } else {
    dot.classList.remove("connected");
    label.textContent = status.ollama?.available ? "No local models found" : "Ollama not connected";
    setup.hidden = false;
    const option = document.createElement("option");
    option.textContent = status.ollama?.available ? "Install a local model" : "Start Ollama first";
    select.append(option);
    select.disabled = true;
    $("#ask-button").disabled = true;
  }
  $("#ask-button").disabled = $("#ask-button").disabled || !state.files.length;
}

async function refresh() {
  const button = $("#refresh-button");
  button.classList.add("spinning");
  try {
    renderStatus(await getJson("/api/status"));
  } catch (error) {
    $("#connection-label").textContent = error.message;
  } finally {
    button.classList.remove("spinning");
  }
}

function showAnswer(data) {
  $("#welcome-panel").hidden = true;
  $("#answer-panel").hidden = false;
  $("#answer-text").textContent = data.answer;
  state.lastAnswer = data.answer;
  const sources = $("#sources-panel");
  sources.replaceChildren();
  $("#source-count").textContent = `${data.sources.length} source${data.sources.length === 1 ? "" : "s"}`;
  if (data.sources.length) {
    const heading = document.createElement("h3");
    heading.textContent = "Source excerpts";
    sources.append(heading);
    data.sources.forEach((source, index) => {
      const details = document.createElement("details");
      details.className = "source-card";
      const summary = document.createElement("summary");
      summary.textContent = `[S${index + 1}] ${source.file} · excerpt ${source.chunk}`;
      const excerpt = document.createElement("p");
      excerpt.textContent = source.text;
      details.append(summary, excerpt);
      sources.append(details);
    });
  }
}

async function submitQuestion(question) {
  if (!question.trim() || state.busy || !state.model) return;
  state.busy = true;
  $("#ask-button").disabled = true;
  $("#loading-panel").hidden = false;
  $("#answer-panel").hidden = true;
  $("#welcome-panel").hidden = true;
  try {
    const data = await getJson("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, file: state.selectedFile, model: state.model }),
    });
    showAnswer(data);
  } catch (error) {
    showAnswer({ answer: error.message, sources: [] });
  } finally {
    state.busy = false;
    $("#loading-panel").hidden = true;
    $("#ask-button").disabled = !state.model || !state.files.length;
  }
}

$("#all-files-button").addEventListener("click", () => selectFile(null));
$("#refresh-button").addEventListener("click", refresh);
$("#model-select").addEventListener("change", (event) => { state.model = event.target.value; });
$("#question-input").addEventListener("input", (event) => {
  $("#character-count").textContent = `${event.target.value.length.toLocaleString()} / 4,000`;
});
$("#question-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submitQuestion($("#question-input").value);
});
$("#copy-button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(state.lastAnswer);
    $("#copy-button").textContent = "Copied";
    window.setTimeout(() => { $("#copy-button").textContent = "Copy answer"; }, 1500);
  } catch {
    $("#copy-button").textContent = "Copy unavailable";
  }
});
document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    const question = button.dataset.question;
    $("#question-input").value = question;
    $("#character-count").textContent = `${question.length} / 4,000`;
    submitQuestion(question);
  });
});

refresh();
