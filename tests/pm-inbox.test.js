import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pmInbox} from '../src/components/pm-inbox.js';

function setup(){
  let time=0;
  const results=[], notes=[], rows=[{text:'9'}];
  const state={busy:false,paused:false};
  const box=pmInbox({now:()=>time,read:r=>r.text,deliver:r=>results.push(r.text),
    busy:()=>state.busy,blocked:()=>state.paused,report:m=>notes.push(m)});
  box.reset(rows);
  function tick(ms=120){time+=ms;box.drain()}
  function append(...values){rows.push(...values.map(text=>({text})));box.scan(rows)}
  tick(2000);
  return {state,results,rows,box,tick,append,notes};
}

test('all incoming rows in a burst, including identical numbers, are processed once in order',()=>{
  const {append,box,tick,results,rows}=setup();
  append('4','4',false,'hello'); tick();box.scan(rows);tick();
  assert.deepEqual(results,['4','4','hello']);
});
test('waits for missing text and discards changed or expired messages',()=>{
  const {append,tick,results,rows}=setup();
  append(null,'5');tick();rows[1].text='4';tick();tick();
  assert.deepEqual(results,['4','5']);
  append('8');rows.at(-1).text='80';tick();
  append(null);tick(1700);rows.at(-1).text='9';tick();
  assert.deepEqual(results,['4','5']);
});
test('a tip in flight delays the next number, but stale or cancelled work is discarded',()=>{
  const {append,box,state,tick,results}=setup();
  state.busy=true;append('4');tick();assert.deepEqual(results,[]);
  state.busy=false;tick();assert.deepEqual(results,['4']);
  state.busy=true;append('5');tick(5100);state.busy=false;tick();
  append('6');box.clear();tick();
  assert.deepEqual(results,['4']);
});
test('reopening, history prepends, scrolling, and replacement lists never replay numbers',()=>{
  const {append,box,tick,results,rows}=setup();
  rows.unshift({text:'30'});box.scan(rows);tick();
  append('5');box.reset(rows);tick(2000);
  box.scan(rows,false);tick(2000);
  rows.splice(0,rows.length,{text:'5'});box.scan(rows);tick(2000);
  box.reset([]);tick(3000);box.scan(rows);tick(2000);
  assert.deepEqual(results,[]);
  append('4');tick();assert.deepEqual(results,['4']);
});
test('paused and loading messages stay skipped after resuming',()=>{
  const {append,box,state,tick,results,rows}=setup();
  box.reset(rows);append('1');tick(2000);
  append('2');state.paused=true;tick();append('3');state.paused=false;tick();
  box.scan(rows);tick();assert.deepEqual(results,[]);
});
test('a vanished typing row or redrawn own message does not hide the next number, but a redrawn number never replays',()=>{
  const {append,box,tick,results,rows}=setup();
  append(false);rows.pop();box.scan(rows);
  append('5');tick();assert.deepEqual(results,['5']);
  append(null);rows.splice(-1,1,{text:null});box.scan(rows);
  append('6');tick(1600);tick();assert.deepEqual(results,['5','6']);
  rows.splice(-1,1,{text:'6'});box.scan(rows);tick(2000);assert.deepEqual(results,['5','6']);
  append(null);rows.splice(-2,2,{text:'6'},{text:null});box.scan(rows);tick(2000);assert.deepEqual(results,['5','6']);
});
