const KEY = "taskflow.kanban.v1";
const statuses = ["todo", "progress", "review", "done"];
const labels = {todo:"A fazer", progress:"Em andamento", review:"Em revisão", done:"Concluída"};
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
let tasks = readTasks(), activeFilter = "all", draggedId = null, editingId = null;
const $ = s => document.querySelector(s);
function readTasks(){try{const value=JSON.parse(localStorage.getItem(KEY));return Array.isArray(value)?value:seed.map(t=>({...t}));}catch{return seed.map(t=>({...t}));}}
function save(){localStorage.setItem(KEY,JSON.stringify(tasks));}
function esc(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
  const counts=Object.fromEntries(statuses.map(s=>[s,tasks.filter(t=>t.status===s).length]));
  $("#todoCount").textContent=counts.todo;$("#progressCount").textContent=counts.progress;$("#reviewCount").textContent=counts.review;$("#doneCount").textContent=counts.done;
  $("#totalCount").textContent=`${tasks.length} tarefas`;$("#allFilterCount").textContent=tasks.length;
  const q=$("#searchInput").value.trim().toLowerCase();
  statuses.forEach(status=>{
    const col=$(`[data-status="${status}"]`), target=$("#"+status+"Cards");
    col.querySelector(".column-count").textContent=counts[status];
    let items=tasks.filter(t=>t.status===status && (activeFilter==="all"||activeFilter===status) && (!q||`${t.title} ${t.description} ${t.project}`.toLowerCase().includes(q)));
    const sort=$("#sortSelect").value;
    if(sort==="az")items.sort((a,b)=>a.title.localeCompare(b.title,"pt-BR"));
    if(sort==="newest")items.sort((a,b)=>Number(b.id)-Number(a.id));
    if(sort==="oldest")items.sort((a,b)=>Number(a.id)-Number(b.id));
    target.innerHTML=items.length?items.map(t=>`<article class="task-card" draggable="true" data-id="${esc(t.id)}"><h4>${esc(t.title)}</h4><p>${esc(t.description||"Nenhuma descrição adicionada.")}</p><div class="task-meta"><span class="tag">${esc(t.project||"Sem projeto")}</span><div class="card-actions"><button data-edit="${esc(t.id)}" title="Editar tarefa">✎</button><button data-delete="${esc(t.id)}" title="Excluir tarefa">×</button><select data-move="${esc(t.id)}" aria-label="Mover tarefa" title="Mover tarefa">${statuses.map(s=>`<option value="${s}" ${s===t.status?"selected":""}>${labels[s]}</option>`).join("")}</select></div></div></article>`).join(""):`<div class="empty">Nenhuma tarefa por aqui</div>`;
  });
  document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeFilter));
}
function openDialog(status="todo",task=null){
  editingId=task?.id||null;$("#dialogTitle").textContent=task?"Editar tarefa":"Criar tarefa";
  $("#taskTitle").value=task?.title||"";$("#taskDescription").value=task?.description||"";$("#taskStatus").value=task?.status||status;$("#taskForm").dataset.mode=task?"edit":"new";
  $("#taskDialog").showModal();$("#taskTitle").focus();
}
function closeDialog(){$("#taskDialog").close();editingId=null;}
$("#newTaskBtn").addEventListener("click",()=>openDialog());
document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>openDialog(b.dataset.add)));
$("#closeDialog").addEventListener("click",closeDialog);$("#cancelDialog").addEventListener("click",closeDialog);
$("#taskForm").addEventListener("submit",e=>{
  e.preventDefault();const title=$("#taskTitle").value.trim();if(!title)return;
  const data={title,description:$("#taskDescription").value.trim(),status:$("#taskStatus").value,project:"Projeto pessoal"};
  if(editingId)tasks=tasks.map(t=>t.id===editingId?{...t,...data}:t);
  else tasks.unshift({id:String(Date.now()),...data});
  save();closeDialog();render();
});
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(b){activeFilter=b.dataset.filter;render();}});
$("#searchInput").addEventListener("input",render);$("#sortSelect").addEventListener("change",render);
$("#board").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
  if(edit){const task=tasks.find(t=>t.id===edit.dataset.edit);if(task)openDialog(task.status,task);}
  if(del){tasks=tasks.filter(t=>t.id!==del.dataset.delete);save();render();}
});
$("#board").addEventListener("change",e=>{
  const move=e.target.closest("[data-move]");if(move){tasks=tasks.map(t=>t.id===move.dataset.move?{...t,status:move.value}:t);save();render();}
});
$("#board").addEventListener("dragstart",e=>{const card=e.target.closest(".task-card");if(card){draggedId=card.dataset.id;card.classList.add("dragging");e.dataTransfer.setData("text/plain",draggedId);}});
$("#board").addEventListener("dragend",e=>{e.target.closest(".task-card")?.classList.remove("dragging");draggedId=null;});
document.querySelectorAll(".column").forEach(col=>{
  col.addEventListener("dragover",e=>{e.preventDefault();col.style.borderColor="#39d98a";});
  col.addEventListener("dragleave",()=>col.style.borderColor="");
  col.addEventListener("drop",e=>{e.preventDefault();col.style.borderColor="";const id=e.dataTransfer.getData("text/plain")||draggedId;if(id){tasks=tasks.map(t=>t.id===id?{...t,status:col.dataset.status}:t);save();render();}});
});
render();
