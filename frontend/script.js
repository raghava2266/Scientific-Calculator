/* =========================================
   MULTI-MODE SCIENTIFIC CALCULATOR
   ========================================= */

const container = document.getElementById("modeContainer");

let currentMode = "standard";
let currentExpression = "";
let lastAnswer = 0;
let memory = 0;
let angle = localStorage.getItem("calculatorAngle") || "DEG";
let secondMode = false;

function readStoredArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    localStorage.removeItem(key);
    return [];
  }
}

let history = readStoredArray("calculatorHistory");
let archivedCalculations = readStoredArray("calculatorArchive");
let currentHistoryView = "history";
const API_BASE = "https://scientific-calculator-backend-wg2e.onrender.com/api";
let backendAvailable = false;

const standardKeys = [
  ["C", "CE", "backspace", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "−"],
  ["1", "2", "3", "+"],
  ["±", "0", ".", "="]
];

const scientificKeys = [
  ["2nd", "mr", "m+", "mc", "pi", "e", "Ans", "C"],
  ["sin(", "cos(", "tan(", "asin(", "acos(", "atan(", "sqrt(", "cbrt("],
  ["sinh(", "cosh(", "tanh(", "cot(", "sec(", "csc(", "(", ")"],
  ["^2", "^3", "^", "exp(", "log(", "ln(", "%", "÷"],
  ["10^", "2^", "abs(", "nPr(", "nCr(", "random()", "7", "8"],
  ["9", "4", "5", "6", "−", "1", "2", "3"],
  ["angle", "±", "0", ".", "!", "+", "=", "backspace"]
];

const secondKeys = {
  "sin(": "asin(",
  "cos(": "acos(",
  "tan(": "atan(",
  "sinh(": "asinh(",
  "cosh(": "acosh(",
  "tanh(": "atanh(",
  "sqrt(": "x^2",
  "cbrt(": "x^3",
  "log(": "10^",
  "ln(": "exp("
};

const labels = {
  "pi": "π",
  "sqrt(": "√",
  "cbrt(": "∛",
  "asin(": "sin⁻¹",
  "acos(": "cos⁻¹",
  "atan(": "tan⁻¹",
  "asinh(": "sinh⁻¹",
  "acosh(": "cosh⁻¹",
  "atanh(": "tanh⁻¹",
  "^2": "x²",
  "^3": "x³",
  "^": "xʸ",
  "exp(": "eˣ",
  "log(": "log",
  "ln(": "ln",
  "10^": "10ˣ",
  "2^": "2ˣ",
  "abs(": "|x|",
  "nPr(": "nPr",
  "nCr(": "nCr",
  "random()": "Rand",
  "angle": "Deg",
  "!": "x!",
  "Ans": "Ans",
  "mr": "mr",
  "m+": "m+",
  "mc": "mc",
  "2nd": "2nd",
  "backspace": "⌫",
  "÷": "÷",
  "×": "×",
  "−": "−",
  "+": "+",
  "=": "=",
  "±": "±",
  "C": "C",
  "CE": "CE"
};

function getKeyLabel(key) {
  return labels[key] || key;
}

function renderKeys(rows) {
  return rows.flat().map(originalKey => {
    let key = originalKey;

    if (secondMode && secondKeys[key]) {
      key = secondKeys[key];
    }

    const label = originalKey === "2nd" && secondMode
      ? "2nd ON"
      : getKeyLabel(key);

    let css = "key";

    if (/^[0-9.]$/.test(key)) css += " number";
    else if (["+", "−", "×", "÷"].includes(key)) css += " operator";
    else if (key === "=") css += " equals";
    else if (key === "C" || key === "CE") css += " blue";
    else if (key === "backspace") css += " danger";
    else css += " function";

    return `<button class="${css}" data-key="${key}" data-original="${originalKey}">${label}</button>`;
  }).join("");
}

/* =========================================
   DISPLAY AND CALCULATOR
   ========================================= */


function renderCalculator(mode) {
  const scientific = mode === "scientific";
  const keys = scientific ? scientificKeys : standardKeys;

  container.innerHTML = `
    <div class="display-area">
      <div class="display-tools">
        <span id="angleMode">${angle}</span>
        <span id="memoryIndicator">${memory !== 0 ? "M" : ""}</span>
      </div>

      <div class="expression" id="expression"></div>

      <div class="display" id="display">0</div>

      <div class="status" id="status">
        ${scientific ? "Scientific calculator" : "Standard calculator"}
      </div>
    </div>

    ${scientific ? `
      <div class="tool-row">
        <button class="tool-btn" data-tool="trigonometry">Trigonometry⌄</button>
        <button class="tool-btn" data-tool="probability">Probability⌄</button>
        <button class="tool-btn" data-tool="calculus">Calculus⌄</button>
        <button class="angle-toggle" id="angleBtn">${angle}</button>
      </div>

      <div id="scientificTools"></div>
    ` : ""}

    <div class="keypad ${scientific ? "scientific-grid" : "standard-grid"}" id="keypad">
      ${renderKeys(keys)}
    </div>

    <div class="bottom-info">
      <span>${scientific ? "Scientific Calculator" : "Standard Calculator"}</span>
      <span>Keyboard supported</span>
    </div>
  `;

  updateDisplay();
  attachCalculatorEvents();
}


/* =========================================
   SCIENTIFIC FUNCTIONS

    ========================================= */


function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Enter an integer from 0 to 170");
  }

  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function permutation(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) ||
      n < 0 || r < 0 || r > n || n > 170) {
    throw new Error("Invalid nPr values");
  }

  return factorial(n) / factorial(n - r);
}

function combination(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) ||
      n < 0 || r < 0 || r > n || n > 170) {
    throw new Error("Invalid nCr values");
  }

  return factorial(n) / (factorial(r) * factorial(n - r));
}

function toRadians(x) {
  return angle === "DEG" ? x * Math.PI / 180 : x;
}

function fromRadians(x) {
  return angle === "DEG" ? x * 180 / Math.PI : x;
}

function getScope() {
  return {
    pi: Math.PI,
    e: Math.E,
    Ans: lastAnswer,

    sin: x => Math.sin(toRadians(x)),
    cos: x => Math.cos(toRadians(x)),
    tan: x => Math.tan(toRadians(x)),

    asin: x => fromRadians(Math.asin(x)),
    acos: x => fromRadians(Math.acos(x)),
    atan: x => fromRadians(Math.atan(x)),

    sinh: x => Math.sinh(x),
    cosh: x => Math.cosh(x),
    tanh: x => Math.tanh(x),

    asinh: x => Math.asinh(x),
    acosh: x => Math.acosh(x),
    atanh: x => Math.atanh(x),

    cot: x => 1 / Math.tan(toRadians(x)),
    sec: x => 1 / Math.cos(toRadians(x)),
    csc: x => 1 / Math.sin(toRadians(x)),

    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    exp: Math.exp,
    log: Math.log10,
    ln: Math.log,

    factorial,
    nPr: permutation,
    nCr: combination,
    random: Math.random
  };
  
}
function updateAngleMode() {
  const angleMode = document.getElementById("angleMode");
  const angleBtn = document.getElementById("angleBtn");
  const settingsAngle = document.getElementById("settingsAngle");

  if (angleMode) angleMode.textContent = angle;
  if (angleBtn) angleBtn.textContent = angle;
  if (settingsAngle) settingsAngle.value = angle;

  localStorage.setItem("calculatorAngle", angle);
}


function calculate() {
  if (!currentExpression.trim()) return;

  try {
    const original = currentExpression;
    const normalized = normalizeExpression(original);

    const result = math.evaluate(normalized, getScope());

    if (typeof result !== "number" || !Number.isFinite(result)) {
      throw new Error("Invalid calculation");
    }

    const answer = Number(result.toPrecision(12));

    const expression = document.getElementById("expression");
    if (expression) expression.textContent = original + " =";

    currentExpression = String(answer);
    lastAnswer = answer;

    updateDisplay();
    setStatus("Calculation complete");
    addHistory(original, String(answer));

  } catch (error) {
    currentExpression = "";

    const display = document.getElementById("display");
    if (display) display.textContent = "Error";

    setStatus(error.message || "Invalid expression");
  }
}

/* =========================================
   BUTTON ACTIONS
   ========================================= */

function normalizeExpression(expression) {
  return expression
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-");
}
/* =========================================
   DISPLAY AND INPUT FUNCTIONS
   ========================================= */

function updateDisplay() {
  const display = document.getElementById("display");
  const memoryIndicator = document.getElementById("memoryIndicator");
  const angleMode = document.getElementById("angleMode");

  if (display) {
    display.textContent = currentExpression || "0";
  }

  if (memoryIndicator) {
    memoryIndicator.textContent = memory !== 0 ? "M" : "";
  }

  if (angleMode) {
    angleMode.textContent = angle;
  }
}

function setStatus(message) {
  const status = document.getElementById("status");

  if (status) {
    status.textContent = message;
  }
}

function insert(value) {
  currentExpression += String(value);
  updateDisplay();
  setStatus("Ready");
}

function backspace() {
  currentExpression = currentExpression.slice(0, -1);
  updateDisplay();
  setStatus("Ready");
}

function clearAll() {
  currentExpression = "";

  const expression = document.getElementById("expression");

  if (expression) {
    expression.textContent = "";
  }

  updateDisplay();
  setStatus("Cleared");
}

function handleKey(key) {
  switch (key) {
    case "=":
      calculate();
      break;

    case "C":
      clearAll();
      break;

    case "CE":
      currentExpression = "";
      updateDisplay();
      setStatus("Entry cleared");
      break;

    case "backspace":
      backspace();
      break;

    case "angle":
      angle = angle === "DEG" ? "RAD" : "DEG";
      updateAngleMode();
      setStatus("Angle mode: " + angle);
      break;

    case "2nd":
      secondMode = !secondMode;
      renderCalculator("scientific");
      setStatus(secondMode ? "Second functions enabled" : "Normal functions enabled");
      break;

    case "mr":
      insert(String(memory));
      break;

    case "m+":
      try {
        const value = currentExpression
          ? math.evaluate(normalizeExpression(currentExpression), getScope())
          : Number(document.getElementById("display").textContent);

        if (typeof value !== "number" || !Number.isFinite(value)) {
          throw new Error();
        }

        memory += value;
        document.getElementById("memoryIndicator").textContent = "M";
        setStatus("Added to memory");
      } catch {
        setStatus("Invalid memory value");
      }
      break;

    case "mc":
      memory = 0;
      document.getElementById("memoryIndicator").textContent = "";
      setStatus("Memory cleared");
      break;

    case "±":
      if (currentExpression) {
        currentExpression = currentExpression.startsWith("-(")
          ? currentExpression.slice(2, -1)
          : `-(${currentExpression})`;

        updateDisplay();
      }
      break;

    case "pi":
      insert("pi");
      break;

    case "Ans":
      insert("Ans");
      break;

    case "random()":
      insert("random()");
      break;

    default:
      insert(key);
  }
}
function attachCalculatorEvents() {
  document.getElementById("keypad").addEventListener("click", event => {
    const button = event.target.closest("[data-key]");
    if (!button) return;
    handleKey(button.dataset.key);
  });

  const angleBtn = document.getElementById("angleBtn");

  if (angleBtn) {
    angleBtn.addEventListener("click", () => handleKey("angle"));
  }

  document.querySelectorAll("[data-tool]").forEach(button => {
    button.addEventListener("click", () => {
      showScientificTools(button.dataset.tool);
    });
  });
}

/* =========================================
   SCIENTIFIC TOOL MENUS
   ========================================= */

function showScientificTools(type) {
  const panel = document.getElementById("scientificTools");

  if (type === "trigonometry") {
    panel.innerHTML = `
      <div class="result-box">
        <h3>TRIGONOMETRY FUNCTIONS</h3>
        <div class="mode-controls">
          ${["sin(", "cos(", "tan(", "asin(", "acos(", "atan(", "sinh(", "cosh(", "tanh("]
            .map(value => `<button class="primary-btn" data-insert="${value}">${value}</button>`).join("")}
        </div>
      </div>
    `;
  }

  if (type === "probability") {
    panel.innerHTML = `
      <div class="result-box">
        <h3>PROBABILITY FUNCTIONS</h3>
        <div class="mode-controls">
          <button class="primary-btn" data-insert="nPr(">nPr</button>
          <button class="primary-btn" data-insert="nCr(">nCr</button>
          <button class="primary-btn" data-insert="random()">Random</button>
          <button class="primary-btn" data-insert="!">Factorial !</button>
        </div>
        <p class="status">Example: nPr(5,2) or nCr(5,2)</p>
      </div>
    `;
  }

  if (type === "calculus") {
    panel.innerHTML = `
      <div class="result-box">
        <h3>CALCULUS TOOLS</h3>
        <div class="field">
          <label>Enter function using x</label>
          <input id="calculusFunction" class="mode-input" value="x^2">
        </div>
        <div class="mode-controls">
          <div class="field">
            <label>Value of x</label>
            <input id="calculusX" class="mode-input" type="number" value="2">
          </div>
          <button class="primary-btn" id="differentiateBtn">Differentiate</button>
        </div>
        <div class="mode-controls">
          <div class="field">
            <label>Lower limit</label>
            <input id="integralLower" class="mode-input" type="number" value="0">
          </div>
          <div class="field">
            <label>Upper limit</label>
            <input id="integralUpper" class="mode-input" type="number" value="2">
          </div>
          <button class="primary-btn" id="integrateBtn">Integrate</button>
        </div>
        <div id="calculusResult" class="converter-result">Result will appear here</div>
      </div>
    `;

    document.getElementById("differentiateBtn").addEventListener("click", differentiate);
    document.getElementById("integrateBtn").addEventListener("click", integrate);
  }

  panel.querySelectorAll("[data-insert]").forEach(button => {
    button.addEventListener("click", () => {
      insert(button.dataset.insert);
    });
  });
}

/* =========================================
   DIFFERENTIATION
   ========================================= */

function differentiate() {
  const fn = document.getElementById("calculusFunction").value.trim();
  const x = Number(document.getElementById("calculusX").value);
  const output = document.getElementById("calculusResult");

  try {
    const derivative = math.derivative(fn, "x");
    const result = derivative.evaluate({ x });

    output.textContent =
      `Derivative: ${derivative.toString()} | At x = ${x}: ${Number(result.toPrecision(10))}`;

  } catch (error) {
    output.textContent = "Invalid function. Example: x^2 or sin(x)";
  }
}

/* =========================================
   NUMERICAL INTEGRATION - SIMPSON RULE
   ========================================= */

function integrate() {
  const fn = document.getElementById("calculusFunction").value.trim();
  const a = Number(document.getElementById("integralLower").value);
  const b = Number(document.getElementById("integralUpper").value);
  const output = document.getElementById("calculusResult");

  if (!fn || !Number.isFinite(a) || !Number.isFinite(b)) {
    output.textContent = "Enter a valid function and limits.";
    return;
  }

  try {
    const compiled = math.compile(fn);
    const n = 1000;
    const h = (b - a) / n;

    let sum = compiled.evaluate({ x: a }) +
              compiled.evaluate({ x: b });

    for (let i = 1; i < n; i++) {
      const x = a + i * h;
      const y = compiled.evaluate({ x });

      if (typeof y !== "number" || !Number.isFinite(y)) {
        throw new Error();
      }

      sum += (i % 2 === 0 ? 2 : 4) * y;
    }

    const result = sum * h / 3;

    output.textContent =
      `Approximate definite integral = ${Number(result.toPrecision(10))}`;

  } catch {
    output.textContent = "Unable to integrate this function over the selected limits.";
  }
}

/* =========================================
   HISTORY AND ARCHIVE - FLASK + SQLITE
   ========================================= */

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error(data.message || `Backend request failed (${response.status})`);
  return data;
}

function saveLocalHistoryBackup() {
  localStorage.setItem("calculatorHistory", JSON.stringify(history));
  localStorage.setItem("calculatorArchive", JSON.stringify(archivedCalculations));
}

function normalizeRecord(item) {
  return {
    id: item.id ?? item.record_id ?? null,
    input: String(item.input ?? ""),
    result: String(item.result ?? ""),
    time: item.time || item.created_at || new Date().toLocaleString()
  };
}

async function refreshBackendData() {
  try {
    const [historyData, archiveData] = await Promise.all([
      apiRequest("/history"), apiRequest("/archive")
    ]);
    const serverHistory = Array.isArray(historyData) ? historyData : (historyData.history || historyData.records || []);
    const serverArchive = Array.isArray(archiveData) ? archiveData : (archiveData.archive || archiveData.records || []);
    history = serverHistory.map(normalizeRecord);
    archivedCalculations = serverArchive.map(normalizeRecord);
    backendAvailable = true;
        saveLocalHistoryBackup();
    renderHistory();
    return true;
  } catch (error) {
    backendAvailable = false;
    console.warn("Calculator backend unavailable. Using local history.", error);
    return false;
  }
}

async function initializeHistoryFromBackend() {
  const oldHistory = JSON.parse(localStorage.getItem("calculatorHistory") || "[]");
  const loaded = await refreshBackendData();
  if (!loaded) { renderHistory(); return; }

  if (history.length === 0 && oldHistory.length > 0) {
    try {
      for (const item of oldHistory) {
        await apiRequest("/history", {
          method: "POST",
          body: JSON.stringify({ input: item.input, result: item.result, time: item.time })
        });
      }
      await refreshBackendData();
    } catch (error) {
      console.warn("Could not migrate previous browser history:", error);
    }
  }
}

async function addHistory(input, result) {
  const item = {
    input,
    result,
    time: new Date().toLocaleString()
  };

  history.unshift(item);
  history = history.slice(0, 100);

  saveLocalHistoryBackup();
  renderHistory();

  try {
    await apiRequest("/history", {
      method: "POST",
      body: JSON.stringify(item)
    });

    backendAvailable = true;

  } catch (error) {
    backendAvailable = false;
    console.warn(
      "Calculation saved locally; backend save failed:",
      error
    );
  }
}

function createHistoryAction(label, action, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `history-action-btn ${extraClass}`.trim();
  button.textContent = label;
  button.addEventListener("click", event => { event.stopPropagation(); action(); });
  return button;
}


function renderHistory() {
  const list = document.getElementById("historyList");
  const count = document.getElementById("historyCount");
  const searchInput = document.getElementById("historySearch");

  if (!list || !count) return;

  const records = currentHistoryView === "archive"
    ? archivedCalculations
    : history;

  const searchText = searchInput
    ? searchInput.value.trim().toLowerCase()
    : "";

  const filteredRecords = records.filter(item =>
    String(item.input).toLowerCase().includes(searchText) ||
    String(item.result).toLowerCase().includes(searchText)
  );

  list.innerHTML = "";

  if (!filteredRecords.length) {
    const empty = document.createElement("p");
    empty.className = "empty-history";

    empty.textContent = searchText
      ? "No matching calculations found."
      : currentHistoryView === "archive"
        ? "Your archived calculations will appear here."
        : "Your calculations will appear here.";

    list.appendChild(empty);
  } else {
    filteredRecords.forEach(item => {
      const entry = document.createElement("div");
      entry.className = "history-item";

      const details = document.createElement("div");
      details.className = "history-entry-details";

      const expression = document.createElement("div");
      expression.className = "history-expression";
      expression.textContent = `${item.input} =`;

      const result = document.createElement("div");
      result.className = "history-result";
      result.textContent = item.result;

      const time = document.createElement("div");
      time.className = "history-time";
      time.textContent = item.time || "";

      details.append(expression, result, time);

      const actions = document.createElement("div");
      actions.className = "history-entry-actions";

      if (currentHistoryView === "archive") {
        actions.appendChild(
          createHistoryAction("Restore", () => restoreArchiveItem(item))
        );

        actions.appendChild(
          createHistoryAction("Delete", () => deleteArchiveItem(item), "delete")
        );
      } else {
        actions.appendChild(
          createHistoryAction("Reuse", () => {
            if (currentMode !== "standard" && currentMode !== "scientific") {
              switchMode("standard");
            }

            currentExpression = String(item.result);
            updateDisplay();
            setStatus("Previous result loaded");
          })
        );

        actions.appendChild(
          createHistoryAction("Archive", () => archiveHistoryItem(item))
        );

        actions.appendChild(
          createHistoryAction(
            "Delete",
            () => deleteHistoryItem(item),
            "delete"
          )
        );
      }

      entry.addEventListener("click", () => {
        if (currentMode !== "standard" && currentMode !== "scientific") {
          switchMode("standard");
        }

        currentExpression = String(item.result);
        updateDisplay();
      });

      entry.append(details, actions);
      list.appendChild(entry);
    });
  }

  count.textContent =
    `${filteredRecords.length} of ${records.length} ${
      currentHistoryView === "archive" ? "archived" : "calculations"
    }`;
}

async function archiveHistoryItem(item) {
  if (backendAvailable && item.id != null) {
    try {
      await apiRequest(`/history/${item.id}/archive`, { method: "POST" });
      await refreshBackendData();
      return;
    } catch (error) { console.warn("Archive request failed:", error); }
  }
  history = history.filter(record => record !== item);
  archivedCalculations.unshift({ ...item, id: item.id || Date.now() });
  saveLocalHistoryBackup();
  renderHistory();
}

async function restoreArchiveItem(item) {
  if (backendAvailable && item.id != null) {
    try {
      await apiRequest(`/archive/${item.id}/restore`, { method: "POST" });
      await refreshBackendData();
      return;
    } catch (error) { console.warn("Restore request failed:", error); }
  }
  archivedCalculations = archivedCalculations.filter(record => record !== item);
  history.unshift({ ...item, id: null });
  saveLocalHistoryBackup();
  renderHistory();
}

async function deleteHistoryItem(item) {
  if (!confirm("Delete this calculation from history?")) return;
  if (backendAvailable && item.id != null) {
    try {
      await apiRequest(`/history/${item.id}`, { method: "DELETE" });
      await refreshBackendData();
      return;
    } catch (error) { console.warn("Delete request failed:", error); }
  }
  history = history.filter(record => record !== item);
  saveLocalHistoryBackup();
  renderHistory();
}

async function deleteArchiveItem(item) {
  if (!confirm("Permanently delete this archived calculation?")) return;
  if (backendAvailable && item.id != null) {
    try {
      await apiRequest(`/archive/${item.id}`, { method: "DELETE" });
      await refreshBackendData();
      return;
    } catch (error) { console.warn("Archive delete failed:", error); }
  }
  archivedCalculations = archivedCalculations.filter(record => record !== item);
  saveLocalHistoryBackup();
  renderHistory();
}

async function clearHistory() {
  const isArchive = currentHistoryView === "archive";
  if (!confirm(isArchive ? "Permanently clear all archived calculations?" : "Clear all history?")) return;
  if (backendAvailable) {
    try {
      await apiRequest(isArchive ? "/archive" : "/history", { method: "DELETE" });
      await refreshBackendData();
      return;
    } catch (error) { console.warn("Could not clear backend records:", error); }
  }
  if (isArchive) archivedCalculations = [];
  else history = [];
  saveLocalHistoryBackup();
  renderHistory();
}

function getVisibleHistoryText() {
  const records = currentHistoryView === "archive" ? archivedCalculations : history;
  return records.map(item => `${item.input} = ${item.result}`).join("\n");
}

/* =========================================
   GRAPH MODE
   ========================================= */

function renderGraph() {
  container.innerHTML = `
    <h2 class="mode-heading">Function Graph Plotter</h2>

    <div class="mode-controls">
      <div class="field">
        <label>Function f(x)</label>
        <input id="graphFunction" value="sin(x)">
      </div>
      <div class="field">
        <label>X minimum</label>
        <input id="xMin" type="number" value="-10">
      </div>
      <div class="field">
        <label>X maximum</label>
        <input id="xMax" type="number" value="10">
      </div>
      <button class="primary-btn" id="plotBtn">Plot Graph</button>
    </div>

    <div class="graph-area">
      <canvas id="graphCanvas"></canvas>
    </div>

    <p class="status" id="graphMessage">Enter a function and plot the graph.</p>
  `;

  document.getElementById("plotBtn").addEventListener("click", plotGraph);
  plotGraph();
}

function plotGraph() {
  const canvas = document.getElementById("graphCanvas");
  const ctx = canvas.getContext("2d");
  const area = canvas.parentElement;

  canvas.width = Math.max(300, area.clientWidth * devicePixelRatio);
  canvas.height = Math.max(200, area.clientHeight * devicePixelRatio);

  const width = canvas.width;
  const height = canvas.height;

  const minX = Number(document.getElementById("xMin").value);
  const maxX = Number(document.getElementById("xMax").value);
  const fn = document.getElementById("graphFunction").value.trim();
  const message = document.getElementById("graphMessage");

  if (!fn || !Number.isFinite(minX) || !Number.isFinite(maxX) || minX >= maxX) {
    message.textContent = "Enter a valid function and X range.";
    return;
  }

  try {
    const compiled = math.compile(fn);
    const samples = [];
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i <= 600; i++) {
      const x = minX + (maxX - minX) * i / 600;
      const y = compiled.evaluate({ x });

      if (typeof y === "number" && Number.isFinite(y) && Math.abs(y) < 1e8) {
        samples.push({ x, y });
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      } else {
        samples.push(null);
      }
    }

    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
      throw new Error();
    }

    if (minY === maxY) {
      minY -= 1;
      maxY += 1;
    }

    const padding = 35;
    const rangeY = maxY - minY;
    minY -= rangeY * 0.1;
    maxY += rangeY * 0.1;

    const px = x => padding + (x - minX) / (maxX - minX) * (width - 2 * padding);
    const py = y => height - padding - (y - minY) / (maxY - minY) * (height - 2 * padding);

    const isLightTheme = document.body.classList.contains("light-theme");

ctx.fillStyle = isLightTheme ? "#ffffff" : "#080808";
ctx.fillRect(0, 0, width, height);

ctx.strokeStyle = isLightTheme ? "#dddddd" : "#292929";
ctx.lineWidth = 1;

    for (let i = 0; i <= 10; i++) {
      const x = padding + i * (width - 2 * padding) / 10;
      const y = padding + i * (height - 2 * padding) / 10;

      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, height - padding);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    ctx.strokeStyle = isLightTheme ? "#888888" : "#777";
    ctx.lineWidth = 2;

    if (minX <= 0 && maxX >= 0) {
      ctx.beginPath();
      ctx.moveTo(px(0), padding);
      ctx.lineTo(px(0), height - padding);
      ctx.stroke();
    }

    // Draw horizontal axis
    if (minY <= 0 && maxY >= 0) {
      ctx.beginPath();
      ctx.moveTo(padding, py(0));
      ctx.lineTo(width - padding, py(0));
      ctx.stroke();
    }

    // Draw graph
    ctx.strokeStyle = "#aa3bff";
    ctx.lineWidth = 3;
    ctx.beginPath();

    let drawing = false;
    let previousY = null;

    samples.forEach(point => {
      if (!point) {
        drawing = false;
        previousY = null;
        return;
      }

      const x = px(point.x);
      const y = py(point.y);

      if (previousY !== null && Math.abs(y - previousY) > height * 0.5) {
        drawing = false;
      }

      if (!drawing) {
        ctx.moveTo(x, y);
        drawing = true;
      } else {
        ctx.lineTo(x, y);
      }

      previousY = y;
    });

    ctx.stroke();

    message.textContent = `Graph plotted successfully: f(x) = ${fn}`;

  } catch (error) {
    message.textContent = "Unable to plot this function.";
  }
}

/* =========================================
   PROGRAMMER CALCULATOR
   ========================================= */

function renderProgrammer() {
  container.innerHTML = `
    <h2 class="mode-heading">Programmer Calculator</h2>

    <div class="result-box">
      <div class="field">
        <label>Enter decimal number</label>
        <input type="number" id="programmerInput" class="mode-input" value="25">
      </div>

      <div class="mode-controls">
        <button class="primary-btn" id="convertProgrammer">Convert</button>
      </div>

      <div class="converter-grid">
        <div class="converter-result">
          <strong>Binary</strong>
          <p id="binaryResult">11001</p>
        </div>
        <div class="converter-result">
          <strong>Octal</strong>
          <p id="octalResult">31</p>
        </div>
        <div class="converter-result">
          <strong>Hexadecimal</strong>
          <p id="hexResult">19</p>
        </div>
        <div class="converter-result">
          <strong>Decimal</strong>
          <p id="decimalResult">25</p>
        </div>
      </div>

      <h3>Bitwise Operations</h3>
      <div class="field">
        <label>Second number</label>
        <input type="number" id="bitwiseSecond" class="mode-input" value="5">
      </div>

      <div class="mode-controls">
        <button class="primary-btn" data-bitwise="AND">AND</button>
        <button class="primary-btn" data-bitwise="OR">OR</button>
        <button class="primary-btn" data-bitwise="XOR">XOR</button>
        <button class="primary-btn" data-bitwise="NOT">NOT</button>
        <button class="primary-btn" data-bitwise="LEFT">Left Shift</button>
        <button class="primary-btn" data-bitwise="RIGHT">Right Shift</button>
      </div>

      <div id="bitwiseResult" class="converter-result">
        Bitwise result will appear here
      </div>
    </div>
  `;

  document.getElementById("convertProgrammer")
    .addEventListener("click", convertProgrammer);

  document.querySelectorAll("[data-bitwise]").forEach(button => {
    button.addEventListener("click", () => {
      performBitwise(button.dataset.bitwise);
    });
  });

  convertProgrammer();
}

function convertProgrammer() {
  const input = Number(document.getElementById("programmerInput").value);

  if (!Number.isSafeInteger(input)) {
    document.getElementById("decimalResult").textContent =
      "Enter a valid safe integer";
    return;
  }

  document.getElementById("binaryResult").textContent = input.toString(2);
  document.getElementById("octalResult").textContent = input.toString(8);
  document.getElementById("hexResult").textContent = input.toString(16).toUpperCase();
  document.getElementById("decimalResult").textContent = input.toString(10);
}

function performBitwise(operation) {
  const first = Number(document.getElementById("programmerInput").value);
  const second = Number(document.getElementById("bitwiseSecond").value);
  const output = document.getElementById("bitwiseResult");

  if (!Number.isSafeInteger(first) ||
      !Number.isSafeInteger(second)) {
    output.textContent = "Enter valid integers.";
    return;
  }

  let result;

  switch (operation) {
    case "AND":
      result = first & second;
      break;
    case "OR":
      result = first | second;
      break;
    case "XOR":
      result = first ^ second;
      break;
    case "NOT":
      result = ~first;
      break;
    case "LEFT":
      result = first << (second & 31);
      break;
    case "RIGHT":
      result = first >> (second & 31);
      break;
    default:
      return;
  }

  output.textContent =
    `${operation} Result: ${result} | Binary: ${(result >>> 0).toString(2)}`;
}

/* =========================================
   UNIT CONVERTER
   ========================================= */

const unitDefinitions = {
  Length: {
    Meter: 1,
    Kilometer: 1000,
    Centimeter: 0.01,
    Millimeter: 0.001,
    Mile: 1609.344,
    Yard: 0.9144,
    Foot: 0.3048,
    Inch: 0.0254
  },
  Mass: {
    Kilogram: 1,
    Gram: 0.001,
    Milligram: 0.000001,
    Pound: 0.45359237,
    Ounce: 0.0283495,
    Tonne: 1000
  },
  Time: {
    Second: 1,
    Millisecond: 0.001,
    Minute: 60,
    Hour: 3600,
    Day: 86400,
    Week: 604800
  },
  Area: {
    "Square Meter": 1,
    "Square Kilometer": 1000000,
    "Square Centimeter": 0.0001,
    Hectare: 10000,
    Acre: 4046.8564224,
    "Square Foot": 0.092903
  },
  Volume: {
    Liter: 1,
    Milliliter: 0.001,
    "Cubic Meter": 1000,
    Gallon: 3.78541,
    "Cubic Foot": 28.3168
  },
  Speed: {
    "Meter/Second": 1,
    "Kilometer/Hour": 0.2777778,
    "Mile/Hour": 0.44704,
    Knot: 0.514444
  },
  Temperature: {
    Celsius: "C",
    Fahrenheit: "F",
    Kelvin: "K"
  }
};

function renderConverter() {
  container.innerHTML = `
    <h2 class="mode-heading">Unit Converter</h2>

    <div class="result-box">
      <div class="field">
        <label>Category</label>
        <select id="unitCategory" class="mode-input">
          ${Object.keys(unitDefinitions).map(category =>
            `<option value="${category}">${category}</option>`
          ).join("")}
        </select>
      </div>

      <div class="field">
        <label>Value</label>
        <input id="unitValue" type="number" class="mode-input" value="1">
      </div>

      <div class="mode-controls">
        <div class="field">
          <label>From</label>
          <select id="unitFrom" class="mode-input"></select>
        </div>
        <div class="field">
          <label>To</label>
          <select id="unitTo" class="mode-input"></select>
        </div>
      </div>

      <button class="primary-btn" id="convertUnit">Convert</button>

      <div id="unitResult" class="converter-result">
        Converted result will appear here
      </div>
    </div>
  `;

  const category = document.getElementById("unitCategory");

  category.addEventListener("change", updateUnitOptions);

  document.getElementById("convertUnit")
    .addEventListener("click", convertUnit);

  updateUnitOptions();
}

function updateUnitOptions() {
  const category = document.getElementById("unitCategory").value;
  const units = Object.keys(unitDefinitions[category]);

  const from = document.getElementById("unitFrom");
  const to = document.getElementById("unitTo");

  from.innerHTML = units.map(unit =>
    `<option value="${unit}">${unit}</option>`
  ).join("");

  to.innerHTML = units.map(unit =>
    `<option value="${unit}">${unit}</option>`
  ).join("");

  if (units.length > 1) to.selectedIndex = 1;

  convertUnit();
}

function convertTemperature(value, from, to) {
  let celsius;

  if (from === "Celsius") celsius = value;
  else if (from === "Fahrenheit") celsius = (value - 32) * 5 / 9;
  else celsius = value - 273.15;

  if (to === "Celsius") return celsius;
  if (to === "Fahrenheit") return celsius * 9 / 5 + 32;
  return celsius + 273.15;
}

function convertUnit() {
  const category = document.getElementById("unitCategory").value;
  const value = Number(document.getElementById("unitValue").value);
  const from = document.getElementById("unitFrom").value;
  const to = document.getElementById("unitTo").value;
  const output = document.getElementById("unitResult");

  if (!Number.isFinite(value)) {
    output.textContent = "Enter a valid number.";
    return;
  }

  let result;

  if (category === "Temperature") {
    result = convertTemperature(value, from, to);
  } else {
    const units = unitDefinitions[category];
    result = value * units[from] / units[to];
  }

  output.textContent =
    `${value} ${from} = ${Number(result.toPrecision(10))} ${to}`;
}
/* =========================================
   MODE SWITCHING
   ========================================= */

function switchMode(mode) {
  currentMode = mode;
  secondMode = false;

  document.querySelectorAll("[data-mode]").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });

  switch (mode) {
    case "standard":
      renderCalculator("standard");
      break;

    case "scientific":
      renderCalculator("scientific");
      break;

    case "graph":
      renderGraph();
      break;

    case "programmer":
      renderProgrammer();
      break;

    case "converter":
      renderConverter();
      break;

    default:
      renderCalculator("standard");
  }
}

/* =========================================
   HISTORY VIEW CONTROLS
   ========================================= */
function switchHistoryView(view) {
  currentHistoryView = view;

  document.querySelectorAll("[data-history]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.history === view
    );
  });

  const title = document.getElementById("historyTitle");
  if (title) {
    title.textContent = view === "archive" ? "Archive" : "History";
  }

  renderHistory();
}
/* =========================================
   EXPORT HISTORY
   ========================================= */

function exportHistory() {
  const records = currentHistoryView === "archive"
    ? archivedCalculations
    : history;

  if (!records.length) {
    alert("There are no calculations to export.");
    return;
  }

  const csv = [
    ["Expression", "Result", "Date"],
    ...records.map(item => [
      item.input,
      item.result,
      item.time
    ])
  ].map(row =>
    row.map(value =>
      `"${String(value ?? "").replace(/"/g, '""')}"`
    ).join(",")
  ).join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = currentHistoryView === "archive"
    ? "calculator-archive.csv"
    : "calculator-history.csv";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

/* =========================================
   COPY HISTORY
   ========================================= */

async function copyHistory() {
  const text = getVisibleHistoryText();

  if (!text) {
    alert("There is no calculation history to copy.");
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    alert("History copied successfully.");
  } catch (error) {
    const temporary = document.createElement("textarea");
    temporary.value = text;
    document.body.appendChild(temporary);
    temporary.select();
    document.execCommand("copy");
    temporary.remove();
    alert("History copied.");
  }
}

/* =========================================
   KEYBOARD SUPPORT
   ========================================= */

document.addEventListener("keydown", event => {
  if (currentMode !== "standard" && currentMode !== "scientific") {
    return;
  }

  const target = event.target;

  if (
    target &&
    (target.tagName === "INPUT" ||
     target.tagName === "TEXTAREA" ||
     target.tagName === "SELECT")
  ) {
    return;
  }

  const key = event.key;

  // Numbers and decimal
  if (/^[0-9.]$/.test(key)) {
    insert(key);
  }

  // Operators
  else if (key === "+") {
    insert("+");
  } 
  else if (key === "-") {
    insert("−");
  } 
  else if (key === "*") {
    insert("×");
  } 
  else if (key === "/") {
    event.preventDefault();
    insert("÷");
  } 
  else if (key === "^") {
    insert("^");
  } 
  else if (key === "(" || key === ")") {
    insert(key);
  }

  // Calculate
  else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  }

  // Delete last character
  else if (key === "Backspace") {
    event.preventDefault();
    backspace();
  }

  // Clear calculator
  else if (key === "Escape") {
    clearAll();
  }

  // Clear entry
  else if (key === "Delete") {
    event.preventDefault();
    currentExpression = "";
    updateDisplay();
    setStatus("Entry cleared");
  }

  // Scientific shortcuts
  else if (currentMode === "scientific") {
    if (key.toLowerCase() === "p") {
      insert("pi");
    }
    else if (key.toLowerCase() === "s") {
      insert("sqrt(");
    }
    else if (key.toLowerCase() === "l") {
      insert("log(");
    }
  }
});
/* =========================================
   THEME TOGGLE
   ========================================= */

function initializeTheme() {
  const savedTheme = localStorage.getItem("calculatorTheme") || "dark";
  const themeButton = document.getElementById("themeBtn");

  document.body.classList.toggle("light-theme", savedTheme === "light");

  if (themeButton) {
    themeButton.textContent =
      savedTheme === "dark" ? "☀ Light Mode" : "🌙 Dark Mode";

    themeButton.addEventListener("click", toggleTheme);
  }
}

function toggleTheme() {
  const isLight = document.body.classList.toggle("light-theme");
  const newTheme = isLight ? "light" : "dark";

  localStorage.setItem("calculatorTheme", newTheme);

  const themeButton = document.getElementById("themeBtn");

  if (themeButton) {
    themeButton.textContent =
      newTheme === "dark" ? "☀ Light Mode" : "🌙 Dark Mode";
  }

  if (currentMode === "graph") {
    plotGraph();
  }
}
/* =========================================
   NAVIGATION EVENT LISTENERS
   ========================================= */

function initializeNavigation() {
  document.querySelectorAll("[data-mode]").forEach(button => {
    button.addEventListener("click", () => {
      switchMode(button.dataset.mode);
    });
  });

  document.querySelectorAll("[data-history]").forEach(button => {
    button.addEventListener("click", () => {
      switchHistoryView(button.dataset.history);
    });
  });

  const clearButton = document.getElementById("clearHistory");
  if (clearButton) {
    clearButton.addEventListener("click", clearHistory);
  }

  const exportButton = document.getElementById("exportBtn");
const exportCSVButton = document.getElementById("exportCSV");
const exportPDFButton = document.getElementById("exportPDF");

if (exportButton) {
  exportButton.addEventListener("click", () => {
    const dropdown = document.getElementById("exportDropdown");
    if (dropdown) {
      dropdown.classList.toggle("show");
    }
  });
}

if (exportCSVButton) {
  exportCSVButton.addEventListener("click", () => {
    exportHistory();
    document.getElementById("exportDropdown")?.classList.remove("show");
  });
}

if (exportPDFButton) {
  exportPDFButton.addEventListener("click", () => {
    exportHistoryPDF();
    document.getElementById("exportDropdown")?.classList.remove("show");
  });
}
  const copyButton = document.getElementById("shareHistory");
  if (copyButton) {
    copyButton.addEventListener("click", copyHistory);
  }
    const saveButton = document.getElementById("saveHistory");
  if (saveButton) {
    saveButton.addEventListener("click", async () => {
      if (!history.length) {
        alert("No history available to archive.");
        return;
      }

      if (!confirm("Archive all history calculations?")) return;

      for (const item of [...history]) {
        await archiveHistoryItem(item);
      }
    });
  }

  const deleteButton = document.getElementById("deleteHistory");
  if (deleteButton) {
    deleteButton.addEventListener("click", clearHistory);
  }
  const historySearch = document.getElementById("historySearch");

if (historySearch) {
  historySearch.addEventListener("input", renderHistory);
}
}
/* =========================================
   APPLICATION INITIALIZATION
   ========================================= */

document.addEventListener("DOMContentLoaded", async () => {
  if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js")
    .then(() => console.log("PWA Service Worker registered successfully"))
    .catch(error => console.error("Service Worker registration failed:", error));
}
  initializeTheme();
  initializeSoundEffects();
  initializeSettings();
  initializeStatistics();
  initializeNavigation();
  
  

  switchMode("standard");

  await initializeHistoryFromBackend();

  console.log("Multi-Mode Scientific Calculator initialized.");
});
let calculatorSoundEnabled =
  localStorage.getItem("calculatorSound") !== "off";

let soundAudioContext = null;

function playCalculatorSound() {
  if (!calculatorSoundEnabled) return;

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!soundAudioContext) {
      soundAudioContext = new AudioContextClass();
    }

    if (soundAudioContext.state === "suspended") {
      soundAudioContext.resume();
    }

    const oscillator = soundAudioContext.createOscillator();
    const gain = soundAudioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(
      650,
      soundAudioContext.currentTime
    );

    gain.gain.setValueAtTime(
      0.06,
      soundAudioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      soundAudioContext.currentTime + 0.07
    );

    oscillator.connect(gain);
    gain.connect(soundAudioContext.destination);

    oscillator.start();
    oscillator.stop(soundAudioContext.currentTime + 0.07);

  } catch (error) {
    console.warn("Calculator sound unavailable:", error);
  }
}

function toggleCalculatorSound() {
  calculatorSoundEnabled = !calculatorSoundEnabled;

  localStorage.setItem(
    "calculatorSound",
    calculatorSoundEnabled ? "on" : "off"
  );

  updateSoundButton();

  if (calculatorSoundEnabled) {
    playCalculatorSound();
  }
}

function updateSoundButton() {
  const button = document.getElementById("soundBtn");

  if (!button) return;

  button.textContent = calculatorSoundEnabled ? "🔊" : "🔇";

  button.title = calculatorSoundEnabled
    ? "Turn sound off"
    : "Turn sound on";
}

function initializeSoundEffects() {
  const topbar = document.querySelector(".topbar");

  if (!topbar || document.getElementById("soundBtn")) return;

  const soundButton = document.createElement("button");

  soundButton.id = "soundBtn";
  soundButton.className = "sound-btn";
  soundButton.addEventListener("click", toggleCalculatorSound);

  const themeButton = document.getElementById("themeBtn");

  if (themeButton) {
    themeButton.insertAdjacentElement("afterend", soundButton);
  } else {
    topbar.appendChild(soundButton);
  }

  updateSoundButton();

  const calculator = document.getElementById("modeContainer");

  if (calculator) {
    calculator.addEventListener("click", event => {
      if (event.target.closest("button")) {
        playCalculatorSound();
      }
    });
  }
}
function initializeSettings() {
  const settingsBtn = document.getElementById("settingsBtn");
  const settingsPanel = document.getElementById("settingsPanel");
  const closeSettings = document.getElementById("closeSettings");

  const settingsSound = document.getElementById("settingsSound");
  const settingsTheme = document.getElementById("settingsTheme");
  const settingsAngle = document.getElementById("settingsAngle");
  const settingsClearHistory = document.getElementById("settingsClearHistory");

  if (!settingsBtn || !settingsPanel) return;

  // Open settings
  settingsBtn.addEventListener("click", () => {
    settingsPanel.hidden = !settingsPanel.hidden;
  });

  // Close settings
  if (closeSettings) {
    closeSettings.addEventListener("click", () => {
      settingsPanel.hidden = true;
    });
  }

  // Sound setting
  if (settingsSound) {
    settingsSound.textContent = calculatorSoundEnabled
      ? "🔊 ON"
      : "🔇 OFF";

    settingsSound.addEventListener("click", () => {
      toggleCalculatorSound();

      settingsSound.textContent = calculatorSoundEnabled
        ? "🔊 ON"
        : "🔇 OFF";
    });
  }

  // Theme setting
  if (settingsTheme) {
    settingsTheme.value =
      localStorage.getItem("calculatorTheme") || "dark";

    settingsTheme.addEventListener("change", () => {
      const selectedTheme = settingsTheme.value;

      document.body.classList.toggle(
        "light-theme",
        selectedTheme === "light"
      );

      localStorage.setItem("calculatorTheme", selectedTheme);

      const themeButton = document.getElementById("themeBtn");

      if (themeButton) {
        themeButton.textContent =
          selectedTheme === "dark" ? "☀ Light Mode" : "🌙 Dark Mode";
      }

      if (currentMode === "graph") {
        plotGraph();
      }
    });
  }

  // Angle setting
  if (settingsAngle) {
    settingsAngle.value = angle;

   settingsAngle.addEventListener("change", () => {
  angle = settingsAngle.value;
  updateAngleMode();
  setStatus("Angle mode: " + angle);
});
  }

  // Clear history setting
  if (settingsClearHistory) {
    settingsClearHistory.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to clear all calculation history?")) {
        return;
      }

      const previousView = currentHistoryView;
      currentHistoryView = "history";

      await clearHistory();

      currentHistoryView = previousView;
      renderHistory();
    });
  }
}
function exportHistoryPDF() {
  const records = currentHistoryView === "archive"
    ? archivedCalculations
    : history;

  if (!records.length) {
    alert("No calculations available to export.");
    return;
  }

  if (!window.jspdf) {
    alert("PDF library not loaded. Please refresh the page.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const title = currentHistoryView === "archive"
    ? "Archived Calculations"
    : "Calculator History";

  doc.setFontSize(18);
  doc.text(title, 20, 20);

  doc.setFontSize(10);
  doc.text("Multi-Mode Scientific Calculator", 20, 29);

  let y = 42;

  records.forEach((item, index) => {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(11);
    doc.text(`${index + 1}. ${String(item.input)} = ${String(item.result)}`, 20, y);

    y += 8;

    if (item.time) {
      doc.setFontSize(9);
      doc.text(String(item.time), 25, y);
      y += 8;
    }
  });

  doc.save("calculator-history.pdf");
}
function initializeStatistics() {
  const statsBtn = document.getElementById("statsBtn");
  const statsPanel = document.getElementById("statsPanel");

  if (!statsBtn || !statsPanel) return;

  statsBtn.addEventListener("click", () => {
    statsPanel.hidden = !statsPanel.hidden;

    if (!statsPanel.hidden) {
      updateStatistics();
    }
  });
}

function updateStatistics() {
  const records = currentHistoryView === "archive"
    ? archivedCalculations
    : history;

  const values = records
    .map(item => Number(item.result))
    .filter(value => Number.isFinite(value));

  document.getElementById("statTotal").textContent = records.length;

  if (!values.length) {
    document.getElementById("statAverage").textContent = "0";
    document.getElementById("statHighest").textContent = "0";
    document.getElementById("statLowest").textContent = "0";
    document.getElementById("statRecent").textContent =
      "No numeric calculations available.";
    return;
  }

  const average =
    values.reduce((sum, value) => sum + value, 0) / values.length;

  document.getElementById("statAverage").textContent =
    Number(average.toPrecision(8));

  document.getElementById("statHighest").textContent =
    Math.max(...values);

  document.getElementById("statLowest").textContent =
    Math.min(...values);

  const recent = records[0];

  document.getElementById("statRecent").textContent = recent
    ? `Latest: ${recent.input} = ${recent.result}`
    : "No recent calculation.";
}
