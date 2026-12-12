// Dynamic checks for subsequent releases, independent of the frozen benchmark.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {create}=require('../engine.js');
const source=fs.readFileSync(path.join(__dirname,'../corpus.js'),'utf8');
const data=JSON.parse(source.slice(source.indexOf(' = ')+3,-2));
const search=create(data);
const home=fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8');
const toc=home.match(/data-pdf-paragraphs="polyhedra">(.+?)<\/span>/)[1];
for (const r of data.rows) {
  assert.deepEqual(search('§ '+r.n).map(h=>h.row.n),[r.n]);
  for (const n of r.owned) assert.equal(search('рис. '+n)[0].row.n,r.n);
  if (r.book==='polyhedra') assert(toc.includes('href="'+data.books.polyhedra.url+'#page='+r.parts[0].page+'">§ '+r.n+'</a>'));
}
const last=data.books.polyhedra.last;
assert.equal(search('§ '+last)[0].row.n,last);
assert.deepEqual(search('§ '+(last+1)),[]);
assert.equal(search('Как доказать, что прямая перпендикулярна плоскости?')[0].row.n,352);
assert.equal(search('высота наклонной призмы')[0].row.n,405);
assert.equal(search('двухгранный угол')[0].row.n,381);
assert.equal(search('Какие тела называются многогранниками?')[0].row.n,404);
for(const q of ['уравнение прямой на плоскости','уравнение плоскости через три точки',
 'как построить правильный треугольник','сумма углов треугольника','радиус вписанной окружности']) assert.deepEqual(search(q),[]);
console.log('Проверены номера, рисунки и оглавление до § '+last);
