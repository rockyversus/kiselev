// Pure local ranking shared by the page and the benchmark. No paragraph IDs in the rules.
'use strict';
const KiselevSearch = (() => {
  const words = s => s.toLowerCase().replaceAll('ё','е').match(/[а-я]{2,}/g) || [];
  const stop = new Set(words(`как что кто какие какая какое такой такая такое чем чего это эти при про
    все если где когда почему зачем для чтобы или который которая между во от до из по он она его
    их на ли же мы за со на об под над не но то да есть бы быть можно мне может надо нужно говорят
    будет ли какой каких чему те эту этом той того найти покажи покажите расскажи объясни
    объяснить объясните узнать хочу понять значит означает такое своими словами чем отличается отличаются
    разница отличить они всего иметь имеет имеют имеющий имел выглядит выглядят определить докажите доказать доказательство доказывается докажи
    признак признаки условии случае определение определения простыми такое называется называют называются
    искать посмотреть прочитать дано через помощью про получается сколько всегда вообще учебнике
    всякий всякая всякое всякие всяком всякую всякого всякой всяким всяких всякому всякими
    если получится имеются могут который указывают известно доказывать верно увидеть строится`));
  // Inflection groups and a small set of school terminology equivalents.
  const groups = [
    [/^перпендикул|^нормал[ьи]/,'перпендикуляр'], [/^параллелепипед/,'параллелепипед'],
    [/^параллель/,'параллель'], [/^плоскост/,'плоскость'], [/^плоск(и|ая|ой|ого|их|им|ую)/,'плоский'],
    [/^прям(ая|о[йемг]|ую|ые|ых|ым|а$|$)/,'прямая'], [/^линии?$|^лини[яюей]/,'линия'],
    [/^точ[ке]/,'точка'], [/^од(н|ин)|^единствен/,'один'], [/^дв(е|а|ух|ум|умя)$/,'два'],
    [/^тр(и$|ех$|ем$|емя$)/,'три'], [/^трет/,'третий'], [/^проекц|^проец|^проектир|^тень$|^тени$/,'проекция'],
    [/^высот/,'высота'], [/^реб(р|ер)/,'ребро'], [/^боков/,'боковой'],
    [/^уг(ол|л)/,'угол'], [/^гран[ьяеию]/,'грань'], [/^вершин/,'вершина'],
    [/^скрещ|^скрест/,'скрещиваться'], [/^пересек|^пересеч/,'пересечение'],
    [/^равн(ые|ая|ы$|ой|ого|ос|ым|ых|ен|у|а$|о$)|^одинаков|^совпад/,'равный'],
    [/^наклон|^косая|^косой/,'наклонная'], [/^обратн/,'обратная'],
    [/^прове[сд]|^провод|^постро|^начерт/,'провести'],
    [/^расстоян|^удален|^кратчайш/,'расстояние'], [/^короч|^коротк|^меньш/,'короче'],
    [/^длинне|^больш/,'больше'], [/^измер(и|ен|я)/,'измерение'],
    [/^трегран|^трехгран/,'трехгранный'], [/^двугран|^двухгран/,'двугранный'],
    [/^многогранн(ик|иц)/,'многогранник'], [/^многогранн/,'многогранный'],
    [/^тел(а|о|у|ам|ами|ах)?$/,'тело'], [/^аксиом|^постулат/,'аксиома'], [/^противоположн/,'противоположный'],
    [/^леж(ит|ат|ащ|ать)/,'лежать'], [/^сечен|^срез$/,'сечение'], [/^усечен|^среза|^обреза|^отсечен|^отсекл/,'усеченная'],
    [/^отрез[ко]/,'отрезок'], [/^полупрям|^луч[ауео]?$|^луч$/,'луч'],
    [/^симметр/,'симметрия'], [/^теорем/,'теорема'], [/^призм/,'призма'],
    [/^пирамид/,'пирамида'], [/^линейн/,'линейный'], [/^объем/,'объем'],
    [/^обознач/,'обозначение'], [/^изображ|^изобраз/,'изображение'],
    [/^сумм|^слож(ить|ен)/,'сумма'], [/^апофем/,'апофема'],
    [/^опуска|^опуст/,'опустить'], [/^основан/,'основание']
  ];
  function stem(w) {
    for (const [pattern,key] of groups) if (pattern.test(w)) return key;
    return w.length < 4 ? w : w.replace(/(иями|ого|ему|ому|ами|ями|ая|ое|ые|ий|ых|ой|ую|ей|ов|ам|ом|ем|ах|ям|ым|им|ие|их|ях|ия|ию|а|у|и|е|ы|я|ь|ю)$/,'');
  }
  function near(a,b) {
    // At most one insertion, deletion, substitution or adjacent transposition.
    if (Math.abs(a.length-b.length)>1) return false;
    if (a.length>b.length) return near(b,a);
    let i=0;
    while (i<a.length && a[i]===b[i]) i++;
    if (a.length!==b.length) return a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && b[i]===a[i+1] && a.slice(i+2)===b.slice(i+2));
  }
  function numeric(query) {
    const q=query.toLowerCase().trim();
    const fig=q.match(/(?:рис(?:унок|унка)?|черт[её]ж)\.?\s*№?\s*(\d+)/);
    const para=q.match(/(?:§|параграф[аеу]?|пункт[аеу]?|п\.)\s*№?\s*(\d+)([а-яa-z]?)/) ||
      q.match(/^№?\s*(\d+)([а-яa-z]?)\s*[.?]?$/);
    if (fig || para) return {fig:fig && Number(fig[1]),n:para && Number(para[1]+para[2])};
    return null;
  }
  function create(data, plain=false) {
    const vocab=new Set(), freq=new Map(), forms=new Set();
    const normalize=w=>plain?w:stem(w);
    const tokens=s=>words(s).filter(w=>!stop.has(w)).map(normalize);
    const records=data.rows.map(row=>{
      const text=row.parts.map(p=>p.text).join(' ');
      const terms=tokens(text), unique=new Set(terms);
      for (const w of words(text)) {
        vocab.add(w);
        forms.add(normalize(w));
      }
      for(const t of unique) freq.set(t,(freq.get(t)||0)+1);
      const parts=row.parts.map(p=>({p,terms:new Set(tokens(p.text))}));
      return {row,terms,unique,parts,title:new Set(tokens(row.title)),cap:new Set(tokens(row.caption)),
        lead:new Set(terms.slice(0,25)), main:new Set(terms.slice(0,70))};
    });
    const idf=t=>Math.log(1+records.length/(freq.get(t)||1))+.35;
    const lookup=w=>{
      if (plain || /^(вписан|описан|прям|обратн|нерав|равен|пересека|параллельн)/.test(w) || w.length<6 || vocab.has(w) || forms.has(stem(w))) return normalize(w);
      const hits=new Set();
      for(const v of vocab) if(near(w,v)) hits.add(stem(v));
      return hits.size===1 ? [...hits][0] : stem(w);
    };
    // These two constructions share most words. Resolve the condition before
    // stop-word filtering drops "не". Only return complete, indexed excerpts.
    function excerpt(pattern) {
      for (const row of data.rows) for (const part of row.parts) {
        const quote=[part.quote,...part.extra].find(s=>pattern.test(s));
        if (quote) return {row,part:{...part,quote}};
      }
    }
    const line=excerpt(/^Через любую прямую можно провести бесчисленное множество плоскостей\.$/);
    const triple=excerpt(/^Через любые три точки .*не лежащие на одной прямой, можно провести ровно одну плоскость\.$/);
    const outside=excerpt(/^Через прямую и точку вне её можно провести ровно одну плоскость/);
    function planeCount(q) {
      if (!line || !triple || !/через/.test(q)) return;
      if (/^через (?:одну |любую |данную )?прямую[?.…]*$/.test(q)) return [line];
      // Short excerpts typed as queries omit both "сколько" and "плоскостей".
      // Only accept a bare construction, not a longer task on another topic.
      q=q.replace(/на одной линии/g,'на одной прямой')
         .replace(/прямую и (не )?лежащую на ней точку/,'прямую и точку $1лежащую на ней');
      const points=/^через три (?:различные )?(?:(?:не ?)?коллинеарные )?точки(?:,? (?:не )?(?:лежащие |расположенные )?(?:не )?(?:на (?:одной |общей )?прямой|вне одной прямой))?[?.…]*$/;
      const pair=/^через прямую и точку,? (?:(?:(?:не )?лежащую )?на ней|вне н?ее)[?.…]*$/;
      const count=/плоскост/.test(q) && /сколько|число|количество|провести|проход|пройд|построить/.test(q);
      if (!count && !points.test(q) && !pair.test(q)) return;
      if (/параллел|перпендик|угол|пересеч|скрещ|уравнен|координат|вектор|расстоян|окруж|касатель|отрез|пирами|призм|куб|сфер|шар|проект|проекц/.test(q)) return;
      if (outside && /через (?:данную |заданную )?прямую и (?:точку,? (?:вне н?ее|не лежащую на ней))(?![а-я])/.test(q))
        return [outside];
      if (/через (?:данную |заданную )?прямую и точку,? (?:лежащую )?на (?:ней|этой прямой|этой же прямой)(?![а-я])/.test(q))
        return [{...line,condition:'Точка лежит на данной прямой'}];
      if (/через (?:одну |любую |данную |эту |заданную |одну и ту же )?прямую(?![а-я])/.test(q)
          && !/точ[ке]|две|вторую|еще|другую/.test(q)) return [line];
      if (/через (?:две|два) (?:различные )?точки/.test(q) && !/прям|треть|еще|вне/.test(q))
        return [{...line,condition:'Две различные точки задают прямую'}];
      if (!/через (?:(?:любые|данные|заданные) )?три (?:различные )?(?:(?:не ?)?коллинеарные )?точки/.test(q)) return;
      const aligned={...line,condition:'Три точки на одной прямой'};
      const separate={...triple,condition:'Три точки не лежат на одной прямой'};
      if (/не ?коллинеар|вне одной прямой|не (?:все (?:они )?)?(?:лежа|находя|располож|принадлеж|на (?:одной (?:и той же )?|общей )?прямой)/.test(q))
        return [separate];
      if (/коллинеар|на (?:одной (?:и той же )?|общей )?прямой|принадлеж[а-я]+ одной прямой/.test(q)) return [aligned];
      return [separate,aligned];
    }
    function search(query) {
      let q=query.toLowerCase().replaceAll('ё','е').trim().slice(0,240);
      if (!q) return [];
      const number=numeric(q);
      if (number) {
        const {fig,n}=number;
        return data.rows.filter(r=>(n===null||r.n===n) &&
          (fig===null||(n===null?r.owned.includes(fig):r.figures.some(f=>f[0]===fig))))
          .map(row=>{
            const page=row.figures.find(([f])=>f===fig)?.[1];
            const part=row.parts.find(p=>p.page===page) || row.parts[0];
            return {row,part,fig};
          });
      }
      const proof=/доказ|докаж|признак/.test(q), define=/что (так|знач)|определени|назыв|что это/.test(q);
      if (!plain) {
        q=q.replace(/\b3\b/g,' три ').replace(/\b2\b/g,' две ').replaceAll('⊥',' перпендикуляр ')
          .replace(/90\s*(?:°|градус[а-я]*)|под прямым углом/g,' перпендикуляр ')
          .replace(/(?:прямые|линии),? которые не пересекаются и не параллельны/g,'скрещивающиеся прямые')
          .replace(/(?:наклон|угол) (?:между )?прямой и плоскостью/g,'угол прямой с плоскостью')
          .replace(/уг(ол|ла|лу|лом) (?:между )?(?:двумя |двух )?плоскост(ями|ей)/g,'двугранный угол')
          .replace(/(две|двух|двумя) линии/g,'$1 прямые');
        const construction=planeCount(q.replace(/\s+/g,' '));
        if (construction) return construction;
      }
      const subject=/^(уравнен|координат|вектор|интеграл|касательн|вписан|описан|объем|площад|окруж|пифагор|радиус|сфер|конус|цилиндр|шар|синус|косинус|логарифм|катет|гипотенуз|медиан|диагонал|пирамид|призм|параллелепипед|куб$|тетраэдр|сечен|равенств)/;
      const raw=words(q).filter(w=>!stop.has(w));
      const keys=[...new Set(raw.map(lookup))];
      if (!keys.length) return [];
      const known=keys.filter(k=>freq.has(k));
      if (!known.length || known.length/keys.length < (plain ? .5 : .55)) return [];
      // An absent subject must not silently become a question about a familiar noun.
      if (!plain && keys.some(k=>!freq.has(k) && subject.test(k))) return [];
      const total=known.reduce((a,k)=>a+idf(k),0);
      const hits=[];
      for (const r of records) {
        const {row,unique,lead,title,cap,main,terms}=r;
        const matched=known.filter(t=>unique.has(t));
        const coverage=matched.reduce((a,k)=>a+idf(k),0)/total;
        if (coverage<(plain ? .42 : .69) || (known.length<=2 && matched.length<known.length && !plain)) continue;
        if (!plain && known.some(k=>subject.test(k) && !unique.has(k))) continue;
        if (!plain && known.some(k=>/^(уравнен|треугольник|объем|площад|радиус|окруж|гипотенуз|медиан|пифагор|вписан|описан)/.test(k) && !title.has(k) && !cap.has(k))) continue;
        if (!plain && known.some(k=>['поверхност','перпендикуляр','параллель','высота'].includes(k) && !unique.has(k))) continue;
        let score=0;
        for (const k of matched) {
          const count=terms.reduce((n,t)=>n+(t===k),0);
          const tf=(count*2.2)/(count+1.2*(.4+.6*terms.length/80));
          score+=idf(k)*(tf+(title.has(k)?2.4:0)+(cap.has(k)?1.05:0)+
            (lead.has(k) ? .9 : main.has(k) ? .4 : 0));
        }
        if (!plain) {
          if (matched.every(k=>lead.has(k))) score+=total*.7;
          if (matched.every(k=>title.has(k))) score+=total*1.15;
          if (matched.every(k=>cap.has(k))) score+=total*.9;
          // Prefer an exact figure caption and a complete match in the
          // displayed statement over scattered words in a long proof.
          if (raw.length>=2 && raw.join(' ')===words(row.caption).join(' ')) score+=total;
          if (keys.length>=3 && known.length===keys.length) {
            const statement=new Set(tokens(row.parts[0].quote));
            if (known.every(t=>statement.has(t))) score+=total*1.5;
          }
          if (proof && /Теорем|Лемма/.test(row.title)) score+=total*.65;
          if (define && (/Определение/.test(row.title)||row.parts[0].text.slice(0,310).includes('называ'))) score+=total*.7;
          if (!proof && row.title==='Определение') score+=total*.22;
          const has=(...ts)=>ts.every(t=>known.includes(t));
          const start=row.parts[0].text.slice(0,310);
          // Construction questions often repeat several consecutive words of a corollary.
          if (q.includes('через') && has('прямая') && !has('три') && !has('перпендикуляр')) {
            const text=row.parts[0].text;
            if ((has('два','пересечение') && /через две пересекающиеся прямые можно провести/.test(text)) ||
                (has('два','параллель') && /через две параллельные прямые можно провести/.test(text)) ||
                (has('точка','плоскость') && /через прямую точку вне/.test(text))) score+=total*5;
          }
          if (/признак/.test(q) && has('параллель','прямая','плоскость') &&
              /прямая рис параллельна какой нибудь прямой/.test(termsText(row))) score+=total*5;
          const planes=!has('прямая') && /плоскост(ей|ям|ями)|две плоскости|параллельные плоскости|плоскости перпендикулярны/.test(q);
          if (planes && has('перпендикуляр') && /проходит через перпендикуляр другой плоскости/.test(start)) score+=total*(proof?4:2);
          if (planes && has('параллель') && /две плоскости называются параллельными/.test(start)) score+=total*3;
          // Distinguish the two-line criterion from the definition and its converse.
          if (has('перпендикуляр','параллель','прямая','плоскость') && /две прямые (?:рис )?перпендикулярны одной/.test(start)) score+=total*3;
          if (has('перпендикуляр','плоскость') && !has('параллель') && !has('наклонная') && /перпендикулярна двум прямым/.test(start)
            && /третьей прямой/.test(start) && !define && !planes) score+=total*8;
          if (has('перпендикуляр','плоскость') && !planes && /прямая называется перпендикулярной плоскости/.test(start) && !has('наклонная')) score+=total*(define?4:1.7);
          if (has('перпендикуляр','плоскость') && planes && !has('прямая') && /две плоскости называются взаимно/.test(start)) score+=total*3;
          if (has('параллель','плоскость','прямая') && !has('перпендикуляр') && /плоскость прямая не лежащая/.test(start)) score+=total*2.8;
          if (has('высота','ребро') && /высотой призмы/.test(termsText(row))) score+=total*3;
          if (has('проекция','наклонная') && /проекцией наклонной/.test(start)) score+=total*2;
          if (has('двугранный','угол') && /называется двугранным углом/.test(start) && known.length<=2) score+=total*2.2;
          if (has('скрещиваться') && !has('угол') && /называются скрещивающимися/.test(row.parts[0].text)) score+=total*4;
          if (has('скрещиваться','угол') && /углом двух скрещивающихся/.test(start)) score+=total*2;
          if (has('расстояние','точка','плоскость') && /расстоянием от точки/.test(termsText(row))) score+=total*5;
          if (has('расстояние','параллель','плоскость') && /параллельные плоскости везде/.test(start)) score+=total*3;
          if (has('плоскость') && known.length===1 && /плоскостью.{0,32}называется поверхность/.test(start)) score+=total*9;
          if (has('два','плоскость','общ','точка') && /две плоскости имеют общую точку/.test(start)) score+=total*2;
          if (has('три','точка') && /через любые три точки/.test(start)) score+=total*2;
          if (has('три','перпендикуляр') && /трех перпендикуляров/.test(row.caption.replaceAll('ё','е'))) score+=total*2;
          // A body mention alone is not enough to establish the topic of the query.
          if (/^(теорема |докаж)/.test(q) && /пифагор|косинус|синус|фалес/.test(q) && !title.has(known.at(-1))) continue;
        }
        const pageScore=part=>matched.reduce((s,t)=>s+(part.terms.has(t)?idf(t):0),0);
        let best=r.parts[0];
        for (const part of r.parts) if (part.p.quote && pageScore(part)>pageScore(best)+.01) best=part;
        // Pick only a stored verbatim excerpt from the selected PDF page.
        const relevance=text=>new Set(tokens(text).filter(t=>matched.includes(t))).size;
        const {p}=best;
        let quote=p.quote;
        if (!known.includes('высота')) {
          for (const option of p.extra) if (relevance(option)>relevance(quote)) quote=option;
        }
        hits.push({score:score*coverage, row, part:{...p,quote}});
      }
      hits.sort((a,b)=>b.score-a.score);
      return hits.filter(h=>h.score>=hits[0].score*(plain ? 0 : .56)).slice(0,3);
    }
    return search;
  }
  function termsText(row) {return row.parts.map(p=>p.text).join(' ');}
  return {create};
})();
if (typeof module!=='undefined') module.exports=KiselevSearch;
