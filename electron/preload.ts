import { contextBridge, ipcRenderer } from 'electron';
import type { ManagerApi } from '../src/shared/api';
const api:ManagerApi={invoke:(action,...args)=>ipcRenderer.invoke('manager',action,...args),onChanged:(callback)=>{const listener=()=>callback();ipcRenderer.on('db-changed',listener);return()=>ipcRenderer.removeListener('db-changed',listener)}};
contextBridge.exposeInMainWorld('skillManager',api);
