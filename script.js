const KEY = "taskflow.kanban.v1";
const statuses = ["todo", "progress", "review", "done"];
const labels = {todo:"To Do", progress:"In Progress", review:"Review", done:"Done"};
const seed = [
  {id:"1",title:"Customer Notification System",description:"Implement automated SMS reminders and email alerts.",status:"todo",project:"Restaurant Ordering System"},
  {id:"2",title:"Virtual Webcam Support for Video Call Meetings",description:"Add virtual camera compatibility and improve call experience.",status:"todo",project:"No Project"},
  {id:"3",title:"Create Dashboard UI",description:"Design and build the main dashboard interface.",status:"todo",project:"No Project"},
  {id:"4",title:"Table Reservation Module",description:"Build a reservation system with availability and booking flow.",status:"progress",project:"Restaurant Ordering System"},
  {id:"5",title:"Online Order Processing",description:"Develop a real-time order management workflow.",status:"progress",project:"Restaurant Ordering System"},
  {id:"6",title:"Set Up CI/CD Pipeline",description:"Configure automated testing, builds and deployment.",status:"progress",project:"DevOps"},
  {id:"7",title:"Payment Gateway Integration",description:"Integrate secure online payments and transaction status.",status:"review",project:"Restaurant Ordering System"},
  {id:"8",title:"How the Timer Works",description:"Starting a timer creates a task timeline.",status:"review",project:"No Project"},
  {id:"9",title:"Kitchen Dashboard Development",description:"Create a kitchen display interface for incoming orders.",status:"done",project:"Restaurant Ordering System"},
  {id:"10",title:"QR Code Menu Integration",description:"Generate QR menus for each table.",status:"done",project:"Restaurant Ordering System"},
  {id:"11",title:"Menu Management System",description:"Create an admin panel to manage menu items.",status:"done",project:"Restaurant Ordering System"}
];
let tasks = readTasks(), activeFilter = "all", draggedId = null, editingId = null;
const $ = s => document.querySelector(s);
function readTasks(){try{const value=JSON.parse(localStorage.getItem(KEY));return Array.isArray(value)?value:seed.map(t=>({...t}));}catch{return seed.map(t=>({...t}));}}
function save(){localStorage.setItem(KEY,JSON.stringify(tasks));}
function esc(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
  const counts=Object.fromEntries(statuses.map(s=>[s,tasks.filter(t=>t.status===s).length]));
  $("#todoCount").textContent=counts.todo;$("#progressCount").textContent=counts.progress;$("#reviewCount").textContent=counts.review;$("#doneCount").textContent=counts.done;
  $("#totalCount").textContent=`${tasks.length} tasks`;$("#allFilterCount").textContent=tasks.length;
  const q=$("#searchInput").value.trim().toLowerCase();
  statuses.forEach(status=>{
    const col=$(`[data-status="${status}"]`), target=$("#"+status+"Cards");
    col.querySelector(".column-count").textContent=counts[status];
    let items=tasks.filter(t=>t.status===status && (activeFilter==="all"||activeFilter===status) && (!q||`${t.title} ${t.description} ${t.project}`.toLowerCase().includes(q)));
    const sort=$("#sortSelect").value;
    if(sort==="az")items.sort((a,b)=>a.title.localeCompare(b.title));
    if(sort==="newest")items.sort((a,b)=>Number(b.id)-Number(a.id));
    if(sort==="oldest")items.sort((a,b)=>Number(a.id)-Number(b.id));
    target.innerHTML=items.length?items.map(t=>`<article class="task-card" draggable="true" data-id="${esc(t.id)}"><h4>${esc(t.title)}</h4><p>${esc(t.description||"No description added.")}</p><div class="task-meta"><span class="tag">${esc(t.project||"No Project")}</span><div class="card-actions"><button data-edit="${esc(t.id)}" title="Edit task">✎</button><button data-delete="${esc(t.id)}" title="Delete task">×</button><select data-move="${esc(t.id)}" aria-label="Move task" title="Move task">${statuses.map(s=>`<option value="${s}" ${s===t.status?"selected":""}>${labels[s]}</option>`).join("")}</select></div></div></article>`).join(""):`<div class="empty">No tasks here yet</div>`;
  });
  document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===activeFilter));
}
function openDialog(status="todo",task=null){
  editingId=task?.id||null;$("#dialogTitle").textContent=task?"Edit task":"Create task";
  $("#taskTitle").value=task?.title||"";$("#taskDescription").value=task?.description||"";$("#taskStatus").value=task?.status||status;$("#taskForm").dataset.mode=task?"edit":"new";
  $("#taskDialog").showModal();$("#taskTitle").focus();
}
function closeDialog(){$("#taskDialog").close();editingId=null;}
$("#newTaskBtn").addEventListener("click",()=>openDialog());
document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>openDialog(b.dataset.add)));
$("#closeDialog").addEventListener("click",closeDialog);$("#cancelDialog").addEventListener("click",closeDialog);
$("#taskForm").addEventListener("submit",e=>{
  e.preventDefault();const title=$("#taskTitle").value.trim();if(!title)return;
  const data={title,description:$("#taskDescription").value.trim(),status:$("#taskStatus").value,project:"Personal Project"};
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
