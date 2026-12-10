const toastEl=document.getElementById('toast');
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');setTimeout(()=>toastEl.classList.remove('show'),2200)}
function scrollToTask(){document.getElementById('tasks').scrollIntoView({behavior:'smooth'})}
function fill(t){document.getElementById('task').value=t}
function analyzeTask(){
 const v=document.getElementById('task').value.trim();
 if(!v){toast('先输入一个任务需求');return}
 const result=document.getElementById('result');
 result.innerHTML='<div class="analysis"><div class="eyebrow">AI ANALYSIS</div><h3>任务分析完成</h3><div class="stats"><div class="stat"><small>任务类型</small><b>商业服务</b></div><div class="stat"><small>预估时间</small><b>2–4 小时</b></div><div class="stat"><small>建议报价</small><b>£45–£80</b></div></div><div style="margin-top:22px;color:#9da8c0;font-size:13px">AI 判断：这是一个适合自动化处理的任务，可以拆分为需求分析、内容生成、质量检查和交付 4 个步骤。</div><div class="bar"><i></i></div><button class="primary full" onclick="toast(\'任务已进入 AI 工作队列\')">创建 AI 任务 →</button></div>';
}
function choosePlan(p){toast(p+' 套餐已选择，支付功能将在下一阶段接入')}
function openLogin(){toast('登录系统将在下一阶段接入')}
function demo(){toast('演示：输入任务后点击“让 AI 分析任务”')}
