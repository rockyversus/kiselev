const fs=require('node:fs');
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const assert=require('node:assert/strict');
const {create}=require('../engine.js');
const extra=process.argv.includes('--holdout');
const gold=extra?require('./holdout.json'):require('./gold.json');
const source=fs.readFileSync(path.join(__dirname,'../corpus.js'),'utf8');
const data=JSON.parse(source.slice(source.indexOf(' = ')+3,-2));

if(data.books.polyhedra.sha256!=='ba1b5c119651a4aedca0d4392abab54abd12228fb481d2f1bd03f289bdc696b0'
  || data.books.read.sha256!=='3d1823c2cf33db423195146ddbfcbdaa1428b84deb818d58cf9b63850950a33e') {
  throw new Error('Эталон относится к выпуску № 3. Для нового материала используйте smoke.cjs, затем обновите эталон отдельно.');
}
for (const plain of [true,false]) {
  const t0=performance.now(), search=create(data,plain), setup=performance.now()-t0;
  const hits=gold.map(({q,expected})=>{
    const actual=search(q).map(h=>String(h.row.n));
    return {q,expected,actual,hit:expected.length?actual.some(n=>expected.includes(n)):!actual.length};
  });
  const answered=hits.filter(r=>r.expected.length), absent=hits.filter(r=>!r.expected.length);
  const right=rs=>rs.filter(r=>r.hit).length;
  const top1=answered.filter(r=>r.expected.includes(r.actual[0])).length;
  const times=[];
  for(let repeat=0;repeat<30;repeat++) for(const {q} of gold) {
    const start=performance.now(); search(q); times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  console.log({plain,setup,top1,hit3:right(answered),positive:answered.length,empty:right(absent),negative:absent.length,
    total:right(hits),median:times[Math.floor(.5*times.length)],p95:times[Math.floor(.95*times.length)]});
  if (!plain) {
    for(const {hit,q,expected,actual} of hits) console.log(hit?'✓':'×',q,expected.join('/'),'=>',actual.join(', '));
    if(process.argv.includes('--write')) {
      const table=['| Запрос | Тип | Эталон | Первые результаты по порядку | Зачёт | Основание |','|---|---|---|---|---|---|'];
      hits.forEach(({q,expected,actual,hit},i)=>table.push(
        `| ${q} | ${gold[i].kind} | ${expected.join(' или ')||'Нет'} | ${actual.join(', ')||'Нет'} | ${hit?'Да':'Нет'} | ${gold[i].why} |`));
      fs.writeFileSync(path.join(__dirname,extra?'holdout-results.md':'results.md'),'# Проверка поиска\n\nНомера относятся к параграфам. Для неоднозначного вопроса достаточно одного из указанных номеров. «Нет» означает пустую выдачу.\n\n'+table.join('\n')+'\n');
    }
    assert(right(answered)/answered.length>=.8);
    assert.equal(right(absent),absent.length);
  }
}
