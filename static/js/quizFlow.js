// 1. 自動判斷目前頁面，並執行對應函式
document.addEventListener("DOMContentLoaded", () => {
  initTimerGuardsAndUI(); // 每頁先處理倒數計時器 + 題目頁的超時跳轉

  if (document.getElementById("registerForm")) return initRegisterPage();
  if (document.getElementById("r1") || document.querySelector(".avg-result")) return initCheckPage();

  if (document.querySelector('input[name="q1"]')) return initQuestionPage("q1");
  if (document.querySelector('input[name="q2"]')) return initQuestionPage("q2");
  if (document.querySelector('input[name="q3"]')) return initQuestionPage("q3");
  if (document.querySelector('input[name="q4"]')) return initQuestionPage("q4");
  if (document.querySelector('input[name="q5"]')) return initQuestionPage("q5");
});


// 2. 問題 q1 至 q5 的答案
const correctAnswers = { q1: "b", q2: "a", q3: "c", q4: "d", q5: "a" };


// 3. URL 參數：讀取 q1~q5 的用家答案
function getQueryParams() {
  const p = new URLSearchParams(window.location.search);
  return {
    q1: p.get("q1") || "",
    q2: p.get("q2") || "",
    q3: p.get("q3") || "",
    q4: p.get("q4") || "",
    q5: p.get("q5") || "",
  };
}

// 題目頁：把用家答案放入 URL，並帶到下一頁
function initQuestionPage(questionKey) {
  const form = document.querySelector("form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const prev = getQueryParams();
    const picked = document.querySelector(`input[name="${questionKey}"]:checked`);
    const current = picked ? picked.value : "";

    const next = { ...prev, [questionKey]: current };
    const action = form.getAttribute("action") || window.location.pathname;
    const qs = new URLSearchParams(next).toString();

    window.location.href = action + "?" + qs;
  });
}


// 4. 計分：比對 params(q1~q5) 與 correctAnswers
function computeScoreFromParams(params) {
  let score = 0;
  for (let i = 1; i <= 5; i++) {
    const k = "q" + i;
    if (params[k] && params[k] === correctAnswers[k]) score++;
  }
  return score;
}


// 5. 平均分：計算用家最近三次提交的平均分（按名字）
function updateAverageForName(name, score) {
  const safeName = (name || "unknown").trim().toLowerCase();
  const keyV = "V_" + safeName;
  const keyN = "N_" + safeName;

  let V = JSON.parse(localStorage.getItem(keyV) || "[]");
  let N = parseInt(localStorage.getItem(keyN) || "0", 10);

  // 把本次分數存入分數陣列 V
  V[N] = score;
  N++;

  // 計算平均分
  let avg = 0;
  if (N < 3) {
    let sum = 0;
    for (let k = 0; k < N; k++) 
        sum = sum + V[k];
    avg = sum / N;
  } else {
    let AvgB = 0;
    for (let k = 0; k < 3; k++) 
        AvgB = AvgB + V[N - k - 1];
    avg = AvgB / 3;
  }

  // 把分數陣列 V 存入 localStorage
  localStorage.setItem(keyV, JSON.stringify(V));
  // 把提交次數 N 存入 localStorage
  localStorage.setItem(keyN, N.toString());

  return avg;
}


// 6. 把資料遞交到後端，並存入數據庫
function submitToBackend(payload) {
  return fetch("/api/submit-quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).then((r) => r.json());
}


// 7. Check 頁：顯示 ✔ 或 ✗、分數、平均分，並提交數據庫
function initCheckPage() {
  const params = getQueryParams();
  const score = computeScoreFromParams(params);

  const name = getCookie("userName");
  const gender = getCookie("userGender");
  const species = getCookie("userSpecies");
  const expRating = Number(getCookie("userExpRating") || 0);

  const avg = updateAverageForName(name, score);

  const scoreEl = document.querySelector(".score");
  if (scoreEl) scoreEl.textContent = `${score} / 5`;

  const avgEl = document.querySelector(".avg-result");
  if (avgEl) avgEl.textContent = `最近三次平均分：${avg.toFixed(2)}`;

  // 把每題對錯顯示為 ✔ 或 ✗
  for (let i = 1; i <= 5; i++) {
    const k = "q" + i;
    const ok = params[k] && params[k] === correctAnswers[k];
    const target = document.getElementById("r" + i);
    if (target) {
      target.textContent = ok ? "✔" : "✗";
      target.style.color = ok ? "lightgreen" : "darkred";
      target.style.fontWeight = "700";
    }
  }

  const payload = {
    name,
    gender,
    species,
    expRating,
    q1: params.q1,
    q2: params.q2,
    q3: params.q3,
    q4: params.q4,
    q5: params.q5,
    score,
    avgScore: avg,
  };

  // 資料不完整時，不提交數據庫
  if (!payload.name || !payload.gender || !payload.species || !payload.expRating) return;
  if (!payload.q1 || !payload.q2 || !payload.q3 || !payload.q4 || !payload.q5) return;

  submitToBackend(payload)
    .then((data) => console.log("saved:", data))
    .catch((err) => console.error("save error:", err));
}


// 8. 設定 Cookies：用來儲存 register.html 的用家資料
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${date.toUTCString()};path=/`;
}

function getCookie(name) {
  const items = document.cookie.split(";");
  for (let i = 0; i < items.length; i++) {
    let c = items[i].trim();
    if (c.startsWith(name + "=")) {
      return decodeURIComponent(c.substring((name + "=").length));
    }
  }
  return "";
}


// Register 頁：回填表格 及 儲存 Cookies
function initRegisterPage() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  const nameEl = document.getElementById("name");
  const speciesEl = document.getElementById("species");
  const expEl = document.getElementById("exp");
  const starEls = document.querySelectorAll("#expStars i");

  // Cookies 把用家資料填回登記表格
  const savedName = getCookie("userName");
  const savedGender = getCookie("userGender");
  const savedSpecies = getCookie("userSpecies");
  const savedExp = getCookie("userExpRating");

  if (nameEl && savedName) nameEl.value = savedName;

  if (savedGender) {
    const g = document.querySelector(`input[name="gender"][value="${savedGender}"]`);
    if (g) g.checked = true;
  }

  if (speciesEl && savedSpecies) speciesEl.value = savedSpecies;
  if (expEl && savedExp) expEl.value = savedExp;

  // 把星星狀態填回
  function paintStars(n) {
    if (!starEls || !starEls.length) return;
    starEls.forEach((s, idx) => {
      if (idx < n) s.classList.add("active");
      else s.classList.remove("active");
    });
  }
  paintStars(parseInt(savedExp || "0", 10) || 0);

  if (starEls && starEls.length) {
    starEls.forEach((star, idx) => {
      star.addEventListener("click", () => {
        const value = idx + 1;
        if (expEl) expEl.value = String(value);
        setCookie("userExpRating", String(value), 7);
        paintStars(value);
      });
    });
  }

  // 用家提交表單時把資料存入 Cookies
  form.addEventListener("submit", () => {
    // 用家提交表單時開始計時音效
    if (typeof unlockAudioByGesture === "function") unlockAudioByGesture();

    const name = nameEl ? nameEl.value.trim() : "";
    const genderEl = document.querySelector('input[name="gender"]:checked');
    const gender = genderEl ? genderEl.value : "";
    const species = speciesEl ? speciesEl.value : "";
    const expRating = expEl ? expEl.value : "";

    setCookie("userName", name, 7);
    setCookie("userGender", gender, 7);
    setCookie("userSpecies", species, 7);
    setCookie("userExpRating", expRating, 7);

    // 由 register 頁開始計時 10 秒
    if (typeof setQuizDeadlineNow === "function") setQuizDeadlineNow();
  });
}


// 9. 倒數計時器
const QUIZ_DURATION_MS = 10 * 1000; // 全部題目共用 10 秒
const DEADLINE_KEY = "quizDeadline";

function setQuizDeadlineNow() { 
  const deadline = Date.now() + QUIZ_DURATION_MS; 
  localStorage.setItem(DEADLINE_KEY, String(deadline)); 
  return deadline; 
}

function getQuizDeadline() { 
  const raw = localStorage.getItem(DEADLINE_KEY); 
  const ts = raw ? parseInt(raw, 10) : NaN; 
  return Number.isFinite(ts) ? ts : null; 
}

function clearQuizDeadline() { 
  localStorage.removeItem(DEADLINE_KEY); 
}

function getSecondsLeft(deadline) { 
  if (!deadline) return 0; 
  const msLeft = deadline - Date.now(); 
  return Math.max(0, Math.ceil(msLeft / 1000));
}

function gotoCheckKeepParams() {
  window.location.href = "/check" + window.location.search; 
}

function isQuestionPage() { 
  return (
    !!document.querySelector('input[name="q1"]') ||
    !!document.querySelector('input[name="q2"]') ||
    !!document.querySelector('input[name="q3"]') ||
    !!document.querySelector('input[name="q4"]') ||
    !!document.querySelector('input[name="q5"]')
  );
}

function isRegisterPage() {
  return !!document.getElementById("registerForm");
}

function isCheckPage() { 
  return !!(document.getElementById("r1") || document.querySelector(".avg-result"));
}

function paintTimerUI(seconds) { 
  const timerEl = document.getElementById("quiz-timer");
  if (!timerEl) return; 

  timerEl.textContent = `⏱ ${seconds}`; 
  if (seconds <= 3) timerEl.classList.add("danger");
  else timerEl.classList.remove("danger");
}

function initTimerGuardsAndUI() {
  if (isRegisterPage()) return;

  if (isCheckPage()) {
    clearQuizDeadline();
    return;
  }

  // 問題頁顯示倒數計時 + 時間到自動跳至 check 頁
  if (!isQuestionPage()) return;

  const deadline = getQuizDeadline();
  if (!deadline) {
    window.location.href = "/register";
    return;
  }

  // 防止同一秒播多次
  let lastBeepSecond = null;

  paintTimerUI(getSecondsLeft(deadline));

  // 超時即刻跳至 check 頁
  if (getSecondsLeft(deadline) <= 0) {
    // 時間到長 beep（可選）
    if (typeof beep === "function") beep(440, 350, "sawtooth", 0.05);
    gotoCheckKeepParams();
    return;
  }

  // 每 200ms 更新執行
  const t = setInterval(() => {
    const s = getSecondsLeft(deadline);
    paintTimerUI(s);

    // 最後 3 秒 beep音效
    if (s <= 3 && s >= 1 && lastBeepSecond !== s) {
      lastBeepSecond = s;
      if (typeof beep === "function") beep(880, 120, "square", 0.04);
    }

    if (s <= 0) {
      clearInterval(t);
      // 時間到 beep音效
      if (typeof beep === "function") beep(1800, 3000, "square", 0.08);
      gotoCheckKeepParams();
    }
  }, 200);
}

// 倒數音效
let audioCtx = null;

function ensureAudioContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = new Ctx();
  return audioCtx;
}

// 自動播放倒數音效
function unlockAudioByGesture() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

// beep 音效函式
function beep(freq = 880, duration = 120, type = "sine", gainValue = 0.05) {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") return; 

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;

  gain.gain.value = gainValue;

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;
  osc.start(now);
  osc.stop(now + duration / 1000);
}