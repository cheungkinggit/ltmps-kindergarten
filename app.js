const STORAGE_KEY = "journeyWestEventResponses";

const fields = [
  { name: "studentName", label: "學生姓名（中文全名）", type: "text", half: true, required: true },
  { name: "gender", label: "學生性別", type: "radio", half: true, options: ["男", "女"], required: true },
  { name: "classLevel", label: "現就讀班級", type: "radio", half: true, options: ["K1", "K2", "K3"], required: true },
  { name: "phone", label: "聯絡電話（可接收 WhatsApp 通知）", type: "tel", half: true, required: true },
  { name: "email", label: "電郵地址（發送確認信及活動須知用）", type: "email", half: true, required: true },
  { name: "parents", label: "隨行家長人數（最多由 2 位家長陪同）", type: "radio", half: true, options: ["1", "2"], required: true },
  { name: "children", label: "隨行其他兒童人數（如弟妹）", type: "radio", half: true, options: ["0", "1", "2"], required: true },
  {
    name: "intention",
    label: "家長未來是否有意願讓子女報讀本校？",
    type: "radio",
    options: ["很有意願，本校是首選之一", "正在考慮中，希望透過活動加深了解", "純粹參與活動，暫未有定案"],
    required: true
  }
];

const labels = {
  submittedAt: "提交時間",
  school: "幼稚園",
  studentName: "學生姓名",
  gender: "性別",
  classLevel: "班級",
  phone: "聯絡電話",
  email: "電郵地址",
  parents: "隨行家長人數",
  children: "隨行其他兒童人數",
  intention: "報讀意願"
};

function getResponses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveResponses(responses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function buildTextField(field) {
  const wrapper = document.createElement("label");
  wrapper.className = `field${field.half ? " half" : ""}`;
  wrapper.innerHTML = `
    <span>${field.label}</span>
    <input name="${field.name}" type="${field.type}" ${field.required ? "required" : ""} autocomplete="${field.type === "email" ? "email" : "on"}" />
  `;
  return wrapper;
}

function buildRadioField(field, school) {
  const wrapper = document.createElement("fieldset");
  wrapper.className = `field${field.half ? " half" : ""}`;
  const groupName = `${school}-${field.name}`;
  wrapper.innerHTML = `
    <legend>${field.label}</legend>
    <div class="option-row">
      ${field.options
        .map(
          (option) => `
            <label class="option-pill">
              <input name="${groupName}" type="radio" value="${escapeHtml(option)}" ${field.required ? "required" : ""} data-field="${field.name}" />
              <span>${escapeHtml(option)}</span>
            </label>
          `
        )
        .join("")}
    </div>
  `;
  return wrapper;
}

function buildConsent() {
  const consent = document.createElement("div");
  consent.className = "consent";
  consent.innerHTML = `
    <strong>個人資料收集聲明：</strong>
    此問卷所收集的資料只用作是次活動報名之用，並會於活動後一段時間內銷毀。
    本校將於活動期間進行攝影及錄影，相片或影片可能用於學校網頁、社交媒體或宣傳刊物。
  `;
  return consent;
}

function buildPoster(src) {
  const poster = document.createElement("div");
  poster.className = "poster-block";
  poster.innerHTML = `
    <h3>活動海報</h3>
    <img src="${src}" alt="藍循同心・玩轉西遊活動海報" loading="lazy" />
  `;
  return poster;
}

function buildActions() {
  const actions = document.createElement("div");
  actions.className = "form-actions";
  actions.innerHTML = `
    <button type="submit">提交報名</button>
    <button class="secondary" type="reset">重新填寫</button>
  `;
  return actions;
}

function renderForms() {
  document.querySelectorAll(".signup-form").forEach((form) => {
    const school = form.dataset.school;
    const grid = form.querySelector(".field-grid");
    fields.forEach((field) => {
      grid.appendChild(field.type === "radio" ? buildRadioField(field, school) : buildTextField(field));
    });
    grid.appendChild(buildConsent());
    grid.appendChild(buildPoster(form.dataset.poster));
    grid.appendChild(buildActions());

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const response = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        submittedAt: new Date().toLocaleString("zh-HK", { hour12: false }),
        school
      };

      fields.forEach((field) => {
        if (field.type === "radio") {
          response[field.name] = form.querySelector(`[data-field="${field.name}"]:checked`)?.value || "";
        } else {
          response[field.name] = data.get(field.name)?.trim() || "";
        }
      });

      const responses = getResponses();
      responses.unshift(response);
      saveResponses(responses);
      form.reset();
      renderStats();
      showToast("報名資料已提交，謝謝。");
      window.location.hash = "stats";
    });
  });
}

function getFilteredResponses() {
  const filter = document.getElementById("schoolFilter")?.value || "all";
  const responses = getResponses();
  return filter === "all" ? responses : responses.filter((item) => item.school === filter);
}

function renderSummary(rows) {
  const counts = {
    total: rows.length,
    lingliang: rows.filter((item) => item.school === "藍田靈糧幼稚園").length,
    kamlai: rows.filter((item) => item.school === "佛教金麗幼稚園").length,
    interested: rows.filter((item) => item.intention === "很有意願，本校是首選之一").length
  };
  document.getElementById("summaryGrid").innerHTML = `
    <article class="summary-card"><span>總報名</span><strong>${counts.total}</strong></article>
    <article class="summary-card"><span>藍田靈糧</span><strong>${counts.lingliang}</strong></article>
    <article class="summary-card"><span>佛教金麗</span><strong>${counts.kamlai}</strong></article>
    <article class="summary-card"><span>首選意願</span><strong>${counts.interested}</strong></article>
  `;
}

function renderTable(rows) {
  const tbody = document.getElementById("responsesTable");
  if (!rows.length) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="10">暫時未有問卷資料</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.submittedAt)}</td>
          <td>${escapeHtml(row.school)}</td>
          <td>${escapeHtml(row.studentName)}</td>
          <td>${escapeHtml(row.gender)}</td>
          <td>${escapeHtml(row.classLevel)}</td>
          <td>${escapeHtml(row.phone)}</td>
          <td>${escapeHtml(row.email)}</td>
          <td>${escapeHtml(row.parents)}</td>
          <td>${escapeHtml(row.children)}</td>
          <td>${escapeHtml(row.intention)}</td>
        </tr>
      `
    )
    .join("");
}

function renderStats() {
  const rows = getFilteredResponses();
  renderSummary(rows);
  renderTable(rows);
}

function exportXls() {
  const rows = getFilteredResponses();
  if (!rows.length) {
    showToast("沒有資料可輸出。");
    return;
  }

  const columns = Object.keys(labels);
  const table = `
    <html>
      <head><meta charset="utf-8" /></head>
      <body>
        <table border="1">
          <thead><tr>${columns.map((key) => `<th>${escapeHtml(labels[key])}</th>`).join("")}</tr></thead>
          <tbody>
            ${rows
              .map((row) => `<tr>${columns.map((key) => `<td>${escapeHtml(row[key])}</td>`).join("")}</tr>`)
              .join("")}
          </tbody>
        </table>
      </body>
    </html>
  `;
  const blob = new Blob([table], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `問卷資料統計-${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Excel 檔案已開始下載。");
}

function clearData() {
  if (!confirm("確定清除目前瀏覽器內所有問卷資料？")) return;
  localStorage.removeItem(STORAGE_KEY);
  renderStats();
  showToast("資料已清除。");
}

function route() {
  const hash = window.location.hash || "#home";
  document.querySelectorAll("[data-view]").forEach((view) => {
    view.classList.toggle("is-active", `#${view.id}` === hash);
  });
  document.querySelectorAll(".top-nav a").forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === hash);
  });
  if (!document.querySelector(`${hash}[data-view]`)) {
    window.location.hash = "home";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderForms();
  renderStats();
  route();
  window.addEventListener("hashchange", route);
  document.getElementById("schoolFilter").addEventListener("change", renderStats);
  document.getElementById("exportXls").addEventListener("click", exportXls);
  document.getElementById("clearData").addEventListener("click", clearData);
});
