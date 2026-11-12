// No identity or token is broadcast; listeners discard transient account-bound state.
export function notifySessionChange(){
 window.dispatchEvent(new Event('weavelink-session-changed'));
 // Optional cross-tab coordination must never prevent successful auth navigation.
 try{
  if(typeof BroadcastChannel!=='undefined'){
   const channel=new BroadcastChannel('weavelink-session');
   try{channel.postMessage('changed');}finally{channel.close();}
  }
 }catch{}
}
