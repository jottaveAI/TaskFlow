const KEY = "taskflow.kanban.v1";
const statuses = ["todo", "progress", "review", "done"];
const labels = {todo:"A fazer", progress:"Em andamento", review:"Em revisão", done:"Concluída"};
const viewNames = {tasks:"Tarefas", dashboard:"Painel", projects:"Projetos", calendar:"Calendário", settings:"Configurações"};

const seed = [
  {id:"1",title:"Sistema de Notificações ao Cliente",description:"Implementar lembretes automáticos por SMS e alertas por e-mail.",status:"todo",project:"Sistema de Pedidos para Restaurante"},
  {id:"2",title:"Suporte a Câmera Virtual em Reuniões",description:"Adicionar compatibilidade com câmera virtual e melhorar as chamadas.",status:"todo",project:"Sem projeto"},
  {id:"3",title:"Criar Interface do Painel",description:"Projetar e desenvolver a interface principal do painel.",status:"todo",project:"Sem projeto"},
  {id:"4",title:"Módulo de Reserva de Mesas",description:"Criar um sistema de reservas com disponibilidade e fluxo de agendamento.",status:"progress",project:"Sistema de Pedidos para Restaurante"},
  {id:"5",title:"Processamento de Pedidos Online",description:"Desenvolver um fluxo de gerenciamento de pedidos em tempo real.",status:"progress",project:"Sistema de Pedidos para Restaurante"},
  {id:"6",title:"Configurar Pipeline CI/CD",description:"Configurar testes, compilações e publicação automatizados.",status:"progress",project:"DevOps"},
  {id:"7",title:"Integração com Gateway de Pagamento",description:"Integrar pagamentos online seguros e acompanhamento de transações.",status:"review",project:"Sistema de Pedidos para Restaurante"},
  {id:"8",title:"Como o Temporizador Funciona",description:"Iniciar um temporizador cria uma linha do tempo da tarefa.",status:"review",project:"Sem projeto"},
  {id:"9",title:"Desenvolvimento do Painel da Cozinha",description:"Criar uma tela para exibir os pedidos recebidos na cozinha.",status:"done",project:"Sistema de Pedidos para Restaurante"},
  {id:"10",title:"Integração de Cardápio por QR Code",description:"Gerar cardápios por QR Code para cada mesa.",status:"done",project:"Sistema de Pedidos para Restaurante"},
  {id:"11",title:"Sistema de Gerenciamento de Cardápio",description:"Criar um painel administrativo para gerenciar itens do cardápio.",status:"done",project:"Sistema de Pedidos para Restaurante"}
];

let tasks = readTasks();
let activeFilter = "all";
let draggedId = null;
let editingId = null;
let currentView = "tasks";
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[char]));

function readTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return saved.map(task => ({
      ...task, project:task.project || "Sem projeto", dueDate:task.dueDate || ""
    }));
  } catch (error) {
    console.warn("Não foi possível ler as tarefas salvas.", error);
  }
  return seed.map(task => ({...task}));
}

function saveTasks() {
  try {
    localStorage.setItem(KEY, JSON.stringify(tasks));
  } catch (error) {
    alert("Não foi possível salvar as tarefas neste navegador.");
  }
}

function formatDate(value) {
  if (!value) return "Sem prazo";
  return new Date(value + "T12:00:00").toLocaleDateString("pt-BR");
}

function render() {
  const counts = Object.fromEntries(statuses.map(status => [
    status, tasks.filter(task => task.status === status).length
  ]));

  $("#todoCount").textContent = counts.todo;
  $("#progressCount").textContent = counts.progress;
  $("#reviewCount").textContent = counts.review;
  $("#doneCount").textContent = counts.done;
  $("#totalCount").textContent = `${tasks.length} tarefas`;
  $("#allFilterCount").textContent = tasks.length;

  const query = $("#searchInput").value.trim().toLowerCase();

  statuses.forEach(status => {
    const column = $(`[data-status="${status}"]`);
    const target = $("#" + status + "Cards");
    column.querySelector(".column-count").textContent = counts[status];

    let items = tasks.filter(task =>
      task.status === status &&
      (activeFilter === "all" || activeFilter === status) &&
      (!query || `${task.title} ${task.description} ${task.project}`.toLowerCase().includes(query))
    );

    const sort = $("#sortSelect").value;
    if (sort === "az") items.sort((a,b) => a.title.localeCompare(b.title,"pt-BR"));
    if (sort === "newest") items.sort((a,b) => Number(b.id)-Number(a.id));
    if (sort === "oldest") items.sort((a,b) => Number(a.id)-Number(b.id));
    if (sort === "due") items.sort((a,b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));

    target.innerHTML = items.length ? items.map(task => `
      <article class="task-card" draggable="true" data-id="${escapeHTML(task.id)}">
        <h4>${escapeHTML(task.title)}</h4>
        <p>${escapeHTML(task.description || "Nenhuma descrição adicionada.")}</p>
        <div class="task-meta">
          <span class="tag">${escapeHTML(task.project || "Sem projeto")}</span>
          <div class="card-actions">
            <button data-edit="${escapeHTML(task.id)}" title="Editar tarefa" aria-label="Editar tarefa">✎</button>
            <button data-delete="${escapeHTML(task.id)}" title="Excluir tarefa" aria-label="Excluir tarefa">×</button>
            <select data-move="${escapeHTML(task.id)}" aria-label="Mover tarefa">
              ${statuses.map(item => `<option value="${item}" ${item===task.status?"selected":""}>${labels[item]}</option>`).join("")}
            </select>
          </div>
        </div>
        ${task.dueDate ? `<small class="due-label">Prazo: ${formatDate(task.dueDate)}</small>` : ""}
      </article>
    `).join("") : '<div class="empty">Nenhuma tarefa por aqui</div>';
  });

  document.querySelectorAll(".filter").forEach(button =>
    button.classList.toggle("active", button.dataset.filter === activeFilter)
  );

  if (currentView !== "tasks") renderExtraView();
}

function openDialog(status = "todo", task = null) {
  editingId = task ? task.id : null;
  $("#dialogTitle").textContent = task ? "Editar tarefa" : "Criar tarefa";
  $("#taskTitle").value = task?.title || "";
  $("#taskDescription").value = task?.description || "";
  $("#taskProject").value = task?.project || "Projeto pessoal";
  $("#taskDueDate").value = task?.dueDate || "";
  $("#taskStatus").value = task?.status || status;
  $("#taskDialog").showModal();
  $("#taskTitle").focus();
}

function closeDialog() {
  $("#taskDialog").close();
  editingId = null;
}

function showView(view) {
  currentView = view;
  $("#tasksView").hidden = view !== "tasks";
  $("#extraView").hidden = view === "tasks";
  $("#crumbCurrent").textContent = viewNames[view];
  document.querySelectorAll("[data-view]").forEach(button =>
    button.classList.toggle("active", button.dataset.view === view)
  );
  if (view !== "tasks") renderExtraView();
}

function renderExtraView() {
  const host = $("#extraView");
  const counts = Object.fromEntries(statuses.map(status => [
    status, tasks.filter(task => task.status === status).length
  ]));

  if (currentView === "dashboard") {
    const recent = [...tasks].sort((a,b) => Number(b.id)-Number(a.id)).slice(0,6);
    host.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">VISÃO GERAL</p><h1>Painel</h1></div><button class="primary-btn" data-go="tasks">Ver tarefas</button></div>
      <div class="stats">
        <article class="stat-card"><div class="stat-top">Total de tarefas</div><strong>${tasks.length}</strong><small>Atividades cadastradas</small></article>
        ${statuses.map(status => `<article class="stat-card"><div class="stat-top">${labels[status]}</div><strong>${counts[status]}</strong><small>Atividades neste status</small></article>`).join("")}
      </div>
      <section class="board-panel"><div class="board-title"><div><h2>Atividades recentes</h2><p>Últimas tarefas adicionadas ao seu espaço.</p></div></div>
      ${recent.length ? recent.map(task => `<div class="view-row"><div><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.project)}</small></div><span class="status-pill ${task.status}">${labels[task.status]}</span></div>`).join("") : '<p class="empty">Nenhuma tarefa cadastrada.</p>'}</section>`;
  }

  if (currentView === "projects") {
    const groups = {};
    tasks.forEach(task => {
      const name = task.project || "Sem projeto";
      if (!groups[name]) groups[name] = [];
      groups[name].push(task);
    });
    host.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">ORGANIZAÇÃO</p><h1>Projetos</h1></div><button class="primary-btn" data-go="tasks">Gerenciar tarefas</button></div>
      <section class="board-panel"><div class="board-title"><div><h2>Seus projetos</h2><p>Projetos agrupados automaticamente pelas tarefas.</p></div><span class="total-pill">${Object.keys(groups).length} projetos</span></div>
      ${Object.entries(groups).map(([name,items]) => `
        <div class="project-card"><div><h3>${escapeHTML(name)}</h3><p>${items.length} tarefa(s) · ${items.filter(task=>task.status==="done").length} concluída(s)</p>
        <div class="progress-track"><span style="width:${items.length ? items.filter(task=>task.status==="done").length/items.length*100 : 0}%"></span></div></div>
        <button class="secondary-btn" data-project="${escapeHTML(name)}">Ver tarefas</button></div>
      `).join("") || '<p class="empty">Crie uma tarefa e informe o nome do projeto para ele aparecer aqui.</p>'}</section>`;
  }

  if (currentView === "calendar") {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const start = new Date(year, month, 1 - firstDay.getDay());
    const datedTasks = tasks.filter(task => task.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
    let days = "";

    for (let i=0; i<42; i++) {
      const date = new Date(start);
      date.setDate(start.getDate()+i);
      const iso = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
      const dayTasks = datedTasks.filter(task => task.dueDate === iso);
      days += `<div class="calendar-day ${date.getMonth()!==month?"muted":""} ${iso===new Date().toISOString().slice(0,10)?"today":""}">
        <b>${date.getDate()}</b>${dayTasks.slice(0,2).map(task=>`<small title="${escapeHTML(task.title)}">${escapeHTML(task.title)}</small>`).join("")}
        ${dayTasks.length>2?`<small>+${dayTasks.length-2} mais</small>`:""}</div>`;
    }

    host.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">PRAZOS E ENTREGAS</p><h1>Calendário</h1></div><button class="primary-btn" data-new-task>＋ Nova tarefa</button></div>
      <section class="board-panel">
        <div class="calendar-heading"><button class="secondary-btn" data-month="-1">‹</button><h2>${calendarMonth.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</h2><button class="secondary-btn" data-month="1">›</button></div>
        <div class="calendar-grid">${["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(day=>`<b class="calendar-weekday">${day}</b>`).join("")}${days}</div>
        <div class="board-title calendar-list-title"><div><h2>Tarefas com prazo</h2><p>Defina uma data ao criar ou editar uma tarefa.</p></div><span class="total-pill">${datedTasks.length} com prazo</span></div>
        ${datedTasks.map(task=>`<div class="view-row"><div><strong>${escapeHTML(task.title)}</strong><small>${escapeHTML(task.project)} · ${labels[task.status]}</small></div><time>${formatDate(task.dueDate)}</time></div>`).join("") || '<p class="empty">Nenhum prazo cadastrado.</p>'}
      </section>`;
  }

  if (currentView === "settings") {
    host.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">PREFERÊNCIAS</p><h1>Configurações</h1></div></div>
      <section class="board-panel settings-panel">
        <div class="setting-row"><div><strong>Exportar backup</strong><p>Baixe uma cópia das suas tarefas em formato JSON.</p></div><button class="secondary-btn" id="exportBtn">Exportar backup</button></div>
        <div class="setting-row"><div><strong>Importar backup</strong><p>Restaure tarefas de um arquivo JSON exportado pelo TaskFlow.</p></div><label class="secondary-btn file-button">Importar arquivo<input type="file" id="importFile" accept=".json,application/json" hidden></label></div>
        <div class="setting-row danger-row"><div><strong>Restaurar tarefas de exemplo</strong><p>Substitui suas tarefas atuais pelas tarefas iniciais.</p></div><button class="danger-btn" id="resetBtn">Restaurar exemplos</button></div>
        <p class="settings-note">As tarefas ficam salvas neste navegador. Exporte um backup para guardá-las antes de limpar os dados do navegador.</p>
      </section>`;
  }
}

$("#newTaskBtn").addEventListener("click", () => openDialog());
document.querySelectorAll("[data-add]").forEach(button =>
  button.addEventListener("click", () => openDialog(button.dataset.add))
);
$("#closeDialog").addEventListener("click", closeDialog);
$("#cancelDialog").addEventListener("click", closeDialog);

$("#taskForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = $("#taskTitle").value.trim();
  if (!title) return;

  const data = {
    title,
    description: $("#taskDescription").value.trim(),
    project: $("#taskProject").value.trim() || "Sem projeto",
    dueDate: $("#taskDueDate").value,
    status: $("#taskStatus").value
  };

  if (editingId !== null) {
    tasks = tasks.map(task => String(task.id) === String(editingId) ? {...task,...data} : task);
  } else {
    tasks.unshift({id:String(Date.now()),...data});
  }

  saveTasks();
  closeDialog();
  render();
});

$("#filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (button) {
    activeFilter = button.dataset.filter;
    render();
  }
});
$("#searchInput").addEventListener("input", render);
$("#sortSelect").addEventListener("change", render);

$("#board").addEventListener("click", event => {
  const edit = event.target.closest("[data-edit]");
  const remove = event.target.closest("[data-delete]");

  if (edit) {
    const task = tasks.find(item => String(item.id) === edit.dataset.edit);
    if (task) openDialog(task.status, task);
  }

  if (remove) {
    if (confirm("Deseja excluir esta tarefa?")) {
      tasks = tasks.filter(task => String(task.id) !== remove.dataset.delete);
      saveTasks();
      render();
    }
  }
});

$("#board").addEventListener("change", event => {
  const move = event.target.closest("[data-move]");
  if (move) {
    tasks = tasks.map(task => String(task.id) === move.dataset.move ? {...task,status:move.value} : task);
    saveTasks();
    render();
  }
});

$("#board").addEventListener("dragstart", event => {
  const card = event.target.closest(".task-card");
  if (!card) return;
  draggedId = card.dataset.id;
  card.classList.add("dragging");
  event.dataTransfer.setData("text/plain", draggedId);
});
$("#board").addEventListener("dragend", event => {
  event.target.closest(".task-card")?.classList.remove("dragging");
  draggedId = null;
});

document.querySelectorAll(".column").forEach(column => {
  column.addEventListener("dragover", event => {
    event.preventDefault();
    column.classList.add("drag-over");
  });
  column.addEventListener("dragleave", () => column.classList.remove("drag-over"));
  column.addEventListener("drop", event => {
    event.preventDefault();
    column.classList.remove("drag-over");
    const id = event.dataTransfer.getData("text/plain") || draggedId;
    if (!id) return;
    tasks = tasks.map(task => String(task.id) === id ? {...task,status:column.dataset.status} : task);
    saveTasks();
    render();
  });
});

document.querySelectorAll("[data-view]").forEach(button =>
  button.addEventListener("click", () => showView(button.dataset.view))
);

$("#notificationBtn").addEventListener("click", () => {
  const today = new Date().toISOString().slice(0,10);
  const pending = tasks.filter(task => task.status !== "done");
  const overdue = tasks.filter(task => task.dueDate && task.dueDate <= today && task.status !== "done");
  let message = `${pending.length} tarefa(s) ainda não concluída(s).`;
  if (overdue.length) message += `\n\n${overdue.length} com prazo para hoje ou vencido:\n${overdue.map(task=>`• ${task.title} (${formatDate(task.dueDate)})`).join("\n")}`;
  alert(message);
});

$("#extraView").addEventListener("click", event => {
  const go = event.target.closest("[data-go]");
  if (go) { showView(go.dataset.go); return; }

  if (event.target.closest("[data-new-task]")) {
    openDialog();
    return;
  }

  const project = event.target.closest("[data-project]");
  if (project) {
    showView("tasks");
    $("#searchInput").value = project.dataset.project;
    activeFilter = "all";
    render();
    return;
  }

  const monthButton = event.target.closest("[data-month]");
  if (monthButton) {
    calendarMonth.setMonth(calendarMonth.getMonth() + Number(monthButton.dataset.month));
    renderExtraView();
    return;
  }

  if (event.target.id === "exportBtn") {
    const blob = new Blob([JSON.stringify(tasks,null,2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "taskflow-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (event.target.id === "resetBtn" && confirm("Isso substituirá suas tarefas atuais pelos exemplos iniciais. Continuar?")) {
    tasks = seed.map(task => ({...task}));
    saveTasks();
    render();
  }
});

$("#extraView").addEventListener("change", async event => {
  if (event.target.id !== "importFile") return;
  const file = event.target.files[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());
    const valid = Array.isArray(imported) && imported.every(task =>
      task && typeof task.title === "string" && statuses.includes(task.status)
    );
    if (!valid) throw new Error("Arquivo inválido");

    tasks = imported.map(task => ({
      ...task,
      id: String(task.id ?? Date.now() + Math.random()),
      project: task.project || "Sem projeto",
      dueDate: task.dueDate || ""
    }));
    saveTasks();
    render();
    alert("Backup importado com sucesso.");
  } catch (error) {
    alert("Não foi possível importar. Selecione um backup JSON válido do TaskFlow.");
  }
  event.target.value = "";
});

render();