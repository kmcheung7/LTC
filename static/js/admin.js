/* 初始化：頁面載入後綁定事件 */
document.addEventListener("DOMContentLoaded", () => {
  // 篩選欄位
  document.getElementById("nameFilter")?.addEventListener("input", filterTable);
  document.getElementById("genderFilter")?.addEventListener("change", filterTable);
  document.getElementById("speciesFilter")?.addEventListener("change", filterTable);
  document.getElementById("expFilter")?.addEventListener("change", filterTable);

  // 重置按鈕
  document.getElementById("resetBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    resetFilters();
  });

  // 初始化顯示總記錄數
  updateRecordCount();
});

/* 更新總記錄數 */
function updateRecordCount() {
  const table = document.getElementById("recordsTable");
  const totalEl = document.getElementById("totalRecords");
  if (!table || !totalEl) return;

  const rows = Array.from(table.querySelectorAll("tbody tr"));
  const visibleCount = rows.filter((r) => r.style.display !== "none").length;
  totalEl.textContent = String(visibleCount);
}

/* 篩選表單 */
function filterTable() {
  const nameText = (document.getElementById("nameFilter")?.value || "")
    .trim()
    .toLowerCase();

  const genderValue = (document.getElementById("genderFilter")?.value || "").trim();
  const speciesValue = (document.getElementById("speciesFilter")?.value || "").trim();
  const expValue = String(document.getElementById("expFilter")?.value || "").trim();

  const table = document.getElementById("recordsTable");
  if (!table) return;

  const rows = Array.from(table.querySelectorAll("tbody tr"));

  rows.forEach((row) => {
    // 表單欄位順序
    const rowName = (row.cells[1]?.textContent || "").trim().toLowerCase();
    const rowGender = (row.cells[2]?.textContent || "").trim();
    const rowSpecies = (row.cells[3]?.textContent || "").trim();
    const rowExp = String(parseInt((row.cells[4]?.textContent || "").trim() || "0", 10));

    let show = true;

    if (nameText && !rowName.includes(nameText)) show = false;
    if (genderValue && rowGender !== genderValue) show = false;
    if (speciesValue && rowSpecies !== speciesValue) show = false;
    if (expValue && rowExp !== expValue) show = false;

    row.style.display = show ? "" : "none";
  });

  updateRecordCount();
}

/* 重置篩選（清空欄位）*/
function resetFilters() {
  ["nameFilter", "genderFilter", "speciesFilter", "expFilter"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const table = document.getElementById("recordsTable");
  if (!table) return;

  table.querySelectorAll("tbody tr").forEach((row) => (row.style.display = ""));
  updateRecordCount();
}