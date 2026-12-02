import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
const root=fileURLToPath(new URL('../dist',import.meta.url));
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.wasm':'application/wasm','.mp4':'video/mp4','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.wav':'audio/wav'};
const port=Number(process.env.PORT??3000);
const server=createServer(async (req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=resolve(root,'.'+path+(path.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+sep)){res.writeHead(404).end();return;}
    const entry=await stat(file);
    if(!entry.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Content-Length':entry.size});
    if(req.method==='HEAD'){res.end();return;}
    await pipeline(createReadStream(file),res);
  } catch {if(!res.headersSent)res.writeHead(404);res.end();}
});
server.listen(port,process.env.HOST??'127.0.0.1',()=>console.log('Wonderland Maker em http://'+server.address().address+':'+server.address().port));
