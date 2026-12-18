// One offer + one answer, no account or public matchmaking service.
(() => {
  'use strict';
  const prefix=type=>type==='offer'?'STAR70-O-':'STAR70-A-';
  async function encode({type,sdp}){
    const zip=typeof CompressionStream==='function';
    const raw=new Blob([sdp]);
    const bytes=await (zip?new Response(raw.stream().pipeThrough(new CompressionStream('deflate'))):raw).arrayBuffer();
    return prefix(type)+(zip?'Z':'R')+btoa(String.fromCharCode(...new Uint8Array(bytes)));
  }
  async function decode(input,type){
    const code=input.replace(/\s/g,''),p=prefix(type);
    if(!code.startsWith(p)||code.length>16000)throw Error('請貼上正確且完整的'+(type==='offer'?'邀請碼':'回覆碼')+'。');
    const raw=new Blob([Uint8Array.from(atob(code.slice(p.length+1)),c=>c.charCodeAt(0))]);
    const body=code[p.length]==='Z'?new Response(raw.stream().pipeThrough(new DecompressionStream('deflate'))):raw;
    const sdp=await body.text();
    if(sdp.length>24000||!sdp.startsWith('v=0')||!/^m=application /m.test(sdp)||/^m=(?!application )/m.test(sdp))throw Error('配對碼格式錯誤');
    return {type,sdp};
  }
  function connect(host,callbacks){
    const pc=new RTCPeerConnection({iceServers:[]});
    let dc,closed=false,timeout,grace;
    const close=()=>{
      closed=true;clearTimeout(timeout);clearTimeout(grace);
      dc?.close();pc.close();
    };
    function fail(reason){
      if(closed)return;
      close();callbacks.end(reason);
    }
    function wait(){
      if(dc?.readyState==='open')return;
      timeout=setTimeout(()=>fail('連線逾時，請確認兩支手機在同一個可互通的 Wi-Fi，並重新交換配對碼。'),65000);
    }
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='failed')fail('無法連線，請確認網路允許裝置互連。');
      clearTimeout(grace);
      if(pc.connectionState==='disconnected')grace=setTimeout(()=>fail('對方連線中斷。'),15000);
    };
    function attach(channel){
      if(dc||channel.label!=='astral70'){channel.close();return;}
      dc=channel;
      dc.onopen=()=>{if(!closed){clearTimeout(timeout);callbacks.ready();}};
      dc.onclose=()=>fail('對方已離開對戰。');
      dc.onerror=()=>fail('連線中斷。');
      dc.onmessage=e=>{
        if(closed)return;
        try{
          if(typeof e.data!=='string'||e.data.length>4096)throw Error();
          callbacks.message(JSON.parse(e.data));
        }catch{fail('無法讀取對方的指令。');}
      };
    }
    if(host)attach(pc.createDataChannel('astral70'));
    else pc.ondatachannel=e=>attach(e.channel);
    async function create(input){
      if(!host)await pc.setRemoteDescription(await decode(input,'offer'));
      await pc.setLocalDescription(await (host?pc.createOffer():pc.createAnswer()));
      if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
        const timer=setTimeout(resolve,4500);
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve();}};
      });
      if(closed)return;
      if(!pc.localDescription.sdp.includes('a=candidate:'))throw Error('請連接 Wi-Fi 後再試。');
      return encode(pc.localDescription);
    }
    async function accept(code){await pc.setRemoteDescription(await decode(code,'answer'));wait();}
    function send(msg){
      if(dc?.readyState!=='open')throw Error('尚未連線');
      dc.send(JSON.stringify(msg));
    }
    return {create,accept,send,close};
  }
  window.StarPeer={connect};
})();
