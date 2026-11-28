"use strict";
/* ===== P4/P6: helpers + saved settings ===== */
const $ = (s, r = document) => r.querySelector(s);
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let DATA = null;

/* ===== P6: async loading (promise + async/await) ===== */
async function loadData() {
  const res = await fetch("data.json");
  if (!res.ok) throw new Error("Could not load data.json");
  return res.json();
}

/* ===== P4: dark mode toggle ===== */
function applyTheme(t) {
  if (t) document.documentElement.setAttribute("data-theme", t);
  const dark = document.documentElement.getAttribute("data-theme") === "dark" ||
    (!t && matchMedia("(prefers-color-scheme: dark)").matches && document.documentElement.getAttribute("data-theme") !== "light");
  const b = $("#themeBtn");
  b.innerHTML = dark 
      ? '<i class ="fa-solid fa-sun"></i> Light Mode'
      : '<i class ="fa-solid fa-moon"></i> Dark Mode';
  b.setAttribute("aria-pressed", String(dark));
}
const savedTheme = store.get("theme", null);
applyTheme(savedTheme);
$("#themeBtn").addEventListener("click", () => {
  const dark = $("#themeBtn").getAttribute("aria-pressed") === "true";
  const next = dark ? "light" : "dark";
  store.set("theme", next); applyTheme(next);
});

/* ===== P2/P4: DOM building ===== */
function renderDepartments() {
  $("#deptGrid").innerHTML = DATA.departments.map(d =>
    `<article class="dept"><h3>${d.name}</h3><p>${d.blurb}</p></article>`).join("");
  $("#feeBody").innerHTML = DATA.departments.map(d =>
    `<tr><td>${d.name}</td><td class="num">${inr(d.tuition)}</td><td class="num">${inr(d.exam)}</td><td class="num">${inr(d.lab)}</td><td class="num"><b>${inr(d.tuition + d.exam + d.lab)}</b></td></tr>`).join("");
  const opts = DATA.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join("");
  $("#feeDept").innerHTML = opts;
  $("#dept").innerHTML = `<option value="">Choose a department</option>` + opts;
  $("#deptFilter").innerHTML = `<option value="">All departments</option>` + opts;
}

/* ===== P6: rotating banner ===== */
function startBanner() {
  const items = DATA.notices; let i = 0;
  const el = $("#banner"), dots = $("#dots");
  dots.innerHTML = items.map(() => "<i></i>").join("");
  const show = () => {
    el.classList.add("fade");
    setTimeout(() => {
      el.textContent = items[i].title;
      [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
      el.classList.remove("fade");
      i = (i + 1) % items.length;
    }, 350);
  };
  show();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(show, 4000);
}
function renderNotices() {
  $("#noticeList").innerHTML = DATA.notices.map(n => `<li><span>${n.title}</span><span class="sub">${n.date}</span></li>`).join("");
}

/* ===== P4: course list, search, enroll counter ===== */
let enrolled = new Set(store.get("enrolled", []));
function renderCourses() {
  const q = $("#search").value.trim().toLowerCase(), f = $("#deptFilter").value;
  const list = DATA.courses.filter(c => (!f || c.dept === f) &&
    (c.title + " " + c.code + " " + deptName(c.dept)).toLowerCase().includes(q));
  $("#courseGrid").innerHTML = list.length ? list.map(c => `
    <article class="card course ${enrolled.has(c.code) ? "on" : ""}">
      <div><h3>${c.title}</h3><p class="meta">${c.code} · ${deptName(c.dept)}</p><p class="meta">${c.credits} credits · ${c.seats - (enrolled.has(c.code) ? 0 : 0)} seats</p></div>
      <button data-code="${c.code}" aria-pressed="${enrolled.has(c.code)}">${enrolled.has(c.code) ? "Drop course" : "Enroll"}</button>
    </article>`).join("") : `<p class="sub">No courses match. Try a different word or clear the filter.</p>`;
  const credits = DATA.courses.filter(c => enrolled.has(c.code)).reduce((s, c) => s + c.credits, 0);
  $("#enrollCount").textContent = `Enrolled: ${enrolled.size} course${enrolled.size === 1 ? "" : "s"} · ${credits} credits`;
}
const deptName = id => DATA.departments.find(d => d.id === id).name;
$("#courseGrid").addEventListener("click", e => {
  const b = e.target.closest("button[data-code]"); if (!b) return;
  const c = b.dataset.code;
  enrolled.has(c) ? enrolled.delete(c) : enrolled.add(c);
  store.set("enrolled", [...enrolled]); renderCourses();
});
$("#search").addEventListener("input", renderCourses);
$("#deptFilter").addEventListener("change", renderCourses);
$("#clearEnroll").addEventListener("click", () => { enrolled.clear(); store.set("enrolled", []); renderCourses(); });

/* ===== P3: calculators ===== */
$("#feeForm").addEventListener("submit", e => {
  e.preventDefault();
  const d = DATA.departments.find(x => x.id === $("#feeDept").value);
  const y = Math.min(4, Math.max(1, parseInt($("#feeYears").value) || 1));
  const hostel = $("#feeHostel").checked ? 45000 * y : 0;
  const total = (d.tuition + d.exam + d.lab) * y + hostel;
  const o = $("#feeOut"); o.hidden = false;
  o.textContent = `${d.name}, ${y} year${y > 1 ? "s" : ""}${hostel ? " with hostel" : ""}: ${inr(total)}`;
});

function addRow(name = "", cr = 4, gp = 8) {
  const r = document.createElement("div"); r.className = "row";
  r.innerHTML = `<input placeholder="Subject" aria-label="Subject" value="${name}">
    <input type="number" min="1" max="6" aria-label="Credits" value="${cr}">
    <input type="number" min="0" max="10" step="0.1" aria-label="Grade point" value="${gp}">
    <button type="button" class="ghost" aria-label="Remove subject" style="color:var(--bad)">×</button>`;
  r.querySelector("button").onclick = () => r.remove();
  $("#cgpaRows").appendChild(r);
}
["Maths", "CPF", "WTF"].forEach(n => addRow(n));
$("#addRow").addEventListener("click", () => addRow());
$("#cgpaForm").addEventListener("submit", e => {
  e.preventDefault();
  let pts = 0, cr = 0;
  document.querySelectorAll("#cgpaRows .row").forEach(r => {
    const [, c, g] = r.querySelectorAll("input");
    const cv = parseFloat(c.value), gv = parseFloat(g.value);
    if (cv > 0 && gv >= 0 && gv <= 10) { pts += cv * gv; cr += cv; }
  });
  const o = $("#cgpaOut"); o.hidden = false;
  o.textContent = cr ? `Your CGPA is ${(pts / cr).toFixed(2)} over ${cr} credits.` : "Add at least one subject with credits and a grade point from 0 to 10.";
});

$("#schForm").addEventListener("submit", e => {
  e.preventDefault();
  const m = parseFloat($("#schMarks").value), inc = parseFloat($("#schIncome").value);
  const err = $("#schErr"), o = $("#schOut");
  if (isNaN(m) || m < 0 || m > 100 || isNaN(inc) || inc < 0) {
    err.textContent = "Enter marks from 0 to 100 and a family income of 0 or more."; o.hidden = true; return;
  }
  err.textContent = "";
  let pct = m >= 90 ? 50 : m >= 80 ? 30 : m >= 70 ? 15 : 0;
  if (inc <= 300000 && pct > 0) pct += 10;
  else if (inc <= 300000) pct = 10;
  o.hidden = false;
  o.textContent = pct ? `You may qualify for a ${pct}% tuition waiver.` : "No scholarship applies at these marks. Marks of 70% or more qualify.";
});

/* ===== P5: validation ===== */
const rules = {
  name: v => /^[A-Za-z][A-Za-z .'-]{2,}$/.test(v) || "Enter your full name using letters only, at least 3 characters.",
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Enter an email like name@example.com.",
  phone: v => /^[6-9]\d{9}$/.test(v) || "Enter a 10-digit mobile number starting with 6, 7, 8 or 9.",
  dob: v => {
    if (!v) return "Choose your date of birth.";
    const age = (Date.now() - new Date(v)) / 31557600000;
    return (age >= 16 && age <= 60) || "You must be between 16 and 60 years old to apply.";
  },
  dept: v => !!v || "Choose a department.",
  marks: v => (v !== "" && +v >= 45 && +v <= 100) || "Enter marks between 45 and 100. Applicants need at least 45%.",
  fbName: v => v.trim().length >= 2 || "Enter your name.",
  fbMsg: v => v.trim().split(/\s+/).filter(Boolean).length >= 5 || "Write at least 5 words so we can act on it."
};
function check(id) {
  const el = $("#" + id), res = rules[id](el.value.trim());
  const msg = $(`[data-for="${id}"]`);
  msg.textContent = res === true ? "" : res;
  el.classList.toggle("invalid", res !== true);
  el.classList.toggle("valid", res === true);
  el.setAttribute("aria-invalid", String(res !== true));
  return res === true;
}
function wire(form, ids) {
  ids.forEach(id => $("#" + id).addEventListener("blur", () => check(id)));
  return () => ids.map(check).every(Boolean);
}
const admOk = wire($("#admForm"), ["name", "email", "phone", "dob", "dept", "marks"]);
const fbOk = wire($("#fbForm"), ["fbName", "fbMsg"]);
$("#phone").addEventListener("input", e => e.target.value = e.target.value.replace(/\D/g, ""));

$("#admForm").addEventListener("submit", e => {
  e.preventDefault();
  const termsOk = $("#terms").checked;
  $('[data-for="terms"]').textContent = termsOk ? "" : "Tick the box to confirm your details.";
  const o = $("#admOut");
  if (admOk() && termsOk) {
    o.hidden = false; o.className = "result ok";
    o.textContent = `Thank you, ${$("#name").value.trim()}. Your application for ${deptName($("#dept").value)} is received. Reference: AIT-${Date.now().toString().slice(-6)}.`;
    store.set("draft", {}); 
  } else {
    o.hidden = false; o.className = "result"; o.style.color = "var(--bad)";
    o.textContent = "Fix the highlighted fields and submit again.";
    const first = $(".invalid"); if (first) first.focus();
  }
});
$("#fbForm").addEventListener("submit", e => {
  e.preventDefault();
  const o = $("#fbOut");
  if (fbOk()) { o.hidden = false; o.className = "result ok"; o.textContent = "Feedback sent. Thank you."; e.target.reset(); document.querySelectorAll("#fbForm .valid").forEach(x => x.classList.remove("valid")); }
  else o.hidden = true;
});

/* P6: save the admission draft as the user types */
const draftIds = ["name", "email", "phone", "dob", "dept", "marks"];
const draft = store.get("draft", {});
draftIds.forEach(id => {
  if (draft[id]) $("#" + id).value = draft[id];
  $("#" + id).addEventListener("input", () => {
    store.set("draft", Object.fromEntries(draftIds.map(k => [k, $("#" + k).value])));
  });
});

/* ===== start-up ===== */
(async function init() {
  try {
    DATA = await loadData();
    renderDepartments();
    draftIds.forEach(id => { if (draft[id]) $("#" + id).value = draft[id]; });
    startBanner(); renderNotices(); renderCourses();
    $("#loading").hidden = true;
  } catch (err) {
    $("#loading").textContent = "Could not load campus data. Refresh the page to try again.";
    $("#banner").textContent = "Notices are unavailable right now.";
  }
})();
