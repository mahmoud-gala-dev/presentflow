const HOST='com.presentflow.route';
let last=0;
function allowed(url,base){try{const u=new URL(url),b=new URL(base);const p=b.pathname.replace(/\/$/,'');return ['http:','https:'].includes(u.protocol)&&u.origin===b.origin&&(!p||u.pathname===p||u.pathname.startsWith(p+'/'))}catch{return false}}
async function sync(){
 const settings=await chrome.storage.local.get(['enabled','base']);
 let tab;
 try{const tabs=await chrome.tabs.query({active:true,lastFocusedWindow:true});tab=tabs[0]}catch{}
 const url=settings.enabled&&allowed(tab?.url,settings.base)?tab.url:'';
 // Drop credentials; send only a configured site's URL, never page content.
 let clean='';if(url){const u=new URL(url);u.username='';u.password='';for(const k of [...u.searchParams.keys()])if(/token|secret|password|auth|session|key|code/i.test(k))u.searchParams.delete(k);clean=u.href}
 try{const result=await chrome.runtime.sendNativeMessage(HOST,{type:'route',url:clean});await chrome.storage.local.set({state:result?.ok?'Connected':'Desktop rejected message',lastSync:Date.now()})}catch(e){await chrome.storage.local.set({state:'Not connected: '+String(e.message).slice(0,160)})}
}
function event(){const now=Date.now();if(now-last<100){setTimeout(sync,150);return}last=now;sync()}
chrome.tabs.onActivated.addListener(event);chrome.tabs.onUpdated.addListener((id,change,tab)=>{if(tab.active&&(change.url||change.status==='complete'))event()});
chrome.windows.onFocusChanged.addListener(id=>{if(id!==chrome.windows.WINDOW_ID_NONE)event()});
chrome.runtime.onInstalled.addListener(()=>{chrome.alarms.create('sync',{periodInMinutes:.5});sync()});
chrome.runtime.onStartup.addListener(()=>{chrome.alarms.create('sync',{periodInMinutes:.5});sync()});
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='sync')sync()});
chrome.runtime.onMessage.addListener((m,_,respond)=>{if(m.type==='sync'){sync().then(()=>respond({ok:true}));return true}});
