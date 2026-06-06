// ─── DATA STRUCTURE (Phase 2 + Phase 7) ──────────────────────────────────────
let todos = [];
let nextId = 1;
let currentFilter = 'all';
let dragSrcIndex = null;

// ─── PHASE 6: LOCAL STORAGE ───────────────────────────────────────────────────
function save() {
  localStorage.setItem('dsa_todos', JSON.stringify(todos));
  localStorage.setItem('dsa_next_id', String(nextId));
}

function load() {
  try {
    const raw = localStorage.getItem('dsa_todos');
    const id = localStorage.getItem('dsa_next_id');

    if (raw) todos = JSON.parse(raw);
    if (id) nextId = parseInt(id);
  } catch (e) {
    todos = [];
  }
}

// ─── PHASE 1: ADD / DELETE ────────────────────────────────────────────────────
function addTask() {
  const title = document.getElementById('taskInput').value.trim();
  if (!title) {
    document.getElementById('taskInput').focus();
    return;
  }
  // Phase 2 object structure + Phase 7 extras
  const task = {
    id:        nextId++,
    title,
    priority:  document.getElementById('prioritySelect').value,
    category:  document.getElementById('categorySelect').value,
    dueDate:   document.getElementById('dateInput').value,
    completed: false
  };
  todos.push(task); // Phase 1: push()
  save();
  document.getElementById('taskInput').value = '';
  document.getElementById('dateInput').value = '';
  renderTasks();
}

function deleteTask(id) {
  const index = todos.findIndex(t => t.id === id); // Phase 3: search
  if (index !== -1) todos.splice(index, 1);         // Phase 1: splice()
  save();
  renderTasks();
}

function toggleComplete(id) {
  const task = todos.find(t => t.id === id);
  if (task) task.completed = !task.completed;
  save();
  renderTasks();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed); // Phase 3: filter
  save();
  renderTasks();
}

// ─── PHASE 2: EDIT ────────────────────────────────────────────────────────────
function startEdit(id) {
  const card    = document.getElementById('card-' + id);
  const task    = todos.find(t => t.id === id);
  const titleEl = card.querySelector('.task-title');
  titleEl.style.display = 'none';

  const inp = document.createElement('input');
  inp.className = 'edit-input';
  inp.value = task.title;
  inp.onkeydown = e => {
    if (e.key === 'Enter')  confirmEdit(id, inp.value);
    if (e.key === 'Escape') cancelEdit(id);
  };
  card.querySelector('.task-content').insertBefore(inp, titleEl);
  inp.focus();
  inp.select();

  const actionsEl = card.querySelector('.task-actions');
  actionsEl.innerHTML = `
    <button class="btn btn-sm"
      onclick="confirmEdit(${id}, document.getElementById('card-${id}').querySelector('.edit-input').value)">✓</button>
    <button class="btn btn-ghost btn-sm" onclick="cancelEdit(${id})">✕</button>
  `;
}

function confirmEdit(id, newTitle) {
  const title = newTitle.trim();
  if (title) {
    const task = todos.find(t => t.id === id);
    if (task) task.title = title;
    save();
  }
  renderTasks();
}

function cancelEdit(id) { renderTasks(); }

// ─── PHASE 3 + 5: FILTER + SEARCH ────────────────────────────────────────────
function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}

function getFilteredAndSorted() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const sort  = document.getElementById('sortSelect').value;

  // Phase 3: filtering
  let result = todos.filter(task => {
    if (currentFilter === 'pending' &&  task.completed) return false;
    if (currentFilter === 'done'    && !task.completed) return false;
    // Phase 5: string matching search
    if (query && !task.title.toLowerCase().includes(query) &&
                 !task.category.toLowerCase().includes(query)) return false;
    return true;
  });

  // Phase 4: sorting
  const priorityOrder = { High: 0, Medium: 1, Low: 2 };
  if (sort === 'priority') {
    result.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
  } else if (sort === 'date') {
    result.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  } else if (sort === 'alpha') {
    result.sort((a, b) => a.title.localeCompare(b.title));
  }

  return result;
}

// ─── RENDER ───────────────────────────────────────────────────────────────────
function renderTasks() {
  const list   = document.getElementById('taskList');
  const result = getFilteredAndSorted();

  // Update stats
  const total = todos.length;
  const done  = todos.filter(t => t.completed).length;
  const pend  = total - done;
  document.getElementById('totalCount').textContent = total;
  document.getElementById('doneCount').textContent  = done;
  document.getElementById('pendCount').textContent  = pend;
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressBar').style.width = pct + '%';

  if (result.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">◻</div>
        <p>${todos.length ? 'No tasks match your filter.' : 'No tasks yet. Add one above!'}</p>
      </div>`;
    return;
  }

  // Phase 1: traversal with forEach
  list.innerHTML = '';
  result.forEach((task) => {
    const realIdx = todos.indexOf(task);
    const today   = new Date().toISOString().split('T')[0];
    const overdue = task.dueDate && task.dueDate < today && !task.completed;

    const card = document.createElement('div');
    card.className = `task-card priority-${task.priority}${task.completed ? ' completed' : ''}`;
    card.id = 'card-' + task.id;
    card.draggable = true;
    card.dataset.realIdx = realIdx;

    // Phase 7: drag & drop
    card.addEventListener('dragstart', () => {
      dragSrcIndex = realIdx;
      setTimeout(() => card.classList.add('dragging'), 0);
    });
    card.addEventListener('dragend',  () => card.classList.remove('dragging'));
    card.addEventListener('dragover', e => { e.preventDefault(); card.classList.add('drag-over'); });
    card.addEventListener('dragleave',() => card.classList.remove('drag-over'));
    card.addEventListener('drop', e => {
      e.preventDefault();
      card.classList.remove('drag-over');
      if (dragSrcIndex !== null && dragSrcIndex !== realIdx) {
        const [moved] = todos.splice(dragSrcIndex, 1);
        todos.splice(realIdx, 0, moved);
        save();
        renderTasks();
      }
    });

    card.innerHTML = `
      <div class="drag-handle" title="Drag to reorder">⠿</div>
      <div class="checkbox${task.completed ? ' checked' : ''}" onclick="toggleComplete(${task.id})"></div>
      <div class="task-content">
        <div class="task-title">${escHtml(task.title)}</div>
        <div class="task-meta">
          <span class="tag tag-priority-${task.priority}">${task.priority}</span>
          <span class="tag tag-cat">${task.category}</span>
          ${task.dueDate
            ? `<span class="tag tag-date${overdue ? ' overdue' : ''}">${overdue ? '⚠ ' : ''}${task.dueDate}</span>`
            : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn btn-ghost btn-sm" onclick="startEdit(${task.id})" title="Edit">✎</button>
        <button class="btn btn-danger btn-sm" onclick="deleteTask(${task.id})" title="Delete">✕</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── PHASE 7: DARK / LIGHT THEME ─────────────────────────────────────────────
function toggleTheme() {
  document.body.classList.toggle('light');
  const btn = document.querySelector('.theme-toggle');
  btn.textContent = document.body.classList.contains('light') ? '☾' : '☀';
  localStorage.setItem('dsa_theme', document.body.classList.contains('light') ? 'light' : 'dark');
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
load();
if (localStorage.getItem('dsa_theme') === 'light') {
  document.body.classList.add('light');
  document.querySelector('.theme-toggle').textContent = '☾';
}
renderTasks();
