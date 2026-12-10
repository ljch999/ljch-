const API_BASE="https://ai-workflow-api-ftbj.onrender.com";const KEY="ai_workflow_openai_key";const TASKS="ai_workflow_tasks";const USER="ai_workflow_user";const toastEl=document.getElementById("toast");
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const toast=t=>{toastEl.textContent=t;toastEl.classList.add("show");setTimeout(()=>toastEl.classList.remove("show"),2200)};
function loadApiKey(){const el=document.getElementById("apiKey");if(el)el.value=localStorage.getItem(KEY)||""}
function saveApiKey(){const k=document.getElementById("apiKey").value.trim();if(!k)return toast("请输入 API Key");localStorage.setItem(KEY,k);toast("API Key 已保存")}
function clearApiKey(){localStorage.removeItem(KEY);document.getElementById("apiKey").value="";toast("API Key 已清除")}
function getTasks(){try{return JSON.parse(localStorage.getItem(TASKS)||"[]")}catch{return[]}}
function setTasks(v){localStorage.setItem(TASKS,JSON.stringify(v))}
function scrollToTask(){document.getElementById("tasks").scrollIntoView({behavior:"smooth"})}
function scrollToDashboard(){document.getElementById("dashboard").scrollIntoView({behavior:"smooth"});refreshDashboard()}
function fill(t){document.getElementById("task").value=t;scrollToTask()}
function analyzeTask(){
 const v=document.getElementById("task").value.trim(),k=localStorage.getItem(KEY)||"";
 if(!v)return toast("先输入任务需求");if(!k){toast("先输入并保存 OpenAI API Key");document.getElementById("apiKey").focus();return}
 const result=document.getElementById("result");result.innerHTML='<div class="analysis"><div class="eyebrow">AI ANALYSIS</div><h3>AI 正在执行…</h3><p class="muted">正在生成任务方案和报价。</p><div class="bar"><i></i></div></div>';
 fetch(API_BASE+"/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task:v,apiKey:k})}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"AI 请求失败");return d}).then(d=>{
  const task={id:Date.now(),input:v,type:d.type||"AI 任务",time:d.time||"待定",price:d.price||"待定",summary:d.summary||"",steps:d.steps||[],status:"已完成",createdAt:new Date().toLocaleString("zh-CN")};
  const list=getTasks();list.unshift(task);setTasks(list);renderResult(task);refreshDashboard();toast("任务已完成并保存")
 }).catch(e=>{result.innerHTML='<div class="empty"><div class="orb">!</div><h3>执行失败</h3><p>'+esc(e.message)+'</p></div>'})
}
function renderResult(d){const steps=(d.steps||[]).map(x=>"<li>"+esc(x)+"</li>").join("");document.getElementById("result").innerHTML='<div class="analysis"><div class="eyebrow">TASK COMPLETED</div><h3>'+esc(d.type)+'</h3><div class="stats"><div class="stat"><small>预估时间</small><b>'+esc(d.time)+'</b></div><div class="stat"><small>建议报价</small><b>'+esc(d.price)+'</b></div><div class="stat"><small>状态</small><b>'+esc(d.status)+'</b></div></div><p class="summary">'+esc(d.summary)+'</p><ol>'+steps+'</ol><button class="primary full" onclick="scrollToDashboard()">查看任务记录 →</button></div>'}
function refreshDashboard(){const a=getTasks();document.getElementById("mTasks").textContent=a.length;document.getElementById("mDone").textContent=a.filter(x=>x.status==="已完成").length;const nums=a.map(x=>{const m=String(x.price).match(/[0-9]+(?:\.[0-9]+)?/);return m?Number(m[0]):0});const total=nums.reduce((x,y)=>x+y,0);document.getElementById("mQuotes").textContent="£"+total.toFixed(0);document.getElementById("mRevenue").textContent="£"+total.toFixed(0);const box=document.getElementById("taskList");if(!a.length){box.innerHTML='<div class="empty small">还没有任务。</div>';return}box.innerHTML=a.slice(0,20).map(x=>'<div class="task-item"><div><b>'+esc(x.type)+'</b><p>'+esc(x.input)+'</p><small>'+esc(x.createdAt)+' · '+esc(x.time)+'</small></div><strong>'+esc(x.price)+'</strong></div>').join("")}
function clearTasks(){if(confirm("确定清空当前浏览器的任务记录？")){setTasks([]);refreshDashboard();toast("已清空")}}
function openLogin(){document.getElementById("loginModal").classList.add("show");const u=localStorage.getItem(USER)||"";document.getElementById("userName").value=u}
function closeLogin(){document.getElementById("loginModal").classList.remove("show")}
function login(){const n=document.getElementById("userName").value.trim();if(!n)return toast("请输入昵称");localStorage.setItem(USER,n);document.getElementById("loginBtn").textContent=n;closeLogin();toast("已进入工作台")}
function choosePlan(p){localStorage.setItem("ai_workflow_plan",p);toast(p+" 已选择；支付接口需要绑定你的支付账户后才能真实收款")}
function demo(){scrollToTask()}
loadApiKey();refreshDashboard();if(localStorage.getItem(USER))document.getElementById("loginBtn").textContent=localStorage.getItem(USER);