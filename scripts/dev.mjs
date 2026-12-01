import { spawn } from 'node:child_process';
import { createServer } from 'vite';
await import('./build.mjs');
const server = await createServer({server:{port:5173,strictPort:true}}); await server.listen();
const { default: electron } = await import('electron');
const child=spawn(electron,['.'],{stdio:'inherit',env:{...process.env,VITE_DEV_SERVER_URL:'http://localhost:5173'}});
child.on('exit',async(code)=>{await server.close();process.exit(code??0)});
