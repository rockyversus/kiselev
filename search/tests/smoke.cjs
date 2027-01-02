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

// A condition omitted or negated must not reverse the number of planes.
for (const question of [
  'Сколько плоскостей проходит через прямую?',
  'Через любую прямую',
  'Через три точки, лежащие на одной прямой',
  'Через три коллинеарные точки',
  'Через 3 точки на прямой',
  'Через прямую и точку на ней',
  'Сколько плоскостей можно провести через три точки на одной линии?',
  'Сколько плоскостей проходит через три коллинеарные точки?',
  'Сколько плоскостей проходит через прямую и точку на ней?',
  'Сколько плоскостей проходит через две точки?',
  'Через одну прямую сколько плоскостей можно провести?',
  'Сколько плоскостей можно провести через данную прямую?',
  'Сколько плоскостей проходит через три точки, лежащие на одной прямой?',
  'Сколько плоскостей пройдёт через 3 точки, если они лежат на одной прямой?',
  'Сколько плоскостей можно провести через три точки на одной прямой?'
]) {
  const hits=search(question);
  assert.deepEqual(hits.map(h=>h.row.n),[345],question);
  assert.equal(hits[0].part.page,10);
  assert.equal(hits[0].part.quote,'Через любую прямую можно провести бесчисленное множество плоскостей.');
}
for (const question of [
  'Сколько плоскостей проходит через три точки, не лежащие на одной прямой?',
  'Сколько плоскостей можно провести через 3 точки, если они не лежат на одной прямой?',
  'Сколько плоскостей проходит через три неколлинеарные точки?',
  'Через три точки, не лежащие на одной прямой',
  'Через три точки вне одной прямой',
  'Сколько плоскостей проходит через три точки, лежащие не на одной прямой?',
  'Сколько плоскостей проходит через три точки, если они не все лежат на одной прямой?',
  'Сколько плоскостей проходит через три точки не на одной и той же прямой?',
  'Сколько плоскостей проходит через три точки вне одной прямой?'
]) {
  const hits=search(question);
  assert.deepEqual(hits.map(h=>h.row.n),[347],question);
  assert.equal(hits[0].part.page,11);
  assert.match(hits[0].part.quote,/^Через любые три точки .*не лежащие на одной прямой, можно провести ровно одну плоскость\.$/);
}
const both=search('Сколько плоскостей можно провести через три точки?');
assert.deepEqual(both.map(h=>h.row.n),[347,345]);
assert.ok(both.every(h=>h.condition));
for (const [question,n] of [
  ['Сколько плоскостей можно провести через прямую и точку вне её?',348],
  ['Через прямую и точку вне неё',348],
  ['Через прямую и не лежащую на ней точку',348],
  ['Сколько плоскостей можно провести через две пересекающиеся прямые?',348],
  ['Сколько плоскостей можно провести через две параллельные прямые?',348]
]) assert.equal(search(question)[0].row.n,n,question);

if (last >= 409) {
  const [hit]=search('Равенство призм и пирамид');
  assert.equal(hit.row.n,409);
  assert.equal(hit.part.page,6);
  assert.deepEqual(hit.row.owned,[361,362]);
  assert.equal(search('Усечённая пирамида')[0].row.n,408);
}

if (last >= 411) {
  const heading='Свойства граней и диагоналей параллелепипеда';
  assert.equal(search(heading)[0].row.n,410);
  assert.ok(!search('§ 409')[0].row.parts.some(p=>p.text.includes('свойства граней')));
  for (const [fig,n] of [[363,410],[364,411]]) {
    const [hit]=search('рис. '+fig);
    assert.equal(hit.row.n,n);
    assert.equal(hit.part.page,7);
    assert.deepEqual(hit.row.owned,[fig]);
  }
  assert.match(search('рис. 364')[0].part.quote,/четыре диагонали пересекаются/);
  assert.deepEqual(search('§ 410 рис. 364'),[]);
  assert.equal(search('Где пересекаются диагонали параллелепипеда?')[0].row.n,411);
}

// «Во всяком» in a new theorem must not suppress the introduction.
for (const q of ['Всякая ли обратная теорема верна?', 'Всегда ли верна обратная теорема?']) {
  const [hit]=search(q);
  assert.equal(hit.row.n,3);
  assert.equal(hit.part.page,4);
}
if (last >= 413) {
  assert.equal(search('Диагонали параллелепипеда')[0].row.n,411);
  assert.equal(search('Квадрат диагонали прямоугольного параллелепипеда')[0].row.n,412);
  assert.equal(search('Равны ли диагонали прямоугольного параллелепипеда?')[0].row.n,413);
  assert.equal(search('рис. 365')[0].row.n,412);
}

if (last >= 414) {
  for (const q of ['§ 414', 'рис. 366', 'Свойства параллельных сечений в пирамиде']) {
    const [hit]=search(q);
    assert.equal(hit.row.n,414);
    assert.equal(hit.part.page,9);
    assert.match(hit.part.quote,/^Если пирамида .*боковые рёбра и высота делятся этой плоскостью на части пропорциональные/);
  }
}
if (last >= 417) {
  assert.equal(search('Апофема правильной усечённой пирамиды')[0].row.n,415);
  assert.equal(search('рис. 367')[0].row.n,416);
  assert.equal(search('Если основания равновелики')[0].row.n,417);
}
