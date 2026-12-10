const API_BASE="https://ai-workflow-api-ftbj.onrender.com";
const toastEl=document.getElementById('toast');
const API_KEY_STORAGE="ai_workflow_openai_key";
function loadApiKey(){const k=localStorage.getItem(API_KEY_STORAGE)||"";const el=document.getElementById("apiKey");if(el) el.value=k;}
function saveApiKey(){const el=document.getElementById("apiKey");const k=(el?.value||"").trim();if(!k){toast("请输入 API Key");return}localStorage.setItem(API_KEY_STORAGE,k);toast("API Key 已保存");}
function clearApiKey(){localStorage.removeItem(API_KEY_STORAGE);const el=document.getElementById("apiKey");if(el) el.value="";toast("API Key 已清除");}
loadApiKey();
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');setTimeout(()=>toastEl.classList.remove('show'),2200)}
function scrollToTask(){document.getElementById('tasks').scrollIntoView({behavior:'smooth'})}
function fill(t){document.getElementById('task').value=t}
async function analyzeTask(){
 const v=document.getElementById('task').value.trim();
 if(!v){toast('先输入一个任务需求');return}
 const apiKey=(localStorage.getItem(API_KEY_STORAGE)||"").trim();
 if(!apiKey){toast("先输入并保存 OpenAI API Key");document.getElementById("apiKey")?.focus();return}
 const result=document.getElementById('result');
 result.innerHTML='<div class="analysis"><div class="eyebrow">AI ANALYSIS</div><h3>AI 正在分析…</h3><p style="color:#7f8ba8">正在连接 AI 引擎并生成任务方案。</p><div class="bar"><i style="width:55%"></i></div></div>';
 try{
  const r=await fetch(API_BASE+'/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:v, apiKey:(localStorage.getItem(API_KEY_STORAGE)||"").trim()})});
  const data=await r.json();
  if(!r.ok) throw new Error(data.error||'AI 请求失败');
  const steps=(data.steps||[]).map((x,i)=>'<li>'+String(x).replaceAll('<','&lt;')+'</li>').join('');
  result.innerHTML='<div class="analysis"><div class="eyebrow">LIVE AI ANALYSIS</div><h3>任务分析完成</h3><div class="stats"><div class="stat"><small>任务类型</small><b>'+esc(data.type)+'</b></div><div class="stat"><small>预估时间</small><b>'+esc(data.time)+'</b></div><div class="stat"><small>建议报价</small><b>'+esc(data.price)+'</b></div></div><div style="margin-top:22px;color:#9da8c0;font-size:13px;line-height:1.7">'+esc(data.summary)+'</div><ol style="color:#9da8c0;font-size:13px;line-height:1.9;padding-left:20px">'+steps+'</ol><button class="primary full" onclick="toast('任务已进入 AI 工作队列')">创建 AI 任务 →</button></div>';
 }catch(e){
  result.innerHTML='<div class="empty"><div class="orb">!</div><h3>AI 暂时无法执行</h3><p>'+esc(e.message)+'</p></div>';
 }
}
function esc(v){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function choosePlan(p){toast(p+' 套餐已选择，支付功能将在下一阶段接入')}
function openLogin(){toast('登录系统将在下一阶段接入')}
function demo(){toast('输入任务后点击“让 AI 分析任务”，现在会调用真实 AI 接口')}