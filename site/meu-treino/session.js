/* Sessão em andamento. O relógio usa tempo absoluto, inclusive ao suspender o navegador. */
(function () {
  'use strict';
  const LR = window.LR = window.LR || {};
  const esc = value => LR.esc(String(value ?? ''));
  const icon = (name, size = 20) => LR.icon(name, size);
  const pad = n => String(n).padStart(2, '0');
  const elapsed = seconds => (seconds >= 3600 ? Math.floor(seconds / 3600) + ':' : '') +
    pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60);
  const timed = ex => /s\s*$/i.test(ex.reps);
  const doneCount = ex => ex.logs.filter(row => row.done).length;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const completed = a => a.exercises.reduce((n, ex) => n + doneCount(ex), 0);
  const total = a => a.exercises.reduce((n, ex) => n + ex.logs.length, 0);
  function secondsFor(a) {
    const n = a.restSecs?.[a.focus] || parseInt(a.exercises[a.focus].rest, 10) || 60;
    return clamp(Math.round(n) || 60, 15, 600);
  }
  function remaining(timer) {
    if (!timer) return 0;
    return clamp(timer.paused ? timer.remainingMs : timer.deadline - Date.now(), 0, 600000);
  }
  function previous(ex) {
    for (const s of LR.state.history || []) {
      const match = s.exercises?.find(e => e.name === ex.name && timed(e) === timed(ex) && e.logs?.some(x => x.done));
      if (match) return match;
    }
    return null;
  }
  function seriesRow(row, i, last, isTime, showPrior) {
    const n = i + 1, unit = isTime ? 'Segundos' : 'Repetições';
    const prior = last?.logs[i];
    const hint = prior?.done ? (prior.kg !== '' && prior.kg != null ? String(prior.kg).replace('.', ',')+' × ' : '') +
      prior.reps + (isTime ? ' s' : '') : '';
    return `<div class="ts-grid ts-row${showPrior ? '' : ' ts-fresh'}${row.done ? ' is-done' : ''}">
      <span class="ts-number">${n}</span>
      ${!showPrior?'':hint ? `<button class="ts-prior" type="button" data-copy="${i}" aria-label="Repetir série ${n} do último treino, ${esc(hint)}" ${row.done ? 'disabled' : ''}>${esc(hint)}</button>` : '<span class="ts-blank">—</span>'}
      <input aria-label="Carga em kg, série ${n}" data-field="kg" enterkeyhint="next" data-index="${i}" autocomplete="off" inputmode="decimal" maxlength="9" placeholder="–" value="${esc(String(row.kg ?? '').replace('.', ','))}" ${row.done ? 'readonly' : ''}>
      <input aria-label="${unit}, série ${n}" data-field="reps" enterkeyhint="done" data-index="${i}" autocomplete="off" inputmode="numeric" maxlength="5" placeholder="–" value="${esc(row.reps)}" ${row.done ? 'readonly' : ''}>
      <button type="button" data-log="${i}" class="ts-check" aria-pressed="${Boolean(row.done)}" aria-label="${row.done ? 'Desmarcar' : 'Concluir'} série ${n}">${icon('check', 20)}</button>
    </div>`;
  }
  function restPanel() {
    return `<section class="ts-rest" aria-label="Cronômetro de descanso">
      <div class="ts-rest-left">
        <svg class="ts-dial" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="29"/><circle class="ts-arc" cx="32" cy="32" r="29" pathLength="100" stroke-dasharray="100 100"/>
        </svg>
        <button type="button" data-ts="toggle" aria-label="Iniciar descanso">
          <span data-play>${icon('play', 19)}</span><span data-pause hidden>${icon('pause', 19)}</span>
        </button>
      </div>
      <div class="ts-clock"><span data-rest-label role="status">Descanso</span><strong data-rest role="timer">00:00</strong></div>
      <div class="ts-adjust">
        <button type="button" data-ts="minus" aria-label="−15s de descanso">−15s</button>
        <button type="button" data-ts="plus" aria-label="+15s de descanso">+15s</button>
      </div>
      <button type="button" data-ts="skip" hidden>Pular</button>
    </section>`;
  }
  function picker(a) {
    return `<dialog class="ts-modal" id="ts-picker" aria-labelledby="ts-list-title">
      <div class="ts-modal-head"><h3 id="ts-list-title">Exercícios</h3>
      <button type="button" data-ts="close" aria-label="Fechar lista">${icon('x')}</button></div>
      ${a.exercises.map((e, i) => `<button type="button" data-pick="${i}" ${i === a.focus ? 'aria-current="true"' : ''}>
        <span>${pad(i+1)}</span><strong>${esc(e.name)}</strong><span>${doneCount(e)}/${e.logs.length}</span></button>`).join('')}
      </dialog>`;
  }
  function confirmation(done, count) {
    return `<dialog class="ts-modal" id="ts-confirm" aria-labelledby="ts-ending" aria-describedby="ts-confirmation">
      <h3 id="ts-ending">Encerrar treino?</h3>
      <p id="ts-confirmation">${done === 1 ? 'Você marcou uma série' : 'Você marcou ' + done + ' séries'} de ${count}. O histórico vai incluir somente as séries concluídas.</p>
      <button type="button" class="btn primary" data-ts="confirm">Salvar treino parcial</button>
      <button type="button" class="btn ghost" data-ts="close" autofocus>Continuar treino</button>
    </dialog>`;
  }
  LR.sessionView = function () {
    const a = LR.state.active;
    if (!a?.exercises?.length) return '<p class="muted">Nenhum treino em andamento.</p>';
    if (!Number.isInteger(a.focus) || !a.exercises[a.focus]) a.focus = 0;
    const ex = a.exercises[a.focus], past = previous(ex), done = completed(a), count = total(a);
    const pct = Math.round(done / count * 100);
    const repeatIndex = ex.logs.findIndex((row,i) => !row.done && !row.kg && !row.reps && ex.logs[i-1]?.done);
    const from = repeatIndex > 0 ? ex.logs[repeatIndex-1] : null;
    const amount = from ? (from.kg ? from.kg.replace('.', ',') + ' kg × ' : '') + from.reps + (timed(ex) ? ' s' : ' rep.') : '';
    const last = a.focus === a.exercises.length - 1;
    const missing = a.exercises.findIndex(e => doneCount(e) < e.logs.length);
    const next = last ? missing : a.focus + 1;
    return `<section id="ts-session" aria-label="Treino em andamento">
      <div class="ts-summary">
        <button type="button" data-ts="home" aria-label="Voltar ao início e manter treino em andamento">${icon('chevron-left')}</button>
        <div><span class="ts-kicker">${a.replay?'Repetindo treino':'Treino em andamento'}</span><h1>${esc(a.name)}</h1></div>
        <span class="ts-elapsed">${icon('timer', 15)}<span role="timer" data-elapsed>00:00</span></span>
      </div>
      <div class="ts-progress">
        <progress value="${done}" max="${count}" aria-label="Progresso da sessão"></progress>
        <span>${done}/${count} séries</span><b>${pct}%</b>
      </div>
      <article class="ts-card">
        <header class="ts-head">
          <span class="ts-kicker">Exercício ${pad(a.focus + 1)} / ${pad(a.exercises.length)}</span>
          <button type="button" data-ts="list" aria-label="Lista de exercícios" aria-haspopup="dialog">${icon('list', 18)} Lista</button>
        </header>
        <h2 tabindex="-1">${esc(ex.name)}</h2>
        <p class="ts-target">${ex.logs.length} ${ex.logs.length === 1 ? 'série' : 'séries'} · ${esc(ex.reps)}${timed(ex) ? '' : ' rep.'}${ex.rest ? ' · ' + esc(ex.rest) + ' de descanso' : ''}</p>
        ${LR.motionLink?.(ex.name)||''}
        <div class="ts-grid ts-labels${past?'':' ts-fresh'}" aria-hidden="true"><span>Série</span>${past?'<span>Anterior</span>':''}<span>kg</span><span>${timed(ex) ? 'Seg.' : 'Rep.'}</span><span>Feito</span></div>
        ${ex.logs.map((row, i) => seriesRow(row, i, past, timed(ex), Boolean(past))).join('')}
        ${from ? `<button type="button" class="ts-repeat" data-repeat="${repeatIndex}" aria-label="Repetir na ${repeatIndex+1}ª · ${esc(amount)} e concluir a série">${icon('check',18)} Repetir na ${repeatIndex+1}ª · ${esc(amount)}</button>` : ''}
        <p class="ts-caption">${past ? 'Toque no valor anterior para copiá-lo. Confira e marque a série.' : 'Carga opcional. Marque a série para iniciar o descanso.'}</p>
        <p class="ts-error" role="alert" hidden></p>
      </article>
      ${restPanel()}
      <div class="ts-actions">
        ${a.focus > 0 ? `<button type="button" data-pick="${a.focus-1}" class="btn ghost" aria-label="Exercício anterior">${icon('chevron-left')}</button>` : ''}
        ${done === count ? `<button type="button" data-ts="end" class="btn primary">Concluir treino ${icon('check')}</button>` :
          next === a.focus ? '<button type="button" data-ts="list" class="btn ghost">Ver exercícios</button>' :
          `<button type="button" data-pick="${next}" class="btn primary">${last ? 'Voltar às pendências' : 'Próximo exercício'} ${icon('arrow-right')}</button>`}
      </div>
      ${done < count ? '<button type="button" class="ts-end" data-ts="end">Encerrar treino</button>' : ''}
      ${picker(a)}${confirmation(done,count)}
    </section>`;
  };
  function timerState(root, a) {
    const t = a.timer, ms = remaining(t), live = ms > 0;
    const seconds = live ? Math.ceil(ms / 1000) : t ? 0 : secondsFor(a);
    const label = live ? t.paused ? 'Pausado' : 'Descanso' : t ? 'Tempo esgotado' : 'Descanso';
    const set = (s, value) => {
      const node = root.querySelector(s);
      if (node.textContent !== value) node.textContent = value;
    };
    set('[data-elapsed]', elapsed(Math.max(0, Math.floor((Date.now() - a.started) / 1000))));
    set('[data-rest]', elapsed(seconds));
    set('[data-rest-label]', label);
    const running = live && !t.paused;
    root.querySelector('[data-play]').hidden = running;
    root.querySelector('[data-pause]').hidden = !running;
    const toggle = root.querySelector('[data-ts="toggle"]');
    toggle.setAttribute('aria-label', (running ? 'Pausar' : live ? 'Retomar' : 'Iniciar') + ' descanso');
    const skip=root.querySelector('[data-ts="skip"]');
    skip.hidden = !t;
    if (t) set('[data-ts="skip"]',live?'Pular':'Zerar');
    root.querySelector('.ts-arc').setAttribute('stroke-dasharray', (live ? 100 * ms / t.base : t ? 0 : 100) + ' 100');
    root.querySelector('[data-ts="minus"]').disabled = live ? seconds <= 1 : secondsFor(a) <= 15;
    root.querySelector('[data-ts="plus"]').disabled = live ? seconds >= 600 : secondsFor(a) >= 600;
  }
  LR.sessionTick = function () {
    const root = document.getElementById('ts-session'), a = LR.state.active;
    if (root && a?.exercises?.length) timerState(root, a);
  };
  function activate(a, series = null) {
    const base = secondsFor(a) * 1000;
    a.timer = {base, deadline: Date.now() + base, paused: false, exercise: a.focus, series};
  }
  function adjustTimer(a, action) {
    const t = a.timer, ms = remaining(t);
    if (action === 'skip') a.timer = null;
    else if (action === 'toggle') {
      if (!ms) activate(a);
      else if (t.paused) { t.deadline = Date.now() + ms; t.paused = false; }
      else { t.remainingMs = ms; t.paused = true; }
    } else {
      const delta = action === 'plus' ? 15 : -15;
      if (ms > 0) {
        const adjusted = clamp(ms + delta * 1000, 1000, 600000);
        t.base = Math.max(t.base, adjusted);
        if (t.paused) t.remainingMs = adjusted;
        else t.deadline = Date.now() + adjusted;
      } else {
        a.timer = null;
        if (!Array.isArray(a.restSecs)) a.restSecs = [];
        a.restSecs[a.focus] = clamp(secondsFor(a) + delta, 15, 600);
      }
    }
    LR.save();
    LR.sessionTick();
  }
  LR.sessionBind = function () {
    const root = document.getElementById('ts-session'), a = LR.state.active;
    if (!root || !a || root.dataset.bound) return;
    root.dataset.bound = 'true';
    const ex = a.exercises[a.focus], past = previous(ex), error = root.querySelector('.ts-error');
    const redraw = selector => {
      LR.save();
      const y = window.scrollY;
      LR.render();
      const el = document.querySelector('#ts-session ' + selector);
      if (el) {
        window.scrollTo(0, selector === 'h2' ? 0 : y);
        el.focus({preventScroll: true});
      }
    };
    const mark = i => {
      const row = ex.logs[i];
      const invalid = (field, msg) => {
        const input = root.querySelector(`[data-field="${field}"][data-index="${i}"]`);
        error.hidden = false;
        error.textContent = msg;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        input.select();
      };
      if (row.done) {
        row.done = false;
        if (a.timer?.exercise === a.focus && a.timer.series === i) a.timer = null;
      } else {
        const kg = String(row.kg ?? '').trim().replace(',', '.');
        const reps = String(row.reps ?? '').trim();
        if (kg && !/^(?:\d{1,4}(?:\.\d{1,3})?|\.\d{1,3})$/.test(kg))
          return invalid('kg','Confira a carga. Use apenas números, como 12,5.');
        if (!/^\d{1,5}$/.test(reps) || +reps < 1)
          return invalid('reps',timed(ex) ? 'Informe o tempo em segundos inteiros, acima de zero.' : 'Digite quantas repetições fez. Use um número inteiro, como 8.');
        row.kg = kg ? String(+kg) : '';
        row.reps = String(+reps);
        row.done = true;
        if (completed(a) < total(a)) activate(a, i);
        else a.timer = null;
      }
      redraw(`[data-log="${i}"]`);
    };
    root.addEventListener('input', e => {
      const input = e.target;
      if (!input.matches('input[data-field]')) return;
      const row = ex.logs[+input.dataset.index];
      if (row.done) return;
      row[input.dataset.field] = input.value;
      const repeat = root.querySelector('[data-repeat="'+input.dataset.index+'"]');
      if (repeat) repeat.hidden = Boolean(row.kg || row.reps);
      input.removeAttribute('aria-invalid');
      error.hidden = true;
      LR.save();
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || !e.target.matches('input[data-field]')) return;
      e.preventDefault();
      const i = +e.target.dataset.index;
      if (ex.logs[i].done) return;
      if (e.target.dataset.field === 'kg') root.querySelector(`[data-field="reps"][data-index="${i}"]`).focus();
      else mark(i);
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled || a !== LR.state.active) return;
      const {ts, log, pick, copy, repeat} = b.dataset;
      if (repeat !== undefined) {
        const i=Number(repeat), target=ex.logs[i], from=ex.logs[i-1];
        if (!from?.done || !target || target.done || target.kg || target.reps) return;
        target.kg=from.kg; target.reps=from.reps;
        return mark(i);
      }
      if (pick !== undefined) {
        b.closest('dialog')?.close();
        a.focus = +pick;
        return redraw('h2');
      }
      if (log !== undefined) return mark(+log);
      if (copy !== undefined) {
        const prior = past?.logs[+copy];
        if (prior?.done && !ex.logs[+copy].done) {
          ex.logs[+copy].kg = prior.kg;
          ex.logs[+copy].reps = prior.reps;
          redraw(`[data-log="${+copy}"]`);
        }
        return;
      }
      if (ts === 'list') return root.querySelector('#ts-picker').showModal();
      if (ts === 'close') return b.closest('dialog').close();
      if (ts === 'home') return LR.go('home');
      if (ts === 'end') {
        if (!completed(a)) return LR.toast('Conclua ao menos uma série para salvar o treino.');
        if (completed(a) < total(a)) return root.querySelector('#ts-confirm').showModal();
        return LR.finish();
      }
      if (ts === 'confirm') {
        b.closest('dialog').close();
        return LR.finish();
      }
      if (['toggle','minus','plus','skip'].includes(ts)) adjustTimer(a, ts);
    });
    LR.sessionTick();
  };
})();
