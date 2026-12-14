/* Diário de treinos. As contagens usam a data local de conclusão, sem transmitir dados. */
(function (LR) {
  'use strict';
  const $ = s => document.querySelector('.lr-report ' + s);
  const esc = s => LR.esc(String(s));
  const icon = (name, size = 18) => LR.icon(name, size);
  const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
  const num = n => fmt.format(n);
  const date = (v, opts) => new Date(v).toLocaleDateString('pt-BR', opts);
  const shortDate = v => date(v, {day:'2-digit', month:'2-digit'});
  const longDate = v => date(v, {day:'numeric', month:'long', year:'numeric'});
  const plural = (n, one, many) => num(n) + ' ' + (n === 1 ? one : many);
  const pad = n => String(n).padStart(2, '0');
  const localDay = t => {
    const d = new Date(t);
    return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate());
  };
  function monday(t) {
    const d = new Date(t);
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function month(t, delta = 0) {
    const d = new Date(t);
    return new Date(d.getFullYear(), d.getMonth() + delta, 1);
  }
  const isNumber = v => Number.isFinite(+v) && +v > 0;
  const val = s => {
    const v = Number(String(s).trim().replace(',', '.'));
    return isNumber(v) ? v : 0;
  };
  const sum = (ar, key) => ar.reduce((a, r) => a+r[key], 0);
  let period = 'week', exercise = '', metric = 'kg';
  let pageMonth = null, selectedDate = '';

  // Count only completed sets. Two workouts on one day count as one day for the goal.
  function data() {
    const records = [];
    const lifts = new Map();
    for (const s of LR.state.history || []) {
      if (!s || !Number.isFinite(s.ended) || !Number.isFinite(new Date(s.ended).getTime())) continue;
      const r = {s, day:localDay(s.ended), sets:0, reps:0, seconds:0, kg:0, done:0};
      const best = new Map();
      for (const ex of s.exercises || []) {
        const name = String(ex.name || '').trim();
        const timed = ex.type === 'tempo' || /s\s*$/i.test(ex.reps || '');
        const entry = best.get(name) || {at:s.ended, kg:0, reps:0, seconds:0};
        let count = 0;
        for (const l of ex.logs || []) {
          if (!l.done) continue;
          const kg = val(l.kg), reps = val(l.reps);
          count++;
          r.sets++;
          if (timed) {
            r.seconds += reps;
            entry.seconds = Math.max(entry.seconds, reps);
            continue;
          }
          r.reps += reps;
          r.kg += kg * reps;
          entry.kg = Math.max(entry.kg, kg);
          entry.reps = Math.max(entry.reps, reps);
        }
        if (count) r.done++;
        if (name && (entry.kg || entry.reps || entry.seconds)) best.set(name, entry);
      }
      if (!r.sets) continue;
      for (const [name, entry] of best) {
        if (!lifts.has(name)) lifts.set(name, []);
        lifts.get(name).push(entry);
      }
      records.push(r);
    }
    records.sort((a,b) => b.s.ended - a.s.ended);
    lifts.forEach(a => a.sort((p,q) => p.at-q.at));
    return {records, lifts};
  }

  function top(title, route, link) {
    return '<div class="rp-heading"><h1>' + title + '</h1><button type="button" class="rp-link" data-rp-go="' +
      route + '">' + link + icon('arrow-right',16) + '</button></div>';
  }
  function weekCard(week, now) {
    const goal = Math.min(7, Math.max(1, Math.round(Number(LR.state.goal) || 3)));
    const start = monday(now), visited = new Set(week.map(r => r.day));
    const labels = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    const days = labels.map((letter, i) => {
      const d = new Date(start);
      d.setDate(d.getDate()+i);
      const done = visited.has(localDay(d)), today = localDay(d) === localDay(now);
      return '<div class="rp-dot' + (done ? ' rp-done' : '') + (today ? ' rp-today' : '') + '" role="img" aria-label="' +
        date(d, {weekday:'long',day:'numeric',month:'long'}) + (done ? ', treino concluído' : ', sem treino registrado') +
        (today ? ', hoje' : '') + '"><span>' + letter + '</span><b>' + (done ? icon('check',16) : d.getDate()) + '</b></div>';
    });
    const options = labels.map((_, i) => '<option value="' + (i+1) + '"' + (goal === i+1 ? ' selected' : '') + '>' +
      plural(i+1,'dia','dias') + '</option>').join('');
    const diff = goal - visited.size;
    const result = diff > 0 ? (diff === 1 ? 'Falta 1 dia' : 'Faltam ' + diff + ' dias') + ' para a meta.' : 'Meta da semana atingida.';
    return '<section class="rp-card rp-week"><div class="rp-row"><h2>Esta semana</h2>' +
      '<label class="rp-target">Meta<select aria-label="Meta de dias de treino por semana" id="rp-goal">' + options + '</select></label></div>' +
      '<div class="rp-weekstat"><strong>' + visited.size + '<small> / ' + goal + '</small></strong><span>' + result +
      '</span></div><div class="rp-grid">' + days.join('') + '</div></section>';
  }

  function totals(records, week, now) {
    const rows = period === 'week' ? week : period === 'month' ? records.filter(r => r.s.ended >= +month(now)) : records;
    const days = new Set(rows.map(r => r.day)).size;
    const choices = [['week','Semana'],['month','Mês'],['all','Total']];
    const values = [[rows.length, 'Sessões'], [days, 'Dias ativos'], [sum(rows,'sets'), 'Séries'], [sum(rows,'reps'), 'Repetições']];
    const range = !rows.length ? 'Nenhum treino concluído neste período.' :
      (period === 'week' ? shortDate(monday(now)) : period === 'month' ? shortDate(month(now)) : date(rows[rows.length-1].s.ended)) +
      ' até hoje';
    return '<section class="rp-card"><h2>Volume de treino</h2><div class="rp-seg" role="group" aria-label="Período do volume">' +
      choices.map(([k,label]) => '<button type="button" data-period="' + k + '" aria-pressed="' + (period === k) + '">' + label +
      '</button>').join('') + '</div><div class="rp-totals">' + values.map(([n,label]) =>
        '<div><strong>' + num(n) + '</strong><span>' + label + '</span></div>').join('') +
      '</div><div class="rp-volume"><span>Carga × repetições</span><strong>' + num(sum(rows,'kg')) + ' kg</strong></div>' +
      (sum(rows,'seconds') ? '<div class="rp-volume"><span>Séries cronometradas</span><strong>' + num(sum(rows,'seconds')) + ' s</strong></div>' : '') +
      '<p class="rp-note">' + range + '</p></section>';
  }

  // Each point is one session, in chronological order. Only include values actually logged.
  function plot(points, unit) {
    const a = points.slice(-10), values = a.map(x => x[metric]);
    const lo = Math.min(...values), hi = Math.max(...values);
    const floor = lo === hi ? 0 : Math.max(0, lo - (hi-lo)*.18);
    const ceil = hi + Math.max((hi-floor)*.12, .01);
    const xy = values.map((n,i) => [a.length === 1 ? 152 : 10 + 284*i/(a.length-1), 94 - (n-floor)*80/(ceil-floor)]);
    const labels = a.map((p,i) => shortDate(p.at) + ', ' + num(values[i]) + ' ' + unit).join('. ');
    const path = 'M' + xy.map(pair => pair.join(',')).join(' L');
    return '<svg class="rp-plot" viewBox="0 0 304 110" role="img" aria-label="' + esc(labels) + '">' +
      '<defs><linearGradient id="rp-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e4c282" stop-opacity=".28"/>' +
      '<stop offset="1" stop-color="#e4c282" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="M10 18H294 M10 56H294 M10 94H294" stroke="currentColor" stroke-opacity=".14" stroke-dasharray="3 4"/>' +
      (xy.length > 1 ? '<path d="' + path + ' L294 108 L10 108 Z" fill="url(#rp-fill)"/>' +
      '<path d="' + path + '" stroke="#e4c282" stroke-width="2.5" stroke-linejoin="round" fill="none"/>' : '') +
      xy.map(([x,y],i) => '<circle cx="' + x + '" cy="' + y + '" r="' + (i===xy.length-1 ? 5 : 3.4) +
        '" fill="#e4c282" stroke="#191a1b" stroke-width="1.5"><title>' + shortDate(a[i].at) + ' · ' + num(values[i]) +
         ' ' + unit + '</title></circle>').join('') + '</svg><div class="rp-axis">' +
      (a.length === 1 ? '<span>' + shortDate(a[0].at) + '</span>' :
        '<span>' + shortDate(a[0].at) + '</span><span>' + shortDate(a[a.length-1].at) + '</span>') +
      '</div><details><summary>Ver ' + plural(a.length, 'registro', 'registros') + ' do gráfico</summary>' +
      [...a].reverse().map(p => '<div class="rp-volume"><span>' + date(p.at) + ' · ' +
        new Date(p.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) + '</span><b>' + num(p[metric]) +
        ' ' + unit + '</b></div>').join('') + '</details>';
  }

  function chart(lifts) {
    const names = [...lifts.keys()];
    if (!names.length) {
      exercise = '';
      metric = 'kg';
      return '<section class="rp-card"><h2>Evolução por exercício</h2><p class="rp-note">Registre ao menos uma série e salve o treino para ver seu primeiro ponto no gráfico.</p>' +
        '<button type="button" class="rp-link" data-rp-go="home">Ir para minha ficha' + icon('arrow-right',16) + '</button></section>';
    }
    if (!lifts.has(exercise)) exercise = names[0];
    const rows = lifts.get(exercise);
    const choices = [['kg','Maior carga'],['reps','Mais repetições'],['seconds','Maior tempo']].filter(([k]) => rows.some(p => p[k] > 0));
    if (!choices.some(([k]) => metric === k)) metric = choices[0][0];
    const points = rows.filter(p => p[metric] > 0);
    const current = points[points.length-1][metric], previous = points[points.length-2];
    const delta = previous && Math.round((current-previous[metric])*1000)/1000;
    const unit = metric === 'kg' ? 'kg' : metric === 'seconds' ? 's' : 'reps';
    const status = !previous ? 'Primeiro registro' : delta === 0 ? 'Igual ao anterior' :
      (delta > 0 ? '+' : '') + num(delta) + ' ' + unit + ' em relação à anterior';
    const record = points.reduce((best,p) => p[metric] > best[metric] ? p : best);
    return '<section class="rp-card"><h2>Evolução por exercício</h2><select id="rp-lift" aria-label="Exercício do gráfico">' +
      names.map(name => '<option' + (name === exercise ? ' selected' : '') + ' value="' + esc(name) + '">' +
        esc(name) + '</option>').join('') + '</select>' +
      (choices.length === 1 ? '<p class="rp-note">' + choices[0][1] + '</p>' :
        '<div class="rp-seg" role="group" aria-label="Métrica do gráfico">' +
        choices.map(([key,label]) => '<button type="button" data-metric="' + key + '" aria-pressed="' + (metric === key) +
          '">' + label + '</button>').join('') + '</div>') + '<div class="rp-row rp-last"><strong>' + num(current) +
      ' <small>' + unit + '</small></strong><span>' + status + '</span></div>' +
      '<p class="rp-note">Cada ponto mostra o maior valor registrado no treino para a medida escolhida.</p>' + plot(points, unit) +
      '<div class="rp-record">' + icon('trophy',18) + '<span>Recorde pessoal · ' + shortDate(record.at) +
      '</span><strong>' + num(record[metric]) + ' ' + unit + '</strong></div></section>';
  }

  function achievements(records) {
    const weeks = new Map();
    for (const r of records) {
      const key = localDay(monday(r.s.ended));
      if (!weeks.has(key)) weeks.set(key, new Set());
      weeks.get(key).add(r.day);
    }
    const categories = [
      ['Primeiro passo','1 treino concluído',records.length >= 1],
      ['Ritmo','3 dias de treino na mesma semana',[...weeks.values()].some(set => set.size >= 3)],
      ['Constância','4 semanas distintas com treino',weeks.size >= 4],
      ['Dois dígitos','10 treinos concluídos',records.length >= 10]
    ];
    return '<section class="rp-card"><div class="rp-row"><h2>Conquistas</h2><span>' + categories.filter(x => x[2]).length +
      ' / 4</span></div>' + categories.map(([title,label,done]) =>
      '<div class="rp-award' + (done ? ' rp-earned' : '') + '"><div role="img" aria-label="' +
      (done ? 'Conquistado' : 'Pendente') + '">' + icon(done ? 'trophy' : 'check',17) + '</div><div><b>' + title +
      '</b><span>' + label + '</span></div></div>').join('') + '</section>';
  }

  function returns(records, now) {
    const trainingDays = new Set(records.map(r=>r.day));
    const windows = [7,30].map(n=>{
      const start = new Date(now.getFullYear(),now.getMonth(),now.getDate()+1-n);
      const count = [...trainingDays].filter(d=>d>=localDay(start)&&d<=localDay(now)).length;
      return '<p>Últimos '+n+' dias · <strong>'+plural(count,'dia de treino','dias de treino')+'</strong></p>';
    });
    return '<section class="rp-card return-window"><h2>Frequência recente</h2>'+windows.join('')+'</section>';
  }

  LR.statsView = function () {
    const now = new Date();
    const {records, lifts} = data();
    const week = records.filter(r => r.s.ended >= +monday(now));
    return '<div class="lr-report">' + top('Minha evolução','history','Histórico') + weekCard(week,now) +
      totals(records,week,now) + chart(lifts) + returns(records, now) + achievements(records) + '</div>';
  };

  function calendar(rows, now) {
    const end = new Date(pageMonth.getFullYear(),pageMonth.getMonth()+1,0);
    const first = (pageMonth.getDay()+6)%7;
    const counts = new Map();
    rows.forEach(r => counts.set(r.day, (counts.get(r.day)||0)+1));
    const title = date(pageMonth,{month:'long',year:'numeric'});
    let html = '<section class="rp-card rp-calendar"><div class="rp-row">' +
      '<button type="button" class="rp-link" data-jump="-1" aria-label="Mês anterior">' + icon('chevron-left',20) + '</button>' +
      '<h2 aria-live="polite">' + title.charAt(0).toUpperCase() + title.slice(1) + '</h2>' +
      '<button type="button" class="rp-link" data-jump="1" aria-label="Próximo mês"' +
      (+pageMonth >= +month(now) ? ' disabled' : '') + '>' + icon('chevron-right',20) + '</button></div>' +
      '<div class="rp-grid rp-dates">' + ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(l => '<span aria-hidden="true">' + l +
        '</span>').join('') + '<i></i>'.repeat(first);
    for (let i=1; i<=end.getDate(); i++) {
      const d = new Date(pageMonth.getFullYear(),pageMonth.getMonth(),i), key = localDay(d);
      const total = counts.get(key);
      const cur = key === localDay(now) ? ' aria-current="date"' : '';
      html += total ?
        '<button type="button" data-day="' + key + '" aria-label="' + longDate(d) + ', ' + plural(total,'treino','treinos') +
        '" aria-pressed="' + (key === selectedDate) + '"' + cur + '>' + i + '</button>' :
        '<span' + cur + '>' + i + '</span>';
    }
    return html + '</div><div class="rp-legend"><span>' + plural(counts.size,'dia treinado','dias treinados') +
      '</span><button type="button" class="rp-link" id="rp-today">Mês atual</button></div></section>';
  }
  LR.historyView = function () {
    const now = new Date();
    const {records} = data();
    if (!pageMonth || !records.length) {
      pageMonth = month(now);
      selectedDate = '';
    }
    const rows = records.filter(r => r.s.ended >= +pageMonth && r.s.ended < +month(pageMonth,1));
    if (!rows.some(r => r.day === selectedDate)) selectedDate = '';
    const visible = selectedDate ? rows.filter(r => r.day===selectedDate) : rows;
    let html = '<div class="lr-report">' + top('Histórico','stats','Evolução') + calendar(rows,now) +
      '<div class="rp-row rp-list-title"><h2>' + (selectedDate ? date(visible[0].s.ended,{day:'numeric',month:'long'}) :
          'Treinos do mês') + '</h2>' + (selectedDate ? '<button type="button" class="rp-link" id="rp-unfilter">Ver todo o mês</button>' :
            '<span>' + plural(visible.length,'sessão','sessões') + '</span>') + '</div>';
    if (!visible.length) {
      html += '<section class="rp-card"><h2>' + (records.length ? 'Sem registros neste mês' : 'Sua primeira sessão') +
        '</h2><p class="rp-note">' + (records.length ? 'Navegue pelas setas para rever os outros meses.' :
        'Ao finalizar um treino, ele aparece aqui. Toque em um dia marcado para consultar os detalhes.') +
        '</p><button type="button" class="rp-link" data-rp-go="home">Ir para minha ficha' + icon('arrow-right',16) + '</button></section>';
    }
    for (const r of visible) {
      const d = new Date(r.s.ended);
      html += '<button type="button" class="rp-card rp-session" data-rp-session="' + esc(r.s.id) + '"><span class="rp-stamp">' +
        '<strong>' + pad(d.getDate()) + '</strong>' + d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) +
        '</span><span class="rp-info"><b>' + esc(r.s.name || 'Treino') + '</b><span>' +
        plural(r.done, 'exercício','exercícios') + ' · ' + plural(r.sets,'série','séries') +
        '</span></span>' + icon('chevron-right',18) + '</button>';
    }
    return html + '</div>';
  };

  // Replace only this region when filtering so other panels and the document scroll remain intact.
  function update(view, bind, focus) {
    const root = document.querySelector('.lr-report');
    if (!root) return;
    const y = window.scrollY;
    root.outerHTML = view();
    bind();
    const target = $(focus);
    if (target && !target.disabled) target.focus({preventScroll:true});
    window.scrollTo({top:y, behavior:'instant'});
  }
  function bindLinks() {
    document.querySelectorAll('.lr-report [data-rp-go]').forEach(el => {
      el.addEventListener('click', () => LR.go(el.dataset.rpGo));
    });
  }
  LR.statsBind = function () {
    bindLinks();
    const refresh = selector => update(LR.statsView,LR.statsBind,selector);
    $('#rp-goal').addEventListener('change', e => {
      LR.state.goal = Number(e.target.value);
      LR.save();
      refresh('#rp-goal');
    });
    $('#rp-lift')?.addEventListener('change', e => {
      exercise = e.target.value;
      refresh('#rp-lift');
    });
    document.querySelectorAll('.lr-report [data-period], .lr-report [data-metric]').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.period) {
          period = el.dataset.period;
          refresh('[data-period="' + period + '"]');
        } else {
          metric = el.dataset.metric;
          refresh('[data-metric="' + metric + '"]');
        }
      });
    });
  };
  LR.historyBind = function () {
    bindLinks();
    const refresh = selector => update(LR.historyView,LR.historyBind,selector);
    document.querySelectorAll('.lr-report [data-rp-session]').forEach(el => {
      el.addEventListener('click', () => LR.summary(el.dataset.rpSession));
    });
    document.querySelectorAll('.lr-report [data-day]').forEach(el => {
      el.addEventListener('click', () => {
        selectedDate = selectedDate === el.dataset.day ? '' : el.dataset.day;
        refresh('[data-day="' + el.dataset.day + '"]');
      });
    });
    document.querySelectorAll('.lr-report [data-jump]').forEach(el => {
      el.addEventListener('click', () => {
        const next = month(pageMonth,Number(el.dataset.jump));
        if (next > month(new Date())) return;
        pageMonth = next;
        selectedDate = '';
        refresh(+next === +month(new Date()) ? '[data-jump="-1"]' : '[data-jump="' + el.dataset.jump + '"]');
      });
    });
    $('#rp-today').addEventListener('click', () => {
      pageMonth = month(new Date());
      selectedDate = '';
      refresh('#rp-today');
    });
    $('#rp-unfilter')?.addEventListener('click', () => {
      selectedDate = '';
      refresh('[data-day]');
    });
  };
})(window.LR = window.LR || {});
