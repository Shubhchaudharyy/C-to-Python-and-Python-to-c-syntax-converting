/** API base when UI is served from Live Server / file:// (optional backend on port 3000). */
const API_URLS = ["http://localhost:3000", "http://127.0.0.1:3000"];

const EXAMPLES = {
  "python-to-c": `x = input()

if x > 5:
    print(x)
else:
    print(0)`,

  "c-to-python": `int x;
scanf("%d", &x);
if (x > 5) {
    printf("%s\\n", x);
} else {
    printf("%s\\n", 0);
}`,
};

let direction = "python-to-c";
let apiBase = null;

const sourceEl = document.getElementById("source-code");
const outputEl = document.getElementById("output-code");
const inputLabel = document.getElementById("input-label");
const outputLabel = document.getElementById("output-label");
const convertBtn = document.getElementById("convert-btn");
const clearBtn = document.getElementById("clear-btn");
const copyBtn = document.getElementById("copy-btn");
const loadExampleBtn = document.getElementById("load-example");
const serverStatus = document.getElementById("server-status");
const toast = document.getElementById("toast");
const dirButtons = document.querySelectorAll(".dir-btn");

function updateLabels() {
  if (direction === "python-to-c") {
    inputLabel.textContent = "Python source";
    outputLabel.textContent = "C output";
    sourceEl.placeholder = "Paste Python code here...";
  } else {
    inputLabel.textContent = "C source";
    outputLabel.textContent = "Python output";
    sourceEl.placeholder = "Paste C code here...";
  }
}

function showToast(message, type = "success") {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.className = "toast hidden";
  }, 2800);
}

function isServedByAppServer() {
  return (
    (location.protocol === "http:" || location.protocol === "https:") &&
    location.port === "3000"
  );
}

function getApiBase() {
  if (isServedByAppServer()) return "";
  return apiBase;
}

async function parseJsonResponse(res) {
  const text = await res.text();
  if (!text.trim()) {
    throw new Error("Server returned an empty response. Is the backend running?");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Server returned invalid JSON. Use start.bat or python backend/server.py");
  }
}

async function discoverApi() {
  if (isServedByAppServer()) {
    apiBase = "";
    return true;
  }

  for (const base of API_URLS) {
    try {
      const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(1500) });
      if (res.ok) {
        apiBase = base;
        return true;
      }
    } catch {
      /* try next */
    }
  }
  apiBase = null;
  return false;
}

async function checkHealth() {
  const hasBrowserConverter = typeof CodeConverter !== "undefined";

  if (!hasBrowserConverter) {
    serverStatus.textContent = "Error: converter.js failed to load";
    serverStatus.className = "status offline";
    return;
  }

  const hasApi = await discoverApi();

  if (hasApi && apiBase) {
    serverStatus.textContent = `Ready · browser converter + API at ${apiBase}`;
    serverStatus.className = "status online";
  } else if (isServedByAppServer()) {
    serverStatus.textContent = "Ready · served with backend on port 3000";
    serverStatus.className = "status online";
  } else {
    serverStatus.textContent =
      "Ready · converts in your browser (Live Server / static file OK)";
    serverStatus.className = "status online";
  }
}

function convertLocally(code) {
  if (typeof CodeConverter === "undefined") {
    throw new Error("Converter module not loaded. Refresh the page.");
  }
  return CodeConverter.convert(direction, code);
}

async function convertViaApi(code) {
  const base = getApiBase();
  const res = await fetch(`${base}/api/convert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ direction, code }),
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) {
    throw new Error(data.error || "Conversion failed");
  }
  return data.converted;
}

async function convert() {
  const code = sourceEl.value.trim();
  if (!code) {
    showToast("Please enter some code to convert", "error");
    return;
  }

  convertBtn.disabled = true;
  convertBtn.classList.add("loading");

  try {
    let converted;

    if (isServedByAppServer() || apiBase) {
      try {
        converted = await convertViaApi(code);
      } catch {
        converted = convertLocally(code);
      }
    } else {
      converted = convertLocally(code);
    }

    outputEl.value = converted;
    copyBtn.disabled = false;
    showToast("Conversion complete", "success");
  } catch (err) {
    showToast(err.message || "Conversion failed", "error");
    outputEl.value = "";
    copyBtn.disabled = true;
  } finally {
    convertBtn.disabled = false;
    convertBtn.classList.remove("loading");
  }
}

dirButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    direction = btn.dataset.direction;
    dirButtons.forEach((b) => b.classList.toggle("active", b === btn));
    updateLabels();
    outputEl.value = "";
    copyBtn.disabled = true;
  });
});

convertBtn.addEventListener("click", convert);

clearBtn.addEventListener("click", () => {
  sourceEl.value = "";
  outputEl.value = "";
  copyBtn.disabled = true;
  sourceEl.focus();
});

loadExampleBtn.addEventListener("click", () => {
  sourceEl.value = EXAMPLES[direction];
  sourceEl.focus();
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(outputEl.value);
    showToast("Copied to clipboard", "success");
  } catch {
    showToast("Copy failed — select text manually", "error");
  }
});

sourceEl.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    convert();
  }
});

updateLabels();
checkHealth();
