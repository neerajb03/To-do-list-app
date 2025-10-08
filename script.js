// Changed key names to be slightly less "tutorial v2"
const LS_KEY = 'taskaroo_data';
const THEME_KEY = 'taskaroo_theme';
let todos = [];
let dragSrcEl = null;
let selectedDate = null; // for calendar filtering

// Changed helper function name from 'el' to 'get'
const get = id => document.getElementById(id);
const newTodoInput = get('newTodo');
const addBtn = get('addBtn');
const todoList = get('todoList');
const emptyMsg = get('emptyMsg');
const themeToggle = get('themeToggle');

// ---------------------- THEME ----------------------
function setTheme(mode) {
  document.body.dataset.theme = mode;
  localStorage.setItem(THEME_KEY, mode);
  // Changed emoji from '🌞' to '💡' for light mode
  themeToggle.textContent = mode === 'dark' ? '🌙' : '💡'; 
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') setTheme(saved);
  else setTheme('dark');
}

themeToggle.addEventListener('click', () => {
  const current = document.body.dataset.theme;
  setTheme(current === 'dark' ? 'light' : 'dark');
});

// ---------------------- TODOS ----------------------
function uuid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function load() {
  try { todos = JSON.parse(localStorage.getItem(LS_KEY)) || []; }
  catch { todos = []; }
}

function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(todos));
}

function render() {
  todoList.innerHTML = '';

  // Filter tasks if a date is selected
  let visibleTodos = todos;
  if (selectedDate) {
    visibleTodos = todos.filter(t => t.date === selectedDate);
  }

  emptyMsg.style.display = visibleTodos.length === 0 ? 'block' : 'none';

  visibleTodos.forEach(t => {
    const li = document.createElement('li');
    li.className = 'todo';
    li.draggable = true;
    li.dataset.id = t.id;

    li.addEventListener('dragstart', handleDragStart);
    li.addEventListener('dragover', handleDragOver);
    li.addEventListener('drop', handleDrop);
    li.addEventListener('dragend', handleDragEnd);

    const left = document.createElement('div');
    left.className = 'left';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!t.done;
    cb.addEventListener('change', () => toggleDone(t.id));

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = t.text;
    if (t.done) title.classList.add('completed');
    title.addEventListener('dblclick', () => startEdit(t.id, title));

    left.appendChild(cb);
    left.appendChild(title);

    const actions = document.createElement('div');
    actions.className = 'actions';

    const dateSpan = document.createElement('span');
    if (t.date) {
      dateSpan.textContent = `📅 ${t.date}`;
      dateSpan.style.fontSize = '12px';
      dateSpan.style.opacity = '0.7';
      dateSpan.style.marginRight = '10px';
    }

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-icon';
    editBtn.textContent = '✏️';
    editBtn.addEventListener('click', () => startEdit(t.id, title));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-icon danger';
    delBtn.textContent = '🗑️';
    delBtn.addEventListener('click', () => deleteTodo(t.id));

    actions.appendChild(dateSpan);
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(actions);
    todoList.appendChild(li);
  });
}

function addTodo(text) {
  const trimmed = text.trim();
  const date = get('todoDate').value || null;
  if (!trimmed) return;
  todos.unshift({ id: uuid(), text: trimmed, done: false, date });
  save();
  render();
  renderCalendar();
  get('todoDate').value = '';
  newTodoInput.value = '';
  newTodoInput.focus();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  save();
  render();
  renderCalendar();
}

function toggleDone(id) {
  todos = todos.map(t => t.id === id ? { ...t, done: !t.done } : t);
  save();
  render();
  renderCalendar();
}

function startEdit(id, titleEl) {
  const t = todos.find(x => x.id === id);
  if (!t) return;
  const input = document.createElement('input');
  input.type = 'text';
  input.value = t.text;
  input.className = 'new-todo';
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  function finish(val) {
    if (val.trim() === '') { deleteTodo(id); return; }
    todos = todos.map(x => x.id === id ? { ...x, text: val.trim() } : x);
    save();
    render();
    renderCalendar();
  }

  input.addEventListener('blur', () => finish(input.value));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') input.blur();
    else if (e.key === 'Escape') render();
  });
}

function clearCompleted() {
  todos = todos.filter(t => !t.done);
  save();
  render();
  renderCalendar();
}

function clearAll() {
  if (!confirm('Are you sure you want to clear all tasks?')) return;
  todos = [];
  save();
  render();
  renderCalendar();
}

// ---------------------- DRAG & DROP ----------------------
function handleDragStart(e) {
  this.classList.add('dragging');
  dragSrcEl = this;
  e.dataTransfer.effectAllowed = 'move';
}
function handleDragOver(e) {
  e.preventDefault();
  const target = e.currentTarget;
  if (target === dragSrcEl) return;
  const rect = target.getBoundingClientRect();
  const after = (e.clientY - rect.top) > rect.height / 2;
  const srcId = dragSrcEl.dataset.id;
  const dstId = target.dataset.id;
  const srcIdx = todos.findIndex(t => t.id === srcId);
  const dstIdx = todos.findIndex(t => t.id === dstId);
  const item = todos.splice(srcIdx, 1)[0];
  let insertAt = dstIdx + (after ? 1 : 0);
  if (srcIdx < dstIdx) insertAt--;
  todos.splice(insertAt, 0, item);
  save();
  render();
  renderCalendar();
}
function handleDrop() {}
function handleDragEnd() {
  this.classList.remove('dragging');
}

// ---------------------- CALENDAR ----------------------
function renderCalendar() {
  const calendar = get('calendar');
  if (!calendar) return;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDay = firstDay.getDay();

  calendar.innerHTML = '';

  // Fill blanks before first day
  for (let i = 0; i < startDay; i++) {
    const blank = document.createElement('div');
    calendar.appendChild(blank);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const day = document.createElement('div');
    day.className = 'calendar-day';
    day.textContent = d;

    const fullDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hasTask = todos.some(t => t.date === fullDate);
    if (hasTask) day.classList.add('has-task');

    if (
      d === now.getDate() &&
      month === now.getMonth() &&
      year === now.getFullYear()
    ) {
      day.classList.add('today');
    }

    if (fullDate === selectedDate) {
        day.classList.add('selected');}

    day.addEventListener('click', () => {
      selectedDate = fullDate === selectedDate ? null : fullDate;
      render();
      renderCalendar();
    });

    calendar.appendChild(day);
  }
}

// ---------------------- EVENTS ----------------------
addBtn.addEventListener('click', () => addTodo(newTodoInput.value));
newTodoInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addTodo(newTodoInput.value);
});

get('clearCompleted').addEventListener('click', clearCompleted);
get('clearAll').addEventListener('click', clearAll);

load();
loadTheme();
render();
renderCalendar();