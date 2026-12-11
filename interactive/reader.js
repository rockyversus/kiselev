(() => {
  'use strict';
  const {camera, perpendicular, plane, prism, origin, axis, plus, times, dot} = geometry;
  const ink = '#273f34', faint = '#687b6d', teal = '#206b62', ochre = '#985520';
  const format = (value, maximumFractionDigits = 2) =>
    value.toLocaleString(document.documentElement.lang, {maximumFractionDigits});
  const degrees = value => format(value) + '°';

  // Keep SVG details out of the model. All paths, including right-angle marks,
  // are projections of points in the same frame as their scene.
  function pen(svg, project) {
    const content = document.createDocumentFragment();
    function add(tag, attrs) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
      content.appendChild(node);
      return node;
    }
    function path(points, {color=ink, width=1.4, dash='', fill='none', opacity=1, closed=false} = {}) {
      const coords = points.map(p => project(p).map(n => n.toFixed(2)).join(' '));
      add('path', {d:'M ' + coords.join(' L ') + (closed ? ' Z' : ''),
        fill, 'fill-opacity':opacity, stroke:color, 'stroke-width':width, 'stroke-dasharray':dash});
    }
    function label(p, name, dx=4, dy=-5) {
      const [x,y] = project(p);
      add('text', {x:x+dx, y:y+dy, 'text-anchor':dx<0?'end':'start'}).textContent = name;
    }
    function point(p, color=ink, r=2.4) {
      const [cx,cy] = project(p);
      add('circle', {cx,cy,r,fill:color,stroke:'#fbfaf4','stroke-width':1.1});
    }
    function mark(p, u, v, size, color) {
      const a = plus(p,times(u,size)), b = plus(p,times(v,size));
      path([a,plus(a,times(v,size)),b],{color,width:1.4});
    }
    const finish = () => svg.replaceChildren(content);
    return {path, label, point, mark, finish};
  }

  function drawPerpendicular(lesson, value) {
    const {direction,D,E,angle} = perpendicular(value);
    const {project} = camera(12,26,37,145,132);
    const g = pen(lesson.querySelector('.scene'),project);
    const A = [0,0,2.32], B = [0,0,-2.32];
    // Separate the portions below R from those above it.
    for (const end of [D,E]) {
      g.path([origin,end,plus(end,B),B],{closed:true,fill:'#cfcec0',opacity:.15,color:faint,dash:'4 4'});
    }
    g.path([[-2.6,-2.65,0],[3.5,-2.65,0],[3.5,2.7,0],[-2.6,2.7,0]],
      {closed:true,fill:'#d5e1d4',opacity:.72,color:'#718676'});
    for (const [end,fill] of [[D,'#aebfb5'],[E,'#d8cba6']]) {
      g.path([origin,end,plus(end,A),A],{closed:true,fill,opacity:.23,color:faint});
      g.path([origin,end],{width:1.8});
      const unit = times(end,1/Math.hypot(...end));
      g.mark(origin,unit,axis,.32,ink);
    }
    g.path([A,origin],{width:2});
    g.path([origin,B],{color:faint,dash:'4 4'});
    g.path([times(direction,-2.45),times(direction,2.45)],{width:3,color:ochre});
    if (lesson.querySelector('.angle-check').open) g.mark(origin,direction,axis,.55,ochre);
    for (const [p,name,dx,dy] of [[A,'A',-7,-3],[B,'B',-7,8],[origin,'C',-7,-4],[D,'D',7,0],[E,'E',6,7]]) {
      g.point(p); g.label(p,name,dx,dy);
    }
    g.label(plus(times(D,.91),times(A,.9)),'P',-2,0);
    g.label(plus(times(E,.83),times(A,.79)),'Q',-2,0);
    g.label([-2.48,-2.32,0],'R',2,-2);
    g.finish();

    const top = pen(lesson.querySelector('.inset'),p => [113+16.5*p[0],43-16.5*p[1]]);
    for (const [end,name] of [[D,'D'],[E,'E']]) {
      top.path([times(end,-.55),end],{color:faint});
      top.label(end,name,4,4);
    }
    top.path([times(direction,-2.45),times(direction,2.45)],{color:ochre,width:2.8});
    const coincidence = lesson.querySelector('.coincidence');
    const coincident = value===45 ? 'CD' : value===153 ? 'CE' : '';
    const labels = lesson.dataset;
    if (coincident) {
      const message = labels.coincident || 'Сейчас цветная прямая совпала с {line}.';
      coincidence.textContent = message.replace('{line}', coincident);
    } else {
      coincidence.textContent = value === 102
        ? (labels.overlap || 'В пространственном виде проекции цветной прямой и AB совпали.')
        : '';
    }
    top.point(origin); top.label(origin,'C',-5,-5); top.finish();
    lesson.querySelector('.measure').textContent = (labels.angle || 'Угол с AB — {angle}').replace('{angle}', degrees(angle));
  }

  function drawPlane(lesson, value) {
    const {C,point:at,foot,distance,contains} = plane(value);
    const {project} = camera(6,25,39,176,121);
    const g = pen(lesson.querySelector('.scene'),project);
    g.path([at(-3.25,-2.35),at(3.25,-2.35),at(3.25,2.35),at(-3.25,2.35)],
      {closed:true,fill:'#d4e1d6',opacity:.8,color:teal});
    const A = [-2.25,0,0], B = [2.45,0,0];
    g.path([[-3.9,0,0],[3.9,0,0]],{width:1.9});
    if (contains) {
      g.path([A,C,B],{color:ochre});
    } else {
      g.path([C,foot],{color:ochre,dash:'3 3'});
      g.point(foot,teal);
    }
    for (const [p,name] of [[A,'A'],[B,'B']]) { g.point(p); g.label(p,name,3,-7); }
    g.point(C,ochre,3.8); g.label(C,'C',6,7); g.finish();

    // End-on view uses the y,z coordinates only. AB projects to one point.
    const endView = pen(lesson.querySelector('.inset'),p => [117+16.5*p[1],43-16.5*p[2]]);
    endView.path([at(0,-2.4),at(0,2.4)],{color:teal,width:2.3});
    if (!contains) endView.path([C,foot],{color:ochre,dash:'3 3'});
    endView.point(origin); endView.label(origin,'A, B',4,-6);
    endView.point(C,ochre,3.4); endView.label(C,'C',-5,6); endView.finish();
    const status = contains ? 'Плоскость проходит через C.' :
      'Расстояние от C до плоскости — ' + format(distance) + ' ед.';
    lesson.querySelector('.state').textContent = status;
  }

  function drawPrism(lesson, value) {
    const {base,top,O,O1,height,edge,translation} = prism(value);
    const {project,eye} = camera(8,24,30,149,190);
    const g = pen(lesson.querySelector('.scene'),project);
    // Vertices run clockwise on each base. Test the outward normal of every
    // lateral face against the viewing direction, also for oblique prisms.
    const front = base.map((p,i) => {
      const next = base[(i+1)%5], dx = next[0]-p[0], dy = next[1]-p[1];
      return dot([-height*dy,height*dx,translation[0]*dy],eye)>0;
    });
    const hidden = {color:faint,dash:'3 4'};
    base.forEach((p,i) => {
      const next = (i+1)%5;
      if (!front[i]) g.path([p,base[next]],hidden);
      if (!front[i] && !front[(i+4)%5]) g.path([p,top[i]],hidden);
    });
    base.forEach((p,i) => {
      const next = (i+1)%5;
      if (front[i]) g.path([p,base[next],top[next],top[i]],
        {closed:true,fill:'#c6d9c8',opacity:.22,color:ink});
    });
    g.path(top,{closed:true,fill:'#cfddcb',opacity:.6});
    g.path([base[0],top[0]],{color:ochre,width:2.8});
    g.path([O,O1],{color:teal,width:2.4,dash:'5 3'});
    g.mark(O,[1,0,0],axis,.38,teal);
    const names = ['A','B','C','D','E'];
    const offsets = [[-5,4],[-6,-5],[4,-4],[5,5],[0,16]];
    base.forEach((p,i) => {
      const [dx,dy] = offsets[i];
      g.label(p,names[i],dx,dy);
      g.label(top[i],names[i]+'₁',dx,i===4?13:dy);
    });
    g.point(O,teal); g.point(O1,teal);
    g.label(O,'O',5,10); g.label(O1,'O₁',5,-6); g.finish();
    lesson.querySelector('[data-height]').textContent = format(height) + ' ед.';
    lesson.querySelector('[data-edge]').textContent = format(edge) + ' ед.';
  }

  const draw = {p351:drawPerpendicular, p347:drawPlane, p405:drawPrism};
  const lessons = [...document.querySelectorAll('.lesson')];
  const links = [...document.querySelectorAll('.selector a')];
  for (const lesson of lessons) {
    const range = lesson.querySelector('input[type=range]');
    const buttons = [...lesson.querySelectorAll('[data-step]')];
    function render() {
      const value = range.valueAsNumber;
      const display = lesson.id==='p405' ? format(value)+' ед.' : degrees(value);
      lesson.querySelector('output').textContent = display;
      range.setAttribute('aria-valuetext',display);
      buttons[0].disabled = value <= Number(range.min);
      buttons[1].disabled = value >= Number(range.max);
      draw[lesson.id](lesson,value);
    }
    range.addEventListener('input',render);
    for (const button of buttons) button.addEventListener('click',() => {
      if (button.dataset.step==='1') range.stepUp();
      else range.stepDown();
      render();
    });
    lesson.querySelector('.angle-check')?.addEventListener('toggle',render);
    render();
    lesson.querySelector('.original').open = false;
    lesson.querySelectorAll('.enhanced').forEach(node => { node.hidden=false; });
  }
  function select() {
    const selected = lessons.find(lesson => '#'+lesson.id===location.hash) || lessons[0];
    for (const lesson of lessons) lesson.hidden = lesson!==selected;
    for (const link of links) {
      if (link.hash==='#'+selected.id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
  }
  for (const link of links) link.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash!==link.hash) history.pushState(null,'',link.hash);
    select();
  });
  window.addEventListener('popstate',select);
  window.addEventListener('hashchange',select);
  select();
})();
