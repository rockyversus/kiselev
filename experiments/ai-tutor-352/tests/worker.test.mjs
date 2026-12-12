import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';
import {SOURCE, SYSTEM} from '../src/reference.mjs';

function setup(overrides={}) {
  const calls=[];
  const env={
    AI:{run:async(model,args,options)=>{calls.push({model,args,options});return {choices:[{message:{content:'Что следует из равенства двух смежных углов, если их сумма 180°?'}}]};}},
    PER_CLIENT:{limit:async()=>({success:true})},TOTAL:{limit:async()=>({success:true})},
    ...overrides
  };
  const req=(body,options={})=>new Request('https://example.workers.dev/ask',{method:'POST',headers:{'content-type':'application/json',...options.headers},body:JSON.stringify(body)});
  return {env,calls,req};
}

test('Исходник содержит точки и доказательство § 352, ссылка подтверждена',()=>{
  for (const word of ['A₁BN','AN=A₁N','∠ABN=∠A₁BN','AD=A₁D₁','1914']) assert.ok(SOURCE.includes(word));
  assert.match(SYSTEM,/не выдавай собственные объяснения за авторский текст/);
});
test('HTML доступен без браузерного ИИ и без авторизации',async()=>{
  const {env}=setup(); const res=await worker.fetch(new Request('https://example.workers.dev/'),env);
  assert.equal(res.status,200);assert.match(await res.text(),/ИИ.*Cloudflare|Cloudflare Workers AI/);
  assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);
});
test('Корректный запрос обращается к модели единожды, возвращает текст и источник',async()=>{
  const {env,calls,req}=setup();const res=await worker.fetch(req({section:352,question:'Почему равные углы в конце доказательства прямые?'}),env);
  assert.equal(res.status,200);const data=await res.json();assert.match(data.hint,/180°/);
  assert.equal(calls.length,1);assert.equal(calls[0].model,'@cf/google/gemma-4-26b-a4b-it');
  assert.equal(calls[0].args.chat_template_kwargs.enable_thinking,false);
  assert.equal(calls[0].options.rejectIfBusy,true);
  assert.match(data.links.modern,/page=15$/);
});
test('Нет утечек на платный API или неограниченные запросы',async()=>{
  const {env,calls,req}=setup();for (const bad of [{section:353,question:'Почему равные углы прямые?'},{section:352,question:'?'}]) {
    const res=await worker.fetch(req(bad),env);assert.equal(res.status,422);
  }
  assert.equal(calls.length,0);
});
test('Исчерпание лимита останавливает запрос до вызова AI',async()=>{
  for(const name of ['PER_CLIENT','TOTAL']){
    const {env,calls,req}=setup({[name]:{limit:async()=>({success:false})}});
    const res=await worker.fetch(req({section:352,question:'Почему углы равны, если треугольники равны?'}),env);
    assert.equal(res.status,429);assert.equal(calls.length,0);
  }
});
test('AI недоступен: отказ без выдуманного ответа',async()=>{
  const {env,req}=setup({AI:{run:async()=>{throw Error('model unavailable');}}});
  const res=await worker.fetch(req({section:352,question:'Почему MN перпендикулярна AA1?'}),env);
  assert.equal(res.status,503);assert.doesNotMatch(await res.text(),/model unavailable/);
});
test('Запрещены запросы к неизвестным путям и другие методы',async()=>{
  const {env}=setup();
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/other'),env)).status,404);
  assert.equal((await worker.fetch(new Request('https://example.workers.dev/ask'),env)).status,405);
});

test('Клиентский скрипт — корректный JavaScript, не обращается к внешним AI',async()=>{
  const {env}=setup();const res=await worker.fetch(new Request('https://example.workers.dev/client.js'),env);
  const src=await res.text();assert.equal(res.status,200);
  const vm=await import('node:vm');assert.doesNotThrow(()=>new vm.Script(src));
  assert.match(src,/fetch\('\/ask'/);assert.doesNotMatch(src,/openai\.com|api\.cloudflare\.com/);
});
test('Ограничение размера и типа запроса, без обращения к модели',async()=>{
  const {env,calls,req}=setup();
  const big=await worker.fetch(req({section:352,question:'Почему равные смежные углы прямые?'},{headers:{'content-length':'1800'}}),env);
  assert.equal(big.status,413);
  const wrong=await worker.fetch(new Request('https://example.workers.dev/ask',{method:'POST',headers:{'content-type':'text/plain'},body:'hello'}),env);
  assert.equal(wrong.status,415);assert.equal(calls.length,0);
});
