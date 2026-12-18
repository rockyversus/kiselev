'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const form=$('form'), input=$('#question'), clear=$('[type=reset]');
  const status=$('#status'), results=$('#results'), examples=$('#examples');
  const search=KiselevSearch.create(KISELEV);
  const {read,polyhedra}=KISELEV.books;
  const intro=KISELEV.rows.filter(r=>r.n<read.first);
  $('#range').textContent='Введение · §§ '+intro[0].n+'–'+intro.at(-1).n+
    '   /   Стереометрия · §§ '+read.first+'–'+read.last+' и §§ '+polyhedra.first+'–'+polyhedra.last;
  form.hidden=examples.hidden=false;

  function make(tag, text) {
    const el=document.createElement(tag);
    el.textContent=text;
    return el;
  }
  function link(label,href) {
    const a=make('a',label);
    a.href=href;
    a.target='_blank';
    a.rel='noopener noreferrer';
    return a;
  }
  function result({row,part,fig,condition}) {
    const book=KISELEV.books[row.book], start=row.parts[0].page;
    const pdf=page=>'../'+book.url+'#page='+page;
    const item=document.createElement('article');
    const title=make('h2',row.proof?'Теорема и доказательство':row.title || (row.n<read.first?'Введение':'Стереометрия'));
    title.prepend(make('span','§ '+row.n));
    item.append(title);
    if (condition) item.append(make('strong',condition));
    const quote=part.quote;
    if (quote) {
      const lead=/^[а-яё]/.test(quote)?'…':'';
      const tail=/[.!?]$/.test(quote)?'':'…';
      item.append(make('p','«'+lead+quote+tail+'»'));
    }
    const links=document.createElement('div');
    links.className='links';
    const label=row.n<read.first?'Введение':'Книга '+book.roman;
    const main=link(label+' · PDF, с. '+part.page,pdf(part.page));
    main.setAttribute('aria-label','§ '+row.n+' · '+main.textContent);
    links.append(main);
    if (start!==part.page) links.append(link('Начало § '+row.n+' · с. '+start,pdf(start)));
    const figures=[...row.figures].sort(([a],[b])=>Number(b===fig)-Number(a===fig));
    for (const [n,page] of figures) links.append(link('Рис. '+n+' · с. '+page,pdf(page)));
    if (row.lesson) links.append(link('Интерактив к § '+row.lesson,'../interactive/#p'+row.lesson));
    item.append(links);
    return item;
  }
  function reset() {
    status.textContent='';
    results.replaceChildren();
    results.hidden=true;
    examples.hidden=false;
  }
  function submit() {
    const query=input.value.trim();
    reset();
    clear.hidden=!input.value;
    if (!query) { input.focus(); return; }
    const hits=search(query);
    if (!hits.length) {
      status.textContent='В опубликованных параграфах нет уверенного совпадения. Попробуйте другой термин или откройте ';
      const toc=make('a','оглавление');
      toc.href='../index.html#oglavlenie';
      status.append(toc,'.');
    } else {
      results.replaceChildren(...hits.map(result));
      results.hidden=false;
      examples.hidden=true;
      status.textContent=['','Найден один параграф','Найдено два параграфа','Найдено три параграфа'][hits.length]+
        ' · «'+query+'»';
    }
  }
  form.addEventListener('submit',event=>{event.preventDefault(); submit();});
  form.addEventListener('reset',()=>{reset();clear.hidden=true;input.focus();});
  input.addEventListener('input',()=>{clear.hidden=!input.value; reset();});
  input.addEventListener('keydown',event=>{if(event.key==='Escape') form.reset();});
  for(const example of examples.querySelectorAll('button')) {
    example.addEventListener('click',()=>{
      input.value=example.textContent;
      submit();
      const next=results.querySelector('a');
      if(next) next.focus({preventScroll:true});
      form.scrollIntoView({block:'start'});
    });
  }
})();
