import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../src/components/settings-store.js', import.meta.url), 'utf8');
const key = 'tipBotSettingsV2';
const reverseKeys = value => Array.isArray(value) ? value.map(reverseKeys)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).reverse().map(k => [k, reverseKeys(value[k])])) : value;

function boot(db = {}, legacy = null) {
  const posts = [], listeners = [];
  const controls = {fault:null};
  const context = vm.createContext({
    chrome:{storage:{local:{
      async get(k) { return {[k]:reverseKeys(structuredClone(db[k]))}; },
      async set(record) {
        Object.assign(db, structuredClone(record));
        if (controls.fault === 'changed') db[key].maxTip = 999;
        if (controls.fault === 'missing') delete db[key];
        if (controls.fault === 'order') db[key].regexTip.rules.reverse();
      },
    },onChanged:{addListener(){}}}},
    localStorage:{getItem(){return legacy ? JSON.stringify(legacy) : null}},
    window:{postMessage(event){posts.push(event)}, addEventListener(type, fn){listeners.push(fn)}}
  });
  vm.runInContext(code, context);
  const fromPage = data => listeners.forEach(fn => fn({source:context.window, data}));
  return {store:context.tipBotSettingsStore, db, posts, controls, fromPage};
}

const tick = () => new Promise(resolve => setImmediate(resolve));

test('safe defaults, persistence, key ordering and confirmation re-arming', async () => {
  const first = boot();
  await tick();
  assert.equal(first.db[key].maxTip, 0);
  assert.equal(first.db[key].regexTip.broadcasterRules, false);
  assert.equal(first.db[key].regexTip.publicChat, false);
  const saved = first.store.normalize({});
  Object.assign(saved,{maxTip:25,limit:200,rateLimit:50,confirmTips:false});
  saved.regexTip.rules = [{phrase:'one',enabled:true,perMatch:2,ignoreCase:true}];
  await first.store.save(saved);
  const reloaded = boot(first.db);
  await tick();
  assert.equal(reloaded.posts.at(-1).payload.maxTip,25);
  assert.equal(reloaded.posts.at(-1).payload.rateLimit,50);
  assert.equal(reloaded.posts.at(-1).payload.confirmTips,true);
  assert.equal(reloaded.posts.at(-1).payload.regexTip.rules[0].phrase,'one');
});

test('legacy migration and invalid settings', async () => {
  const app = boot({}, {maxTip:20,limit:-1,rateLimit:40,regexTip:{enabled:true,pattern:'hello',perMatch:3}});
  await tick();
  assert.equal(app.db[key].limit,0);
  assert.equal(app.db[key].regexTip.rules[0].phrase,'hello');
  const edited = app.store.normalize(app.db[key]);
  edited.maxTip = '';
  assert.throws(() => app.store.save(edited));
  edited.maxTip = 20;
  edited.regexTip.rules[0].phrase = ' ';
  assert.throws(() => app.store.save(edited));
});

test('real verification failures are rejected, including changed rule order', async () => {
  const app = boot();
  await tick();
  const saved = app.store.normalize({});
  saved.maxTip = 25;
  saved.regexTip.rules = [
    {phrase:'one',enabled:true,perMatch:2,ignoreCase:true},
    {phrase:'two',enabled:true,perMatch:3,ignoreCase:false}
  ];
  await app.store.save(saved);
  for (const fault of ['changed','missing','order']) {
    app.controls.fault = fault;
    await assert.rejects(app.store.save(saved), /Settings could not be verified/);
  }
  assert.equal(app.posts.filter(x=>x.type==='settings:update').length,1);
  app.controls.fault = null;
  await app.store.save(saved);
  assert.equal(app.posts.filter(x=>x.type==='settings:update').length,2);
});

test('an exact guess clears and saves the guess-game number', async () => {
  const app = boot();
  await tick();
  const s = app.store.normalize({maxTip:10,limit:10,rateLimit:10,guessGame:{enabled:true,target:42}});
  await app.store.save(s);
  assert.equal(app.db[key].guessGame.target, 42);
  app.fromPage({source:'tip-bot-page', type:'guess:won'});
  await tick(); await tick();
  assert.equal(app.db[key].guessGame.target, 0);
  assert.equal(app.db[key].guessGame.enabled, true);
  assert.equal(app.db[key].maxTip, 10);
  app.fromPage({source:'someone-else', type:'guess:won'}); // ignored
});

test('a broadcaster rule is saved literally, tied to the room, and updated in place', async () => {
  const app = boot();
  await tick();
  const add = async (phrase, tokens, from='Alice') => {
    app.fromPage({source:'tip-bot-page', type:'rule:add', payload:{phrase,tokens,from}});
    await tick(); await tick();
    return app.posts.at(-1);
  };
  const rules = () => app.db[key].regexTip.rules;

  assert.equal((await add('good boy','20')).type, 'rule:error'); // off by default
  assert.equal(rules().length, 0);

  const own = {phrase:'mine',enabled:true,perMatch:2,ignoreCase:true};
  await app.store.save(app.store.normalize({maxTip:30,limit:100,rateLimit:50,regexTip:{enabled:true,broadcasterRules:true,rules:[own]}}));
  const reply = await add('good  boy','20');
  assert.equal(reply.type, 'rule:added');
  assert.equal(rules().length, 2);
  assert.equal(rules()[0].phrase, 'mine');
  assert.equal(rules()[1].from, 'alice');
  assert.equal(rules()[1].perMatch, 20);
  assert.equal(rules()[1].phrase, 'good boy');

  // Same phrase changes the amount, and does not undo the user's off switch.
  const edited = app.store.normalize(app.db[key]);
  edited.regexTip.rules[1].enabled = false;
  await app.store.save(edited);
  await add('Good boy','30');
  assert.equal(rules().length, 2);
  assert.equal(rules()[1].perMatch, 30);
  assert.equal(rules()[1].enabled, false);

  await add('.*','5');
  assert.equal(rules()[2].phrase, '.*');
  await add('good boy','7','bob');
  assert.equal(rules().length, 4);

  for (const bad of ['0','99999999999999999999']) assert.equal((await add('x',bad)).type, 'rule:error');
  assert.equal(rules().length, 4);
  assert.equal(app.db[key].maxTip, 30);
  for(const tokens of ['31','0','-1','5.5','5e2','05','5 tk','',null]) {
    assert.equal((await add('good boy',tokens)).type,'rule:error');
    assert.equal(rules()[1].perMatch,30);
  }
  for(const [maxTip,limit,rateLimit,cap] of [[0,50,50,0],[-1,7,10,7],[20,20,4,4],[-1,-1,-1,100]]) {
    await app.store.save({...app.db[key],maxTip,limit,rateLimit});
    assert.equal((await add('test',String(cap+1))).type,'rule:error');
    if(cap) assert.equal((await add('test',String(cap))).type,'rule:added');
  }
});

test('old regex rules become phrases, and complex ones are switched off', () => {
  const app = boot();
  const old = pattern => ({pattern,enabled:true,perMatch:2,ignoreCase:true});
  const {rules} = app.store.normalize({regexTip:{enabled:true,rules:[old('bad\\s*boy'),old('a|b'),old('.')]}}).regexTip;
  assert.equal(JSON.stringify(rules.map(r => [r.phrase,r.enabled])), '[["bad boy",true],["a|b",false],[".",false]]');
  assert.equal(app.store.normalize({regexTip:{rules}}).regexTip.rules[1].enabled, false);
});

test('the pause button acts at once, survives saves and reloads, and resumes only on request', async () => {
  const app = boot();
  await tick();
  const s = app.store.normalize({maxTip:10});
  const saving = app.store.save(s); // under way when Stop is pressed
  const stopping = app.store.setStopped(true);
  assert.equal(app.posts.at(-1).type, 'tips:stopped');
  assert.equal(app.posts.at(-1).payload, true);
  await saving; await stopping;
  assert.equal(app.posts.at(-1).payload.stopped, true); // the finished save doesn't undo it
  await app.store.save(s); // the panel's draft says nothing about stopping
  assert.equal(app.db[key].stopped, true);

  const reloaded = boot(app.db);
  await tick();
  assert.equal(reloaded.posts.at(-1).payload.stopped, true);
  reloaded.controls.fault = 'changed';
  await assert.rejects(reloaded.store.setStopped(false));
  assert.equal(reloaded.posts.some(p => p.type === 'tips:stopped' && p.payload === false), false);
  reloaded.controls.fault = null;
  await reloaded.store.setStopped(false);
  assert.equal(reloaded.posts.at(-1).payload, false);
  assert.equal(reloaded.db[key].stopped, false);

  const resume = reloaded.store.setStopped(false), stop = reloaded.store.setStopped(true);
  await resume; await stop;
  assert.equal(reloaded.db[key].stopped, true);
});
