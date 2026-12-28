(() => {
  'use strict';
  const api = globalThis.chrome;
  const KEY = 'tipBotSettingsV2';
  const defaults = {stopped:false,confirmTips:true,numberTipEnabled:true,maxTip:0,limit:0,rateLimit:0,random:{enabled:false,min:1,max:100},guessGame:{enabled:false,target:0},regexTip:{enabled:false,broadcasterRules:false,publicChat:false,pattern:'',perMatch:1,rules:[]},buy:{enabled:false,limit:0,minPackage:-1,maxPackage:-1}};
  function integer(value, fallback, min=-1, strict=false) {
    if ((typeof value !== 'number' && typeof value !== 'string') || !/^-?\d+$/.test(String(value).trim()) || !Number.isSafeInteger(Number(value)) || Number(value)<min) {
      if (strict) throw new Error('Enter valid whole-number limits');
      return fallback;
    }
    return Number(value);
  }
  // Rules used to be regular expressions. Simple ones become the same phrase; anything else keeps its
  // text but is switched off, because as plain text it would mean something different.
  function fromRegex(pattern){
    const text=(typeof pattern==='string'?pattern:'').replace(/\\s[*+]?/g,' ');
    return {phrase:text,plain:!/[.*+?^${}()|[\]\\]/.test(text)};
  }
  function normalize(raw, strict=false) {
    const s=raw || {}, r=s.random||{}, g=s.guessGame||{}, x=s.regexTip||{}, b=s.buy||{};
    const n=(v,d,min=-1)=>integer(v,d,min,strict);
    const out={stopped:s.stopped===true,confirmTips:s.confirmTips!==false,numberTipEnabled:s.numberTipEnabled!==false,
      maxTip:n(s.maxTip,0),limit:n(s.limit,0),rateLimit:n(s.rateLimit,0),
      random:{enabled:r.enabled===true,min:n(r.min,1,0),max:n(r.max,100,0)},
      guessGame:{enabled:g.enabled===true,target:n(g.target,0,0)},
      regexTip:{enabled:x.enabled===true,broadcasterRules:x.broadcasterRules===true,publicChat:x.publicChat===true,pattern:typeof x.pattern==='string'?x.pattern:'',perMatch:n(x.perMatch,1,0)},
      buy:{enabled:b.enabled===true,limit:n(b.limit,0),minPackage:n(b.minPackage,-1),maxPackage:n(b.maxPackage,-1)}};
    if(strict&&out.random.enabled&&(out.random.min<1||out.random.max<out.random.min))throw new Error('Check random tip range');
    const rows=Array.isArray(x.rules)?x.rules:(x.pattern?[{pattern:x.pattern,perMatch:x.perMatch,enabled:true}]:[]);
    out.regexTip.rules=rows.map((r,index)=>{
      const old=typeof r?.phrase!=='string', {phrase,plain}=old?fromRegex(r?.pattern):{phrase:r.phrase,plain:true};
      const perMatch=integer(r?.perMatch,1,1,strict), enabled=r?.enabled===true, valid=plain&&!!phrase.trim();
      if(strict&&enabled&&!valid)throw new Error('Enter a phrase for rule '+(index+1));
      const rule={phrase,perMatch,enabled:enabled&&valid,ignoreCase:r?.ignoreCase===true};
      if(typeof r?.from==='string'&&/^\w+$/.test(r.from))rule.from=r.from;
      return rule;
    });
    // Legacy fields remain inert; the list is authoritative.
    out.regexTip.pattern='';out.regexTip.perMatch=1;
    return out;
  }
  // Rules a broadcaster adds by PM ("good boy equals 20"). `from` ties the rule to that broadcaster's room.
  const MAX_BROADCASTER_RULES=50;
  function phraseRule({phrase,tokens,from}={}){
    const text=typeof phrase==='string'?phrase.trim():'', room=typeof from==='string'?from.toLowerCase():'';
    if(!text||text.length>100||!/^\w+$/.test(room))throw new Error('Rule not understood');
    if(!['string','number'].includes(typeof tokens)||!/^[1-9]\d*$/.test(String(tokens))||!Number.isSafeInteger(Number(tokens)))
      throw new Error('Use a positive whole number of tokens');
    const perMatch=Number(tokens);
    const caps=[current.maxTip,current.limit,current.rateLimit].filter(value=>value!==-1);
    const ceiling=caps.length ? Math.min(...caps) : 100;
    if(ceiling===0)throw new Error('Set your spending limits first');
    if(perMatch>ceiling)throw new Error('Maximum broadcaster price is '+ceiling+' tokens');
    return {phrase:text.replace(/\s+/g,' '),perMatch,enabled:true,ignoreCase:true,from:room};
  }
  // Same phrase from the same broadcaster: change the amount only, so a rule the user switched off stays off.
  function mergeRule(rules,rule){
    const at=rules.findIndex(r=>r.from===rule.from&&r.phrase.toLowerCase()===rule.phrase.toLowerCase());
    if(at>=0)return rules.map((r,i)=>i===at?{...r,perMatch:rule.perMatch}:r);
    if(rules.filter(r=>r.from===rule.from).length>=MAX_BROADCASTER_RULES)throw new Error('Too many rules from this broadcaster');
    return [...rules,rule];
  }
  const disk=s=>({...s,confirmTips:true}); // Automatic spending must be re-armed after reload.
  const post=(type,payload)=>window.postMessage({source:'tip-bot-ui',type,payload},'*');
  let current=null, pending=null, queue=Promise.resolve();
  // Compare JSON-compatible values structurally, ignoring object key order but preserving array order.
  function same(a,b){
    if(a===b)return true;
    if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;
    if(Array.isArray(a)!==Array.isArray(b))return false;
    if(Array.isArray(a))return a.length===b.length&&a.every((v,i)=>same(v,b[i]));
    const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
  }
  // Pause button. This variable is the truth for this tab: every write and settings message carries it, so a
  // save already under way can't undo a stop. unsavedStop: ignore storage echoes until the stop is stored.
  let stopped=false, unsavedStop=false, stopPresses=0;
  const withStop=s=>({...s,stopped});
  function setStopped(value){
    const press=++stopPresses;
    if(value){stopped=unsavedStop=true;post('tips:stopped',true)} // Stop first, save second.
    const job=queue.catch(()=>{}).then(async()=>{
      await ready;
      if(value){if(!stopped)return;await write(current);unsavedStop=false;return}
      if(press!==stopPresses)return; // Pressed again since: the newer press decides.
      stopped=unsavedStop=false;
      try{await write(current)}catch(e){stopped=true;throw e}
      post('tips:stopped',stopped); // Still true if Stop was pressed meanwhile.
    });
    queue=job;return job;
  }
  async function write(s){const record=withStop(disk(s));pending=record;try{await api.storage.local.set({[KEY]:record});const result=await api.storage.local.get(KEY);if(!same(result[KEY],record))throw new Error('Settings could not be verified');current=record;return record}finally{pending=null}}
  async function load(){try{const result=await api.storage.local.get(KEY);if(result[KEY]){current=disk(normalize(result[KEY]));stopped=stopped||current.stopped;return current}let legacy;try{legacy=JSON.parse(localStorage.getItem('tipBotSettings')||'null')}catch{};const s=normalize(legacy||defaults);if(legacy){for(const k of ['maxTip','limit','rateLimit'])if(s[k]===-1)s[k]=0;if(s.buy.limit===-1)s.buy.limit=0;}return await write(s)}catch(e){throw e}}
  const ready=load(); ready.catch(()=>{});
  function hydrate(){ready.then(()=>post('settings:hydrate',withStop(current))).catch(e=>post('settings:error',String(e.message||e)))}
  window.addEventListener('message',e=>{if(e.source===window&&e.data?.source==='tip-bot-page'&&e.data.type==='settings:request')hydrate()});
  // The page reports an exact guess: save the guess-game number as cleared (0) so it can't win again.
  window.addEventListener('message',e=>{if(e.source!==window||e.data?.source!=='tip-bot-page'||e.data.type!=='guess:won')return;queue=queue.catch(()=>{}).then(async()=>{await ready;if(current?.guessGame?.target>0)await write({...current,guessGame:{...current.guessGame,target:0}})});queue.catch(()=>{})});
  // The user typed the next number on the page's card. As with rules, send back only that number.
  window.addEventListener('message',e=>{if(e.source!==window||e.data?.source!=='tip-bot-page'||e.data.type!=='guess:target')return;queue=queue.catch(()=>{}).then(async()=>{await ready;const target=e.data.payload;if(!Number.isSafeInteger(target)||target<1)throw new Error('Enter a whole number, 1 or higher');if(!current.guessGame.enabled)throw new Error('Guess game is off');await write({...current,guessGame:{...current.guessGame,target}});post('guess:saved',target)});queue.catch(err=>post('guess:error',String(err.message||err)))});
  // The page reports a rule PM. Send back only the rules: a full settings message would re-arm confirmations.
  window.addEventListener('message',e=>{if(e.source!==window||e.data?.source!=='tip-bot-page'||e.data.type!=='rule:add')return;queue=queue.catch(()=>{}).then(async()=>{await ready;const x=current.regexTip;if(!x.enabled||!x.broadcasterRules)throw new Error('Broadcaster rules are off');const rule=phraseRule(e.data.payload),rules=mergeRule(x.rules,rule);await write({...current,regexTip:{...x,rules}});post('rule:added',{rule,rules})});queue.catch(err=>post('rule:error',String(err.message||err)))});
  ready.then(hydrate).catch(hydrate);
  api.storage.onChanged.addListener((changes,area)=>{if(area!=='local'||!Object.hasOwn(changes,KEY))return;const next=changes[KEY].newValue;if(!next){current=disk(normalize(defaults));post('settings:hydrate',withStop(current));return}const s=disk(normalize(next));if(same(s,current)||same(s,pending))return;current=s;if(!unsavedStop)stopped=s.stopped;post('settings:hydrate',withStop(current))});
  globalThis.tipBotSettingsStore={normalize,mergeRule,setStopped,save(raw){const s=normalize(raw,true);const job=queue.catch(()=>{}).then(async()=>{await ready; // Write and verify before applying to the active page.
    await write(s);post('settings:update',withStop(s));return s;});queue=job;return job;},hydrate};
})();
