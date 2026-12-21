const defaultResources = [
  { id: 1, name: "Переговорная комната", type: "Помещение", description: "Комната для встреч и обсуждений." },
  { id: 2, name: "Проектор", type: "Оборудование", description: "Проектор для презентаций." },
  { id: 3, name: "Конференц-зал", type: "Помещение", description: "Большой зал для общих собраний." },
  { id: 4, name: "Ноутбук", type: "Оборудование", description: "Рабочий ноутбук для сотрудников." }
];

let resources = JSON.parse(localStorage.getItem("resources")) || defaultResources;
let bookings = JSON.parse(localStorage.getItem("bookings")) || [];
let nextResourceId = Math.max(0, ...resources.map(r => r.id)) + 1;
let nextBookingId = Math.max(0, ...bookings.map(b => b.id)) + 1;

const $ = id => document.getElementById(id);
const save = () => {
  localStorage.setItem("resources", JSON.stringify(resources));
  localStorage.setItem("bookings", JSON.stringify(bookings));
};

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPage(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el.id === page));
  document.querySelectorAll(".nav-btn").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  if (page === "booking") fillResourceSelect();
  renderAll();
}
document.querySelectorAll(".nav-btn").forEach(btn => btn.addEventListener("click", () => showPage(btn.dataset.page)));
document.querySelectorAll("[data-go]").forEach(btn => btn.addEventListener("click", () => showPage(btn.dataset.go)));

function fillResourceSelect() {
  $("resourceSelect").innerHTML = resources.map(r => `<option value="${r.id}">${escapeHtml(r.name)} (${escapeHtml(r.type)})</option>`).join("");
  if (!resources.length) $("resourceSelect").innerHTML = '<option value="">Нет доступных ресурсов</option>';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
}

function renderHome() {
  $("resourceCount").textContent = resources.length;
  $("bookingCount").textContent = bookings.length;
  $("todayDate").textContent = new Date().toLocaleDateString("ru-RU");
  $("resourceCards").innerHTML = resources.map(r => `
    <article class="resource-card">
      <div class="resource-symbol">${r.type === "Помещение" ? "⌂" : "▣"}</div>
      <h3>${escapeHtml(r.name)}</h3>
      <p>${escapeHtml(r.description || r.type)}</p>
      <button class="small-btn" onclick="bookResource(${r.id})">Забронировать</button>
    </article>`).join("") || '<p class="empty">Ресурсы пока не добавлены.</p>';
}
function bookResource(id) {
  showPage("booking");
  $("resourceSelect").value = id;
}
function renderBookings() {
  $("bookingTable").innerHTML = bookings.map(b => `
    <tr>
      <td>${escapeHtml(b.resourceName)}</td><td>${escapeHtml(b.date)}</td>
      <td>${escapeHtml(b.start)}–${escapeHtml(b.end)}</td><td>${escapeHtml(b.user)}</td>
      <td>${escapeHtml(b.purpose || "—")}</td>
      <td><button class="delete-btn" onclick="deleteBooking(${b.id})">Удалить</button></td>
    </tr>`).join("");
  $("emptyBookings").style.display = bookings.length ? "none" : "block";
}
function deleteBooking(id) {
  bookings = bookings.filter(b => b.id !== id);
  save(); renderAll(); notify("Бронирование удалено");
}
function renderResources() {
  $("resourceList").innerHTML = resources.map(r => `
    <div class="resource-list-item">
      <div><strong>${escapeHtml(r.name)}</strong><span>${escapeHtml(r.type)} · ${escapeHtml(r.description || "Без описания")}</span></div>
      <button class="delete-btn" onclick="deleteResource(${r.id})">Удалить</button>
    </div>`).join("") || '<p class="empty">Список ресурсов пуст.</p>';
}
function deleteResource(id) {
  if (bookings.some(b => b.resourceId === id)) {
    notify("Сначала удалите бронирования этого ресурса");
    return;
  }
  resources = resources.filter(r => r.id !== id);
  save(); renderAll(); fillResourceSelect(); notify("Ресурс удалён");
}
function renderAll() { renderHome(); renderBookings(); renderResources(); fillResourceSelect(); }

$("bookingForm").addEventListener("submit", event => {
  event.preventDefault();
  const resourceId = Number($("resourceSelect").value);
  const resource = resources.find(r => r.id === resourceId);
  const date = $("bookingDate").value;
  const start = $("startTime").value;
  const end = $("endTime").value;
  const user = $("userName").value.trim();
  if (!resource) return notify("Сначала добавьте ресурс");
  if (!date || !start || !end || !user) return notify("Заполните обязательные поля");
  if (end <= start) return notify("Время окончания должно быть позже начала");
  const conflict = bookings.some(b =>
    b.resourceId === resourceId && b.date === date && start < b.end && end > b.start
  );
  if (conflict) return notify("Это время уже занято. Выберите другое.");
  bookings.push({
    id: nextBookingId++, resourceId, resourceName: resource.name,
    date, start, end, user, purpose: $("purpose").value.trim()
  });
  save(); event.target.reset();
  $("startTime").value = "10:00"; $("endTime").value = "11:00";
  notify("Бронирование успешно создано");
  showPage("mine");
});

$("resourceForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("resourceName").value.trim();
  if (!name) return notify("Введите название ресурса");
  resources.push({
    id: nextResourceId++, name,
    type: $("resourceType").value,
    description: $("resourceDescription").value.trim()
  });
  save(); event.target.reset(); renderAll(); notify("Ресурс добавлен");
});

const today = new Date();
$("bookingDate").min = today.toISOString().slice(0, 10);
$("bookingDate").value = today.toISOString().slice(0, 10);
renderAll();
