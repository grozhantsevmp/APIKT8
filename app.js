const STORAGE_KEY = "kanban-board-state-v1";
const columnsOrder = ["todo", "inprogress", "done"];

const boardState = loadState();
const board = document.getElementById("board");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");

renderBoard();
initDnD();
initTaskCreation();

function loadState() {
  const fallback = {
    todo: [
      { id: makeId(), text: "Собрать требования" },
      { id: makeId(), text: "Подготовить макет доски" }
    ],
    inprogress: [{ id: makeId(), text: "Реализовать drag & drop" }],
    done: [{ id: makeId(), text: "Создать структуру проекта" }]
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    const hasValidColumns = columnsOrder.every((col) => Array.isArray(parsed[col]));
    if (!hasValidColumns) return fallback;

    return parsed;
  } catch {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boardState));
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function renderBoard() {
  columnsOrder.forEach((columnKey) => {
    const zone = board.querySelector(`[data-dropzone="${columnKey}"]`);
    if (!zone) return;

    zone.innerHTML = "";
    boardState[columnKey].forEach((task) => {
      zone.append(createCard(task));
    });
  });
}

function createCard(task) {
  const card = document.createElement("article");
  card.className = "card";
  card.draggable = true;
  card.dataset.taskId = task.id;
  card.textContent = task.text;
  return card;
}

function initDnD() {
  board.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".card");
    if (!card) return;

    card.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", card.dataset.taskId);
  });

  board.addEventListener("dragend", (event) => {
    const card = event.target.closest(".card");
    if (card) card.classList.remove("dragging");
    clearDropHighlights();
  });

  board.querySelectorAll(".cards").forEach((zone) => {
    zone.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", () => {
      zone.classList.remove("drag-over");
    });

    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      const taskId = event.dataTransfer.getData("text/plain");
      const targetColumn = zone.dataset.dropzone;
      moveTask(taskId, targetColumn);
      clearDropHighlights();
    });
  });
}

function clearDropHighlights() {
  board.querySelectorAll(".cards.drag-over").forEach((zone) => {
    zone.classList.remove("drag-over");
  });
}

function moveTask(taskId, targetColumn) {
  let movedTask = null;

  for (const column of columnsOrder) {
    const currentIndex = boardState[column].findIndex((task) => task.id === taskId);
    if (currentIndex !== -1) {
      movedTask = boardState[column][currentIndex];
      boardState[column].splice(currentIndex, 1);
      break;
    }
  }

  if (!movedTask || !columnsOrder.includes(targetColumn)) return;

  boardState[targetColumn].push(movedTask);
  saveState();
  renderBoard();
}

function initTaskCreation() {
  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    boardState.todo.push({
      id: makeId(),
      text
    });

    saveState();
    renderBoard();
    taskInput.value = "";
    taskInput.focus();
  });
}
