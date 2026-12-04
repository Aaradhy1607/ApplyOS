const statusPill = document.getElementById("status-pill");
const profileSummary = document.getElementById("profile-summary");
const autofillResult = document.getElementById("autofill-result");
const saveJobResult = document.getElementById("save-job-result");
const apiUrlInput = document.getElementById("api-url-input");
const questionInput = document.getElementById("question-input");
const answerOutput = document.getElementById("answer-output");
const insertBtn = document.getElementById("insert-btn");

let cachedPayload = null;

function getApiUrl() {
  return (apiUrlInput.value || "http://localhost:8000").replace(/\/$/, "");
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendTabMessage(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
    return chrome.tabs.sendMessage(tabId, message);
  }
}

async function syncProfile() {
  statusPill.textContent = "Syncing...";
  statusPill.className = "pill pill-muted";
  try {
    const res = await fetch(`${getApiUrl()}/api/extension/autofill-payload`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    cachedPayload = data;
    await chrome.storage.local.set({ cachedPayload: data });
    const f = data.fields || {};
    profileSummary.textContent = `${f.full_name || "Profile"} (${f.email || "synced"})`;
    statusPill.textContent = "Connected";
    statusPill.className = "pill pill-ok";
  } catch {
    statusPill.textContent = "Offline";
    statusPill.className = "pill pill-err";
    profileSummary.textContent = "Start FastAPI backend on :8000";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get(["apiUrl", "cachedPayload"], (res) => {
    if (res.apiUrl) apiUrlInput.value = res.apiUrl;
    if (res.cachedPayload) {
      cachedPayload = res.cachedPayload;
      const f = cachedPayload.fields || {};
      profileSummary.textContent = `${f.full_name || "Cached Profile"} (${f.email || ""})`;
    }
    syncProfile();
  });
});

document.getElementById("save-url-btn").addEventListener("click", () => {
  chrome.storage.local.set({ apiUrl: getApiUrl() }, () => {
    syncProfile();
  });
});

document.getElementById("sync-btn").addEventListener("click", syncProfile);

document.getElementById("autofill-btn").addEventListener("click", async () => {
  autofillResult.textContent = "Scanning form fields...";
  if (!cachedPayload) await syncProfile();
  if (!cachedPayload) {
    autofillResult.textContent = "Unable to sync Profile Vault.";
    return;
  }

  const tab = await getActiveTab();
  if (!tab?.id) return;

  try {
    const res = await sendTabMessage(tab.id, {
      type: "APPLYOS_AUTOFILL",
      payload: cachedPayload,
    });
    autofillResult.textContent = `Filled ${res?.filledCount || 0} form field(s).`;
  } catch (err) {
    autofillResult.textContent = `Cannot access this page: ${err.message}`;
  }
});

document.getElementById("answer-btn").addEventListener("click", async () => {
  const question = questionInput.value.trim();
  if (!question) return;
  answerOutput.value = "Generating answer...";
  insertBtn.disabled = true;

  try {
    const res = await fetch(`${getApiUrl()}/api/ai/answer-question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    answerOutput.value = data.answer || "";
    insertBtn.disabled = !answerOutput.value;
  } catch {
    answerOutput.value = "Failed to generate answer. Check backend connection.";
  }
});

insertBtn.addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (!tab?.id || !answerOutput.value) return;
  const res = await sendTabMessage(tab.id, {
    type: "APPLYOS_FILL_FOCUSED",
    value: answerOutput.value,
  });
  if (!res?.ok) {
    autofillResult.textContent = "Click inside a target form field first, then insert.";
  }
});

document.getElementById("save-job-btn").addEventListener("click", async () => {
  saveJobResult.textContent = "Saving current page...";
  const tab = await getActiveTab();
  if (!tab?.id) return;

  try {
    const info = await sendTabMessage(tab.id, { type: "APPLYOS_GET_PAGE_INFO" });
    const parsedRes = await fetch(`${getApiUrl()}/api/ai/parse-job`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        raw_text: info.snippet || info.title || "Open Role",
        job_url: info.url || "",
      }),
    });
    const parsed = parsedRes.ok ? await parsedRes.json() : {};

    const createRes = await fetch(`${getApiUrl()}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: parsed.company || "Saved Company",
        role_title: info.h1 || parsed.role_title || info.title || "Open Position",
        job_url: info.url || "",
        location: parsed.location || "",
        work_mode: parsed.work_mode || "Hybrid",
        salary_range: parsed.salary_range || "",
        status: "saved",
        job_description: info.snippet || "",
      }),
    });
    if (!createRes.ok) throw new Error(`HTTP ${createRes.status}`);
    saveJobResult.textContent = "Saved to ApplyOS Job Tracker!";
  } catch (err) {
    saveJobResult.textContent = `Could not save job: ${err.message}`;
  }
});
