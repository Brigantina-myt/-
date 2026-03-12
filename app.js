const STORAGE_KEY = "aquacrm-data-v1";

const state = loadState();

const clientForm = document.querySelector("#clientForm");
const groupForm = document.querySelector("#groupForm");
const enrollmentForm = document.querySelector("#enrollmentForm");
const lessonForm = document.querySelector("#lessonForm");
const resetDataBtn = document.querySelector("#resetData");

const clientList = document.querySelector("#clientList");
const groupList = document.querySelector("#groupList");
const enrollmentList = document.querySelector("#enrollmentList");
const lessonTableBody = document.querySelector("#lessonTableBody");

const enrollClient = document.querySelector("#enrollClient");
const enrollGroup = document.querySelector("#enrollGroup");
const lessonClient = document.querySelector("#lessonClient");
const lessonGroup = document.querySelector("#lessonGroup");
const filterClient = document.querySelector("#filterClient");
const filterGroup = document.querySelector("#filterGroup");

const template = document.querySelector("#listItemTemplate");

document.querySelector("#lessonDate").valueAsDate = new Date();

clientForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#clientName").value.trim();
  const phone = document.querySelector("#clientPhone").value.trim();
  if (!name || !phone) return;

  state.clients.push({ id: uid(), name, phone });
  persistAndRender();
  clientForm.reset();
});

groupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#groupName").value.trim();
  const coach = document.querySelector("#coachName").value.trim();
  if (!name || !coach) return;

  state.groups.push({ id: uid(), name, coach });
  persistAndRender();
  groupForm.reset();
});

enrollmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const clientId = enrollClient.value;
  const groupId = enrollGroup.value;
  if (!clientId || !groupId) return;

  const duplicate = state.enrollments.some(
    (item) => item.clientId === clientId && item.groupId === groupId,
  );
  if (duplicate) {
    alert("Клиент уже записан в эту группу");
    return;
  }

  state.enrollments.push({ id: uid(), clientId, groupId });
  persistAndRender();
});

lessonForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const date = document.querySelector("#lessonDate").value;
  const clientId = lessonClient.value;
  const groupId = lessonGroup.value;
  const status = document.querySelector("#lessonStatus").value;
  if (!date || !clientId || !groupId || !status) return;

  state.lessons.push({ id: uid(), date, clientId, groupId, status });
  persistAndRender();
});

[filterClient, filterGroup].forEach((element) => {
  element.addEventListener("change", renderLessons);
});

resetDataBtn.addEventListener("click", () => {
  if (!confirm("Удалить все данные CRM?")) return;
  localStorage.removeItem(STORAGE_KEY);
  Object.assign(state, emptyState());
  renderAll();
});

function renderAll() {
  renderClients();
  renderGroups();
  renderSelectors();
  renderEnrollments();
  renderLessons();
}

function renderClients() {
  clientList.replaceChildren();
  state.clients.forEach((client) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector(".text").textContent = `${client.name} • ${client.phone}`;
    node.querySelector("button").addEventListener("click", () => {
      state.clients = state.clients.filter((item) => item.id !== client.id);
      state.enrollments = state.enrollments.filter(
        (item) => item.clientId !== client.id,
      );
      state.lessons = state.lessons.filter((item) => item.clientId !== client.id);
      persistAndRender();
    });
    clientList.append(node);
  });
}

function renderGroups() {
  groupList.replaceChildren();
  state.groups.forEach((group) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector(".text").textContent = `${group.name} • Тренер: ${group.coach}`;
    node.querySelector("button").addEventListener("click", () => {
      state.groups = state.groups.filter((item) => item.id !== group.id);
      state.enrollments = state.enrollments.filter(
        (item) => item.groupId !== group.id,
      );
      state.lessons = state.lessons.filter((item) => item.groupId !== group.id);
      persistAndRender();
    });
    groupList.append(node);
  });
}

function renderSelectors() {
  fillSelect(enrollClient, state.clients, "name");
  fillSelect(lessonClient, state.clients, "name");
  fillSelect(enrollGroup, state.groups, "name");
  fillSelect(lessonGroup, state.groups, "name");

  fillSelect(filterClient, state.clients, "name", "Все клиенты", "all");
  fillSelect(filterGroup, state.groups, "name", "Все группы", "all");
}

function renderEnrollments() {
  enrollmentList.replaceChildren();
  state.enrollments.forEach((item) => {
    const client = state.clients.find((x) => x.id === item.clientId);
    const group = state.groups.find((x) => x.id === item.groupId);
    if (!client || !group) return;

    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector(".text").textContent = `${client.name} → ${group.name}`;
    node.querySelector("button").addEventListener("click", () => {
      state.enrollments = state.enrollments.filter((x) => x.id !== item.id);
      persistAndRender();
    });
    enrollmentList.append(node);
  });
}

function renderLessons() {
  lessonTableBody.replaceChildren();
  const selectedClient = filterClient.value || "all";
  const selectedGroup = filterGroup.value || "all";

  const rows = [...state.lessons]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((item) =>
      (selectedClient === "all" || item.clientId === selectedClient) &&
      (selectedGroup === "all" || item.groupId === selectedGroup),
    );

  rows.forEach((item) => {
    const client = state.clients.find((x) => x.id === item.clientId);
    const group = state.groups.find((x) => x.id === item.groupId);
    if (!client || !group) return;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatDate(item.date)}</td>
      <td>${client.name}</td>
      <td>${group.name}</td>
      <td>${item.status}</td>
      <td><button class="danger" data-id="${item.id}">Удалить</button></td>
    `;

    tr.querySelector("button").addEventListener("click", () => {
      state.lessons = state.lessons.filter((x) => x.id !== item.id);
      persistAndRender();
    });

    lessonTableBody.append(tr);
  });
}

function fillSelect(element, items, labelKey, defaultLabel = "Выберите", defaultValue = "") {
  const previousValue = element.value;
  element.replaceChildren();

  const placeholder = new Option(defaultLabel, defaultValue);
  element.add(placeholder);

  items.forEach((item) => {
    element.add(new Option(item[labelKey], item.id));
  });

  const availableValues = [defaultValue, ...items.map((item) => item.id)];
  element.value = availableValues.includes(previousValue) ? previousValue : defaultValue;
}

function persistAndRender() {
  saveState(state);
  renderAll();
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return emptyState();

  try {
    const parsed = JSON.parse(raw);
    return {
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
    };
  } catch {
    return emptyState();
  }
}

function saveState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
}

function emptyState() {
  return { clients: [], groups: [], enrollments: [], lessons: [] };
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("ru-RU").format(new Date(dateString));
}

renderAll();
