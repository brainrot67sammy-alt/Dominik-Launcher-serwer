const http = require("http");
const WebSocket = require("ws");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 10000;
const server = http.createServer((req,res) => {
  if (req.url === "/health") { res.writeHead(200, {"content-type":"application/json"}); return res.end(JSON.stringify({ok:true,service:"Block World multiplayer"})); }
  res.writeHead(200, {"content-type":"text/plain; charset=utf-8"});
  res.end("Block World 3D multiplayer server is running.\\n");
});
const wss = new WebSocket.Server({server});
const players = new Map();
const colors = [0x4ade80,0x60a5fa,0xf472b6,0xfacc15,0xc084fc,0xfb923c];
function broadcast() {
  const snapshot = [...players.values()];
  for (const [id,p] of players) {
    if (p.ws.readyState === WebSocket.OPEN) p.ws.send(JSON.stringify({type:"snapshot",selfId:id,players:snapshot.map(({ws,...safe})=>safe)}));
  }
}
wss.on("connection", ws => {
  const id = randomUUID();
  let joined = false;
  ws.on("message", raw => {
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type === "join" && !joined) {
      joined = true;
      players.set(id,{id,ws,name:String(msg.name || "Gracz").slice(0,20),x:8,y:30,z:8,yaw:0,color:colors[players.size % colors.length]});
      broadcast(); return;
    }
    if (msg.type === "move" && joined) {
      const p=players.get(id); if (!p) return;
      for (const k of ["x","y","z","yaw"]) { const v=Number(msg[k]); if (Number.isFinite(v) && Math.abs(v)<100000) p[k]=v; }
      broadcast();
    }
  });
  ws.on("close",()=>{ if(joined) { players.delete(id); broadcast(); } });
  ws.on("error",()=>{ if(joined) { players.delete(id); broadcast(); } });
});
server.listen(PORT,"0.0.0.0",()=>console.log(`Block World multiplayer listening on ${PORT}`));
