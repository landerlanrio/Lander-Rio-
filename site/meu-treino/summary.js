// Apenas dados locais. O arquivo só é enviado pelo menu do próprio aparelho.
(function (LR) {
  'use strict';
  const fmt = n => n.toLocaleString('pt-BR', {maximumFractionDigits: 2});
  const esc = s => LR.esc(String(s));
  const timed = e => /s\s*$/i.test(e.reps);
  const validNumber = value => {
    const n = Number(String(value).replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const complete = e => e.logs.map((v, i) => ({
    index: i + 1, kg: validNumber(v.kg), count: validNumber(v.reps), done: v.done
  })).filter(l => l.done && l.count);
  const max = (logs, key) => logs.reduce((m, l) => Math.max(m, l[key]), 0);
  const countText = (n, clock) => fmt(n) + (clock ? ' s' : n === 1 ? ' repetição' : ' repetições');
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));

  // Compare o mesmo exercício e a mesma unidade, ignorando séries pendentes e treinos posteriores.
  function compare(e, logs, older) {
    const clock = timed(e);
    const rounds = older.map(s => s.exercises
      .filter(p => p.name === e.name && timed(p) === clock)
      .flatMap(complete)).filter(a => a.length);
    if (!rounds.length) return {note: 'Primeiro registro deste exercício.'};
    const kg = max(logs, 'kg'), lastKg = max(rounds[0], 'kg');
    const all = rounds.flat();
    const pr = max(all, 'kg');
    if (kg && lastKg && kg !== lastKg) {
      return {
        note: 'Carga máxima da sessão · ' + signed(kg - lastKg) + ' kg (antes ' + fmt(lastKg) + ' kg).',
        record: kg > pr ? 'Recorde de carga' : ''
      };
    }
    const atKg = sets => max(sets.filter(l => l.kg === kg), 'count');
    const previous = rounds.map(atKg).find(n => n > 0);
    const best = atKg(logs), peak = atKg(all);
    const label = kg ? ' com ' + fmt(kg) + ' kg' : ' sem carga anotada';
    let note = 'Sem registro anterior' + label + '.';
    if (previous) {
      const delta = best - previous;
      const change = delta ? signed(delta) + (clock ? ' s' : ' rep.') : 'igual ao anterior';
      note = 'Melhor série' + label + ' · ' + change + ' (antes ' + countText(previous, clock) + ').';
    }
    return {note, record: peak && best > peak ? (clock ? 'Recorde de tempo' : 'Recorde de repetições') + label : ''};
  }

  function summary(s) {
    const history = LR.state.history;
    const pos = history.findIndex(h => h.id === s.id);
    const older = pos >= 0 ? history.slice(pos + 1) : history.filter(h => h.ended < s.ended);
    const items = [];
    let planned = 0, done = 0, volume = 0, reps = 0, seconds = 0;
    s.exercises.forEach(e => {
      const logs = complete(e);
      planned += e.logs.length;
      if (!logs.length) return;
      logs.forEach(l => {
        done++;
        if (timed(e)) seconds += l.count;
        else { reps += l.count; volume += l.kg * l.count; }
      });
      items.push({e, logs, ...compare(e, logs, older)});
    });
    const date = new Date(s.ended).toLocaleDateString('pt-BR', {day:'2-digit', month:'long', year:'numeric'});
    const duration = Math.max(0, Math.floor((s.ended - s.started) / 1000));
    const time = duration < 60 ? duration + ' s' : duration < 3600 ? Math.floor(duration / 60) + ' min' :
      Math.floor(duration / 3600) + 'h' + String(Math.floor(duration / 60) % 60).padStart(2, '0');
    return {items, planned, done, volume, reps, seconds, date, time};
  }

  function itemView({e, logs, note, record}) {
    return '<li><h3>' + esc(e.name) + '</h3>' + (record ?
      '<span class="lr-recap-badge">' + LR.icon('trophy', 16) + esc(record) + '</span>' : '') +
      '<ul class="lr-recap-sets">' + logs.map(l =>
        '<li><small>S' + l.index + '</small>' + (l.kg ? fmt(l.kg) + ' kg × ' : '') +
        countText(l.count, timed(e)) + '</li>').join('') +
      '</ul><p>' + esc(note) + '</p></li>';
  }

  LR.summaryView = s => {
    const m = summary(s);
    const caption = m.reps ? fmt(m.reps) + ' rep.' : fmt(m.seconds) + ' s';
    const extra = m.volume ? fmt(m.volume) + ' kg' : caption;
    const label = m.volume ? 'Volume' : m.reps ? 'Repetições' : 'Por tempo';
    return `<section class="lr-recap" aria-label="Resumo do treino">
      <div class="lr-recap-intro">
        <span class="eyebrow">${LR.icon('check', 16)} Treino registrado</span>
        <h1>${esc(s.name)}</h1><p>${esc(m.date)}</p>
        <dl><div><dt>Duração</dt><dd>${m.time}</dd></div>
        <div><dt>Séries</dt><dd>${m.done}<small> / ${m.planned}</small></dd></div>
        <div><dt>${label}</dt><dd>${extra}</dd></div></dl>
        ${m.volume ? '<p class="lr-recap-info">O volume soma carga × repetições das séries com peso registrado. Séries por tempo ficam de fora.</p>' : ''}
      </div>
      ${LR.state.active?'':`<button class="btn ghost" type="button" id="repeat-session">${LR.icon('history',18)} Repetir este treino</button>`}
      <div class="lr-recap-export panel">
        <button type="button" class="lr-recap-thumb" aria-expanded="false" aria-label="Ampliar prévia do cartão">
          <canvas width="1080" height="1920" aria-label="Resumo para Stories"></canvas>
        </button>
        <div class="lr-recap-options"><h2>Seu treino nos Stories</h2>
          <p>Toque no cartão para ampliar. Você escolhe se quer compartilhar.</p>
          <button type="button" class="btn primary" data-recap-share hidden>${LR.icon('share-2', 18)} Compartilhar</button>
          <button type="button" class="btn ghost" data-recap-save>${LR.icon('download', 18)} Baixar cartão</button>
          <p role="status" data-recap-status></p>
        </div>
      </div>
      <div class="lr-recap-detail">
        <h2>Séries concluídas</h2>
        <ol>${m.items.map(itemView).join('')}</ol>
        <button type="button" class="btn primary" data-recap-go="stats">Ver minha evolução ${LR.icon('chevron-right', 18)}</button>
        <button type="button" class="btn ghost" data-recap-go="history">${LR.icon('history', 18)} Histórico de treinos</button>
      </div>
      <button type="button" class="lr-recap-remove" data-recap-remove>Apagar este treino</button>
      <dialog aria-labelledby="recap-delete-title">
        <h2 id="recap-delete-title">Apagar este treino?</h2>
        <p>O registro sairá do histórico deste aparelho e os indicadores serão recalculados. Essa ação é definitiva.</p>
        <button type="button" class="btn primary" data-recap-keep autofocus>Manter treino</button>
        <button type="button" class="btn ghost" data-recap-confirm>Apagar definitivamente</button>
      </dialog>
    </section>`;
  };

  // Canvas local em 9:16. O cartão não recebe o perfil, a alimentação ou os dados de contato.
  function paint(canvas, s, m, logo) {
    const ctx = canvas.getContext('2d');
    const gold = '#e4c282', ivory = '#f6f4ee', dim = '#cbc9c4';
    const text = (value, x, y, size, weight, color, width = 904, align = 'left') => {
      ctx.fillStyle = color;
      ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
      ctx.textAlign = align;
      ctx.fillText(value, x, y, width);
    };
    const rule = y => {
      ctx.fillStyle = '#434441'; ctx.fillRect(88, y, 904, 2);
    };
    const bg = ctx.createRadialGradient(800, 820, 60, 640, 950, 1080);
    bg.addColorStop(0, '#302d26'); bg.addColorStop(.56, '#171819'); bg.addColorStop(1, '#0b0c0e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1920);
    if (logo && logo.naturalWidth) ctx.drawImage(logo, 88, 212, 76, 76);
    text('LANDERLAN RIO', logo && logo.naturalWidth ? 188 : 88, 262, 40, 800, ivory);
    text('PERFORMANCE CULTURE', 992, 258, 25, 600, gold, 343, 'right');
    rule(327);
    text(m.date.toUpperCase(), 88, 426, 32, 600, gold);
    const [main, ...detail] = s.name.split(' · ');
    text(main, 84, 536, 90, 800, ivory);
    text(detail.join(' · ') || 'Treino registrado', 88, 602, 43, 500, dim);
    const from = -Math.PI / 2, tau = 2 * Math.PI;
    const arc = (r, end, color, width) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.arc(540, 1010, r, from, from + tau * end); ctx.stroke();
    };
    arc(286, 1, '#3f3f3c', 15);
    arc(286, m.done / Math.max(1, m.planned), gold, 15);
    for (let i = 0; i < 60; i++) {
      ctx.save(); ctx.translate(540, 1010); ctx.rotate(tau * i / 60);
      ctx.fillStyle = i % 5 ? '#575448' : gold;
      ctx.fillRect(-1.5, -332, 3, i % 5 ? 10 : 18); ctx.restore();
    }
    text(m.done, 540, 1050, 206, 800, ivory, 388, 'center');
    text('DE ' + m.planned + (m.planned === 1 ? ' SÉRIE' : ' SÉRIES'), 540, 1134, 36, 600, gold, 408, 'center');
    rule(1427);
    const last = m.volume ? fmt(m.volume) + ' kg' : m.reps ? fmt(m.reps) : fmt(m.seconds) + ' s';
    const groups = [['DURAÇÃO', m.time], ['EXERCÍCIOS', m.items.length],
      [m.volume ? 'VOLUME' : m.reps ? 'REPETIÇÕES' : 'POR TEMPO', last]];
    groups.forEach(([label, value], i) => {
      const x = [88, 521, 992][i], a = ['left','center','right'][i];
      text(label, x, 1507, 27, 600, dim, 265, a);
      text(value, x, 1587, 59, 800, ivory, 305, a);
    });
    rule(1650);
    text('LANDERLAN RIO', 88, 1722, 34, 600, gold, 425);
    text('landerrio.com.br', 992, 1722, 32, 500, dim, 425, 'right');
  }

  LR.summaryBind = s => {
    const repeat = document.getElementById('repeat-session');
    if (repeat) repeat.onclick = () => LR.repeatSession(s.id);
    const root = document.querySelector('.lr-recap');
    if (!root) return;
    const $ = sel => root.querySelector(sel);
    const on = (sel, handler) => $(sel).addEventListener('click', handler);
    root.querySelectorAll('[data-recap-go]').forEach(b => b.addEventListener('click', () => LR.go(b.dataset.recapGo)));
    const dialog = $('dialog');
    on('[data-recap-remove]', () => dialog.showModal());
    on('[data-recap-keep]', () => dialog.close());
    on('[data-recap-confirm]', () => {
      dialog.close();
      const history = LR.state.history, i = history.findIndex(h => h.id === s.id);
      if (i < 0) return LR.go('history');
      const [session] = history.splice(i, 1);
      if (LR.save() === false) {
        history.splice(i, 0, session);
        return LR.toast('Não foi possível salvar a exclusão.');
      }
      LR.go('history');
      LR.toast('Treino apagado.');
    });
    const canvas = $('canvas'), thumb = $('.lr-recap-thumb'), m = summary(s);
    const save = $('[data-recap-save]'), share = $('[data-recap-share]'), status = $('[data-recap-status]');
    const logo = document.getElementById('brand-logo');
    const date = new Date(s.ended);
    const stamp = [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n => String(n).padStart(2,'0')).join('-');
    const name = 'Landerlan-Rio-' + stamp + '.png';
    const draw = image => {
      paint(canvas, s, m, image);
      // Quando a imagem local estiver em outra origem, refaça sem incorporá-la.
      try { canvas.getContext('2d').getImageData(0, 0, 1, 1); }
      catch { canvas.width = 1080; paint(canvas, s, m, null); }
    };
    draw(logo);
    if (logo && !logo.complete) logo.addEventListener('load', () => { if (canvas.isConnected) draw(logo); }, {once:true});
    on('.lr-recap-thumb', () => {
      const large = $('.lr-recap-export').classList.toggle('lr-recap-expanded');
      thumb.setAttribute('aria-expanded', String(large));
      thumb.setAttribute('aria-label', large ? 'Reduzir prévia do cartão' : 'Ampliar prévia do cartão');
      thumb.scrollIntoView({block:'nearest'});
    });
    const download = () => {
      try {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = name;
        document.body.append(link); link.click(); link.remove();
        status.textContent = 'PNG de 1080 × 1920 px. Confira os downloads do navegador.';
      } catch { status.textContent = 'Para salvar, abra a prévia e mantenha o dedo sobre ela.'; }
    };
    save.addEventListener('click', download);
    if (navigator.share && navigator.canShare && typeof File !== 'undefined') {
      // Prepare o arquivo antes do toque para manter a ativação exigida pelo Safari.
      const prepare = () => canvas.toBlob(blob => {
        if (!blob || !canvas.isConnected) return;
        const file = new File([blob], name, {type:'image/png'});
        const data = {files:[file]};
        if (!navigator.canShare(data)) return;
        share.hidden = false;
        share.onclick = async () => {
          try { await navigator.share(data); }
          catch (e) {
            if (e.name !== 'AbortError') status.textContent = 'Baixe o cartão e abra no aplicativo de sua preferência.';
          }
        };
      }, 'image/png');
      if (logo && !logo.complete) {
        logo.addEventListener('load', prepare, {once:true});
        logo.addEventListener('error', prepare, {once:true});
      } else prepare();
    }
  };
})(window.LR = window.LR || {});
