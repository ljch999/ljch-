import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";
import http from "http";

const app=express();
app.use(cors());
app.use(express.json({limit:"1mb"}));
const port=process.env.PORT||10000;
const apiKey=process.env.OPENAI_API_KEY;

app.get("/health",(_req,res)=>res.json({ok:true,service:"remote-assistance-signaling",ws:"/ws",aiConfigured:Boolean(apiKey)}));

// Consent-based pairing/signaling. No screen data is stored on the server.
const sessions=new Map();
const makeCode=()=>String(Math.floor(100000+Math.random()*900000));
const makeToken=()=>crypto.randomUUID();

app.post("/api/session/create",(_req,res)=>{
  let code; do{code=makeCode()}while(sessions.has(code));
  const token=makeToken(); sessions.set(code,{controller:null,target:null,authorized:false,createdAt:Date.now(),controllerToken:token,targetToken:null});
  res.json({code,token,expiresIn:600});
});

app.post("/api/session/revoke",(req,res)=>{
  const code=String(req.body?.code||""); const s=sessions.get(code);
  if(!s)return res.status(404).json({error:"会话不存在"});
  s.authorized=false; for(const ws of [s.controller,s.target]){try{ws?.send(JSON.stringify({type:"session_revoked"}));ws?.close()}catch{}}
  sessions.delete(code); res.json({ok:true});
});

const server=http.createServer(app);
const wss=new WebSocketServer({server,path:"/ws"});
const send=(ws,msg)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(msg))};

wss.on("connection",(ws,req)=>{
  const u=new URL(req.url,"http://localhost"); const code=u.searchParams.get("code"); const role=u.searchParams.get("role"); const token=u.searchParams.get("token");
  const s=sessions.get(code);
  if(!s||!["controller","target"].includes(role)){send(ws,{type:"error",error:"无效会话"});return ws.close()}
  if(role==="controller" && token!==s.controllerToken){send(ws,{type:"error",error:"控制端令牌无效"});return ws.close()}
  if(role==="target"){
    if(!s.targetToken)s.targetToken=makeToken();
    if(token!==s.targetToken){send(ws,{type:"error",error:"被控端令牌无效"});return ws.close()}
  }
  s[role]=ws; send(ws,{type:"paired",code,authorized:s.authorized});
  const other=role==="controller"?s.target:s.controller; send(other,{type:"peer_connected",role});
  ws.on("message",raw=>{
    let m; try{m=JSON.parse(raw.toString())}catch{return}
    if(m.type==="authorize" && role==="target"){
      s.authorized=true; send(s.controller,{type:"authorized"}); send(ws,{type:"authorized"}); return;
    }
    if(m.type==="revoke" && role==="target"){
      s.authorized=false; send(s.controller,{type:"session_revoked"}); send(ws,{type:"session_revoked"}); return;
    }
    if(["offer","answer","ice","input"].includes(m.type)){
      if(m.type==="input" && !s.authorized)return;
      send(other,{...m});
    }
  });
  ws.on("close",()=>{if(s[role]===ws)s[role]=null; const peer=role==="controller"?s.target:s.controller; send(peer,{type:"peer_disconnected"}); if(!s.controller&&!s.target)sessions.delete(code)});
});

app.post("/api/employee",async(req,res)=>{const employee=String(req.body?.employee||"").trim(),task=String(req.body?.task||"").trim(),requestKey=String(req.body?.apiKey||"").trim(),effectiveKey=requestKey||apiKey;if(!task)return res.status(400).json({error:"请输入工作要求"});if(!effectiveKey)return res.status(503).json({error:"请先在网站输入并保存 OpenAI API Key"});
const roles={sales:"销售员：负责客户需求分析、报价、成交策略和跟进话术。",support:"客服员：负责客户问题、工单整理、标准回复和服务总结。",marketing:"营销员：负责营销策略、广告文案、内容计划和推广执行。",analyst:"分析师：负责资料整理、业务数据分析、结论和管理建议。",hr:"招聘员：负责岗位分析、候选人筛选标准、面试方案和候选人摘要。",developer:"开发员：负责需求拆解、技术方案、代码说明和测试计划。"};
try{const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+effectiveKey},body:JSON.stringify({model:"gpt-5-mini",input:[{role:"system",content:[{type:"input_text",text:"你是一名企业AI员工。你的任务不是闲聊，而是把老板交代的工作拆解并给出可直接使用的结果。员工角色："+(roles[employee]||roles.analyst)+" 返回严格JSON，字段必须为 summary、steps（4个具体执行步骤）、output。output 要尽可能给出可直接复制使用的成果，不要只说建议。不要声称你完成了现实世界中无法实际执行的操作。"}]},{role:"user",content:[{type:"input_text",text:task}]}],text:{format:{type:"json_object"}}})});const d=await r.json();if(!r.ok)return res.status(502).json({error:d?.error?.message||"AI请求失败"});const text=d.output_text||d.output?.flatMap(x=>x.content||[]).find(x=>x.type==="output_text")?.text;if(!text)throw Error("AI没有返回结果");res.json(JSON.parse(text))}catch(e){res.status(500).json({error:e.message||"AI员工执行失败"})}});

server.listen(port,"0.0.0.0",()=>console.log("Remote Assistance API listening on "+port));
