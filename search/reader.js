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
    const main=link(label+' · PDF 2026, с. '+part.page,pdf(part.page));
    main.setAttribute('aria-label','§ '+row.n+' · '+main.textContent);
    links.append(main);
    if (start!==part.page) links.append(link('Начало § '+row.n+' · с. '+start,pdf(start)));
    const figures=[...row.figures].sort(([a],[b])=>Number(b===fig)-Number(a===fig));
    for (const [n,page] of figures) links.append(link('Рис. '+n+' · с. '+page,pdf(page)));
    if (row.lesson) links.append(link('Интерактив к § '+row.lesson,'../interactive/#p'+row.lesson));
    item.append(links);
    return item;
  }
  // Treat requests for an edition separately from the geometry corpus.
  function editions(query) {
    const words=query.toLowerCase().match(/[а-яёa-z0-9]+/gu) || [];
    const original=words.some(w=>/^(1914|оригинал(а|е|у|ом|ы)?|оригинальн(ый|ое|ая|ого|ую)|скан(а|ы)?|djvu)$/.test(w));
    const download=words.some(w=>/^(скачать|скачивание|загрузить|pdf|пдф)$/.test(w));
    if (!original && !download) return false;
    const item=make('article','');
    item.append(make('h2',original?'Оригинал 1914 года':'Скачать учебник в PDF'));
    item.append(make('p',original
      ? 'Полный скан 23-го издания. Все 404 страницы в дореволюционной орфографии.'
      : 'Оригинал 1914 года доступен целиком. В современной редакции вышли Книга I и часть Книги II стереометрии.'));
    const links=make('div','');
    links.className='links';
    const scan=link('Открыть оригинал 1914 · PDF, 29 МБ','../assets/kiselev-1914.pdf');
    const save=link('Скачать оригинал 1914 · PDF, 29 МБ',scan.href);
    save.download='kiselev-1914.pdf';
    if (original) {
      if (download) links.append(save,scan);
      else links.append(scan,save);
    }
    const second=words.some(w=>/^(ii|2|вторую|вторая|многогранники)$/.test(w));
    for (const book of (second ? [polyhedra,read] : [read,polyhedra])) {
      const range=book===read?'Книгу I':'Книгу II, §§ '+book.first+'–'+book.last;
      const pdf=link('Скачать '+range+' · PDF 2026','../'+book.url);
      pdf.download=book.url.split('/').pop();
      links.append(pdf);
    }
    if (!original) links.append(save,scan);
    links.append(link('Сравнить издания · §§ 351–357','../compare/'));
    item.append(links);
    results.replaceChildren(item);
    results.hidden=false;
    examples.hidden=true;
    status.textContent='Издания учебника А. П. Киселёва';
    return true;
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
    // Keep explicit paragraph and figure lookups in the textbook search.
    const numbered=/(?:§|параграф[аеу]?|пункт[аеу]?|п\.|рис(?:унок|унка)?\.?|черт[её]ж)\s*№?\s*\d/i.test(query);
    if (!numbered && editions(query)) return;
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
