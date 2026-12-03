'use strict';
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const fmt = (n, d = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: d });
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9%\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const sanitize = s => s.normalize('NFC').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const store = {
    get(key, fallback) { try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); } catch { return fallback; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {  } },
    del(key) { try { localStorage.removeItem(key); } catch {  } }
  };
  const KEYS = { subs: 'prov:submissions', challenge: 'prov:challenge', quizBest: 'prov:quizBest' };
  function h(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'dataset') Object.assign(n.dataset, v);
      else n.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of kids.flat()) {
      if (c == null || c === false) continue;
      n.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return n;
  }
  function svgEl(tag, attrs = {}, parent) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  }
  function icon(name, cls = '') {
    const s = svgEl('svg', { class: `icon ${cls}`.trim(), 'aria-hidden': 'true', focusable: 'false', viewBox: '0 0 24 24' });
    svgEl('use', { href: `#i-${name}` }, s);
    return s;
  }
  function dotsEl(score, max = 5) {
    const wrap = h('span', { class: 'dots', role: 'img', 'aria-label': `Сила доказательств: ${score} из ${max}` });
    for (let i = 0; i < max; i++) wrap.append(h('i', { class: i < score ? 'on' : '', 'aria-hidden': 'true' }));
    return wrap;
  }
  const toastBox = $('#toasts');
  function toast(msg, { type = 'info', actionLabel, onAction, duration } = {}) {
    while (toastBox.children.length >= 3) toastBox.firstChild.remove();
    const icons = { success: 'check', error: 'alert', info: 'info' };
    const t = h('div', { class: `toast toast--${type}`, role: 'status' },
      icon(icons[type] || 'info'),
      h('p', { class: 'toast__msg', text: msg }));
    let timer = 0;
    const dismiss = () => {
      if (!t.isConnected || t.classList.contains('is-leaving')) return;
      clearTimeout(timer);
      t.classList.add('is-leaving');
      setTimeout(() => t.remove(), 300);
    };
    if (actionLabel && onAction) {
      t.append(h('button', { class: 'toast__action', type: 'button', text: actionLabel }));
      t.lastChild.addEventListener('click', () => { onAction(); dismiss(); });
    }
    const close = h('button', { class: 'toast__close', type: 'button', 'aria-label': 'Закрыть уведомление' }, icon('close'));
    close.addEventListener('click', dismiss);
    t.append(close);
    toastBox.append(t);
    timer = setTimeout(dismiss, duration || (actionLabel ? 6500 : 4200));
  }
  const VERDICTS = {
    myth: { label: 'Миф', icon: 'x', cls: 'myth' },
    partial: { label: 'Частично', icon: 'tilde', cls: 'partial' },
    truth: { label: 'Правда', icon: 'check', cls: 'truth' }
  };
  const CATS = {
    food: { label: 'Питание', icon: 'apple' },
    immunity: { label: 'Иммунитет', icon: 'shield' },
    brain: { label: 'Мозг', icon: 'bulb' },
    sleep: { label: 'Сон', icon: 'moon' },
    move: { label: 'Движение', icon: 'trend' },
    vision: { label: 'Зрение', icon: 'eye' }
  };
  const MYTHS = [
    { id: 'brain10', num: 1, cat: 'brain', verdict: 'myth', short: 'Мозг на 10%',
      statement: 'Человек использует мозг только на 10%',
      explain: 'Нейровизуализация (фМРТ, ПЭТ) показывает: активны все отделы мозга — просто в разное время и с разной интенсивностью. Даже во сне мозг работает целиком. «Спящих 90%» не существует: миф родился из искажённых цитат учёных начала XX века.',
      source: 'Nature Reviews Neuroscience; Scientific American', evidence: 5,
      keywords: ['10%', '10 %', 'десять процентов', 'мозг на', 'процентов мозга'] },
    { id: 'water8', num: 2, cat: 'food', verdict: 'partial', short: '8 стаканов воды',
      statement: 'Каждому нужно ровно 8 стаканов воды в день',
      explain: 'Универсальной нормы нет: потребность зависит от веса, активности, климата и рациона. Часть воды мы получаем из еды и напитков. Ориентир — жажда и светлый цвет мочи. «8×8» — упрощение рекомендации 1945 года, где учитывалась и вода из пищи.',
      source: 'U.S. National Academies (IOM), 2004; Mayo Clinic', evidence: 4,
      keywords: ['8 стакан', 'восемь стакан', 'воды в день', '2 литра', 'два литра', 'натощак', 'метаболизм'] },
    { id: 'vaccine', num: 3, cat: 'immunity', verdict: 'myth', short: 'Прививки и аутизм',
      statement: 'Вакцины вызывают аутизм',
      explain: 'Статья Уэйкфилда 1998 года отозвана Lancet и признана фальсификацией. Исследования с участием более 1,2 млн детей (в т.ч. датское на 657 461 ребёнке, 2019) не нашли связи между вакцинацией MMR и аутизмом. Отказ от прививок возвращает управляемые инфекции.',
      source: 'WHO; The Lancet (retraction, 2010); Annals of Internal Medicine, 2019', evidence: 5,
      keywords: ['привив', 'вакцин', 'аутизм'] },
    { id: 'antibiotics', num: 4, cat: 'immunity', verdict: 'myth', short: 'Антибиотики и простуда',
      statement: 'Антибиотики помогают при простуде и гриппе',
      explain: 'Простуду и грипп вызывают вирусы, а антибиотики действуют только на бактерии. Они не сокращают болезнь и не предотвращают осложнения, зато дают побочные эффекты и растят антибиотикорезистентность — одну из главных угроз здоровью по версии ВОЗ.',
      source: 'WHO: Antimicrobial resistance; CDC', evidence: 5,
      keywords: ['антибиотик'] },
    { id: 'darkReading', num: 5, cat: 'vision', verdict: 'myth', short: 'Чтение в темноте',
      statement: 'Чтение в темноте навсегда портит зрение',
      explain: 'Слабый свет вызывает усталость глаз, сухость и головную боль, но не необратимые изменения: структура глаза не повреждается. Близорукость связывают с генетикой и нехваткой дневного света, а не с чтением при тусклой лампе.',
      source: 'American Academy of Ophthalmology; BMJ, 2007', evidence: 4,
      keywords: ['темнот', 'полумрак', 'портит зрение', 'слабый свет', 'тускл'] },
    { id: 'sugarKids', num: 6, cat: 'brain', verdict: 'myth', short: 'Сахар и дети',
      statement: 'Сахар делает детей гиперактивными',
      explain: 'Метаанализ 23 двойных слепых исследований (JAMA, 1995) не нашёл влияния сахара на поведение и внимание детей. Работает эффект ожидания: родители, уверенные, что ребёнок съел сладкое, чаще «видят» гиперактивность. На праздниках возбуждает атмосфера, а не торт.',
      source: 'Wolraich et al., JAMA, 1995', evidence: 4,
      keywords: ['сахар', 'гиперактив', 'сладкое'] },
    { id: 'coldWet', num: 7, cat: 'immunity', verdict: 'myth', short: 'Холод и простуда',
      statement: 'От холода и мокрых волос можно простудиться',
      explain: 'ОРВИ вызывают вирусы, а не температура воздуха. Зимой мы чаще болеем, потому что больше времени проводим в помещениях, а сухой воздух облегчает передачу вирусов. Переохлаждение — фактор стресса, но без вируса простуды не будет.',
      source: 'Common Cold Unit (Salisbury); NIAID/NIH', evidence: 4,
      keywords: ['мокр', 'волос', 'холод', 'сквозняк', 'закал'] },
    { id: 'detox', num: 8, cat: 'food', verdict: 'myth', short: 'Детокс и шлаки',
      statement: 'Детокс-соки и диеты выводят «шлаки» и токсины',
      explain: 'Печень, почки, лёгкие и кишечник непрерывно обезвреживают и выводят метаболиты — «шлаков» в медицине не существует. Обзоры не нашли качественных доказательств пользы детокс-диет, а соковые «чистки» дают скачки сахара и дефицит белка.',
      source: 'NCCIH (NIH): «Detoxes» and Cleanses; J Hum Nutr Diet, 2015', evidence: 4,
      keywords: ['детокс', 'шлак', 'токсин', 'чистк'] },
    { id: 'sleep79', num: 9, cat: 'sleep', verdict: 'truth', short: 'Сон 7–9 часов',
      statement: 'Взрослым нужно 7–9 часов сна каждую ночь',
      explain: 'Консенсус National Sleep Foundation и AASM: 18–64 года — 7–9 часов, 65+ — 7–8. Хронический недосып связан с рисками ожирения, диабета 2 типа и гипертонии, снижает внимание. «Высплюсь на выходных» компенсирует дефицит лишь частично.',
      source: 'National Sleep Foundation, 2015; AASM/SRS, 2015', evidence: 5,
      keywords: ['7 9', 'часов сна', 'спать', 'недосып', 'высп'] },
    { id: 'steps10k', num: 10, cat: 'move', verdict: 'partial', short: '10 000 шагов',
      statement: '10 000 шагов — научно доказанная норма',
      explain: 'Число придумала японская компания в 1965 году для маркетинга шагомера «Манпо-кэй» («измеритель 10 000 шагов»). Наука показывает: заметная польза уже с 4 000–7 000 шагов, плато эффекта — около 8–10 тысяч у пожилых. Больше движения — полезно, но магии в круглой цифре нет.',
      source: 'Banach et al., Eur J Prev Cardiol, 2023; Paluch et al., Lancet Public Health, 2022', evidence: 4,
      keywords: ['10 000', '10000', 'шаг', 'тысяч шагов'] },
    { id: 'vitC', num: 11, cat: 'immunity', verdict: 'partial', short: 'Витамин C',
      statement: 'Витамин C защищает от простуды',
      explain: 'Кокрейновский обзор (29 исследований, 11 306 участников): регулярный приём витамина C не снижает частоту простуд у обычных людей, но сокращает её длительность примерно на 8% у взрослых и 14% у детей. Профилактический эффект виден лишь при экстремальных нагрузках — у марафонцев и лыжников.',
      source: 'Hemilä & Chalker, Cochrane Database, 2013', evidence: 4,
      keywords: ['витамин c', 'витамин с', 'аскорбин'] },
    { id: 'moveMood', num: 12, cat: 'move', verdict: 'truth', short: 'Спорт и настроение',
      statement: 'Физическая активность снижает тревожность и улучшает настроение',
      explain: 'Метаанализы показывают: регулярная аэробная нагрузка умеренной интенсивности уменьшает симптомы тревоги и депрессии, улучшает сон и когнитивные функции. ВОЗ рекомендует взрослым 150–300 минут умеренной активности в неделю — это около 30 минут в день.',
      source: 'WHO Guidelines on physical activity, 2020; JAMA Psychiatry, 2019', evidence: 5,
      keywords: ['настроен', 'тревож', 'депресс', 'эндорфин', 'активност'] }
  ];
  const mythById = id => MYTHS.find(m => m.id === id);

  const QUIZ = [
    { mythId: 'antibiotics', answer: 'myth', statement: 'Антибиотики помогут быстрее вылечить простуду',
      explain: 'Простуду вызывают вирусы — антибиотики против них бессильны. Они работают только против бактерий.', source: 'WHO; CDC' },
    { mythId: 'sleep79', answer: 'truth', statement: 'Взрослому человеку нужно 7–9 часов сна',
      explain: 'Это консенсус National Sleep Foundation и AASM для возраста 18–64 года. Недосып бьёт по вниманию, аппетиту и сердцу.', source: 'NSF, 2015; AASM, 2015' },
    { mythId: 'brain10', answer: 'myth', statement: 'Мы используем мозг лишь на 10%',
      explain: 'Сканирование мозга показывает активность во всех отделах. «Неиспользуемых 90%» нет — это искажённая цитата вековой давности.', source: 'Scientific American' },
    { mythId: 'moveMood', answer: 'truth', statement: 'Регулярная физическая активность снижает тревожность',
      explain: 'Подтверждено метаанализами: умеренная аэробная нагрузка уменьшает симптомы тревоги и депрессии.', source: 'JAMA Psychiatry, 2019; WHO, 2020' },
    { mythId: 'water8', answer: 'myth', statement: 'Стакан воды натощак «разгоняет метаболизм» и сжигает жир',
      explain: 'Термогенный эффект стакана воды — единицы килокалорий, на массу тела он не влияет. Вода полезна для гидратации, но «запуска жиросжигания» не существует.', source: 'J Clin Endocrinol Metab, 2003' },
    { mythId: 'vaccine', answer: 'myth', statement: 'Прививки могут вызывать аутизм',
      explain: 'Исходная статья была фальсификацией и отозвана. Исследования с участием более миллиона детей связи не нашли.', source: 'Annals of Internal Medicine, 2019' },
    { mythId: 'darkReading', answer: 'myth', statement: 'Если читать в полумраке, зрение необратимо испортится',
      explain: 'Будет усталость глаз, но не повреждение: офтальмологи не находят структурных изменений от тусклого света.', source: 'American Academy of Ophthalmology' },
    { mythId: 'sleep79', answer: 'truth', statement: 'Недосып усиливает тягу к калорийной еде',
      explain: 'Короткий сон повышает грелин («гормон голода») и снижает лептин: в экспериментах недосыпающие съедали на 300+ ккал больше.', source: 'Annals of Internal Medicine, 2010' }
  ];

  const HABITS = [
    { icon: 'moon', title: 'Лечь так, чтобы получилось 7–9 часов сна', why: 'Недосып — доказанный фактор рисков для сердца и обмена веществ.' },
    { icon: 'trend', title: 'Пройти хотя бы 6–8 тысяч шагов', why: 'Польза для здоровья начинается задолго до «магических» 10 000.' },
    { icon: 'droplet', title: 'Заменить сладкую газировку водой', why: 'Жидкий сахар — калории без сытости; вода — без калорий вообще.' },
    { icon: 'eye', title: 'Правило 20-20-20 для глаз', why: 'Каждые 20 минут экрана — 20 секунд смотреть на 20 футов (≈6 м) вдаль.' },
    { icon: 'phone', title: '30 минут без экрана перед сном', why: 'Свет и лента новостей отодвигают засыпание и крадут фазы сна.' },
    { icon: 'search', title: 'Проверить один «факт» по первоисточнику', why: 'Тренировка скептицизма — тоже привычка. Метод — в разделе 05.' },
    { icon: 'apple', title: 'Съесть овощи или фрукты в 3 приёма пищи', why: 'Клетчатка и микронутриенты — база рациона по рекомендациям ВОЗ.' }
  ];

  const TICKER = [
    ['myth', 'Антибиотики не лечат вирусы'], ['truth', 'Сон 7–9 часов — не роскошь'],
    ['myth', '«Шлаки» — не медицинский термин'], ['partial', '10 000 шагов — маркетинг, а не магия'],
    ['truth', 'Движение снижает тревожность'], ['myth', 'Мозг работает целиком'],
    ['partial', 'Витамин C чуть сокращает простуду'], ['myth', 'Прививки не вызывают аутизм'],
    ['truth', 'Жажда — лучший датчик воды'], ['myth', 'Сахар не делает детей гиперактивными']
  ];
  const RING_R = 52;
  const RING_C = 2 * Math.PI * RING_R;
  function initRing(bar) {
    bar.setAttribute('stroke-dasharray', RING_C.toFixed(2));
    bar.style.strokeDashoffset = RING_C.toFixed(2);
  }
  function setRing(bar, fraction) {
    bar.style.strokeDashoffset = (RING_C * (1 - clamp(fraction, 0, 1))).toFixed(2);
  }
  ['water-ring-bar', 'ch-ring-bar'].forEach(id => initRing($('#' + id)));
  function animateNumber(el, to, { duration = 900, suffix = '' } = {}) {
    if (RM.matches) { el.textContent = fmt(to) + suffix; return; }
    const start = performance.now();
    const tick = now => {
      const p = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * eased)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  $$('[data-reveal]').forEach(el => {
    const d = el.dataset.delay;
    if (d) el.style.setProperty('--d', d + 'ms');
  });
  const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-visible');
      $$('[data-count]', en.target).concat(en.target.matches('[data-count]') ? [en.target] : [])
        .forEach(c => { if (!c.dataset.done) { c.dataset.done = '1'; animateNumber(c, +c.dataset.count, { suffix: c.dataset.suffix || '' }); } });
      if (en.target.id === 'donut-wrap' || en.target.contains($('#donut-wrap'))) $('#donut-wrap').classList.add('is-on');
      revealIO.unobserve(en.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px' }) : null;
  if (revealIO) $$('[data-reveal]').forEach(el => revealIO.observe(el));
  else { $$('[data-reveal]').forEach(el => el.classList.add('is-visible')); $('#donut-wrap').classList.add('is-on'); $$('[data-count]').forEach(c => c.textContent = fmt(+c.dataset.count) + (c.dataset.suffix || '')); }

  (() => {
    const track = $('#ticker-track');
    const buildList = hidden => {
      const ul = h('ul', { class: 'ticker__list', 'aria-hidden': hidden ? 'true' : null });
      TICKER.forEach(([v, text]) => ul.append(h('li', { class: `tk-${v}` }, icon(VERDICTS[v].icon), text)));
      return ul;
    };
    track.append(buildList(false), buildList(true));
  })();
  (() => {
    const svg = $('#donut-svg');
    const R = 44, C = 2 * Math.PI * R, GAP = 2.5;
    const g = svgEl('g', { transform: 'rotate(-90 60 60)' }, svg);
    const counts = { myth: 0, partial: 0, truth: 0 };
    MYTHS.forEach(m => counts[m.verdict]++);
    let start = 0;
    ['myth', 'partial', 'truth'].forEach(v => {
      const len = counts[v] / MYTHS.length * C;
      svgEl('circle', {
        class: `donut__seg donut__seg--${v}`, cx: 60, cy: 60, r: R,
        'stroke-dasharray': `${Math.max(len - GAP, 0).toFixed(2)} ${(C - len + GAP).toFixed(2)}`,
        'stroke-dashoffset': (-start).toFixed(2)
      }, g);
      start += len;
    });
    svg.setAttribute('aria-label', `Вердикты каталога: ${counts.myth} мифов, ${counts.partial} частично, ${counts.truth} правды`);
    $('#donut-total').textContent = MYTHS.length;
    const legend = $('#donut-legend');
    [['myth', 'Миф — не подтверждается'], ['partial', 'Частично — есть нюансы'], ['truth', 'Правда — подтверждено']].forEach(([v, label]) => {
      legend.append(h('li', {}, h('span', { class: `lg-dot lg-dot--${v}`, 'aria-hidden': 'true' }), label, h('b', { text: String(counts[v]) })));
    });
    const avg = MYTHS.reduce((s, m) => s + m.evidence, 0) / MYTHS.length;
    $('#avg-dots').replaceWith(dotsEl(Math.round(avg)));
    $('#avg-label').textContent = fmt(avg, 1) + ' / 5';
  })();

  const COVER_HUES = {
    food: ['#2ce0a6', '#3fa4ff'],
    immunity: ['#3fa4ff', '#7c6cff'],
    brain: ['#7c6cff', '#ff4d6d'],
    sleep: ['#7c6cff', '#3fa4ff'],
    move: ['#ffb020', '#ff4d6d'],
    vision: ['#ffb020', '#2ce0a6']
  };
  const COVER_W = 400, COVER_H = 240;

  function buildPoster(m) {
    const [c1, c2] = COVER_HUES[m.cat];
    const svg = svgEl('svg', {
      class: 'myth-card__poster', viewBox: `0 0 ${COVER_W} ${COVER_H}`,
      preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', focusable: 'false'
    });
    const defs = svgEl('defs', {}, svg);
    const grad = svgEl('linearGradient', { id: `cg-${m.id}`, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    svgEl('stop', { offset: 0, 'stop-color': c1 }, grad);
    svgEl('stop', { offset: 1, 'stop-color': c2 }, grad);
    const pat = svgEl('pattern', { id: `cp-${m.id}`, width: 14, height: 14, patternUnits: 'userSpaceOnUse' }, defs);
    svgEl('circle', { cx: 2, cy: 2, r: 1.2, fill: 'rgba(234,242,255,.3)' }, pat);
    svgEl('rect', { width: COVER_W, height: COVER_H, fill: `url(#cg-${m.id})` }, svg);
    svgEl('rect', { width: COVER_W, height: COVER_H, fill: 'rgba(6,11,22,.55)' }, svg);
    svgEl('rect', { width: COVER_W, height: COVER_H, fill: `url(#cp-${m.id})` }, svg);
    const ICON_SIZE = 84;
    svgEl('use', {
      href: `#i-${CATS[m.cat].icon}`,
      x: (COVER_W - ICON_SIZE) / 2, y: (COVER_H - ICON_SIZE) / 2,
      width: ICON_SIZE, height: ICON_SIZE
    }, svg);
    return svg;
  }
  function buildCover(m) {
    const cover = h('div', { class: 'myth-card__cover' }, buildPoster(m));
    const img = h('img', {
      class: 'myth-card__photo',
      src: `img/${m.id}.webp`,
      alt: `Фото-обложка досье №${m.num}: ${m.short}`,
      width: String(COVER_W), height: String(COVER_H),
      loading: 'lazy', decoding: 'async', draggable: 'false'
    });
    img.addEventListener('load', () => img.classList.add('is-loaded'));
    img.addEventListener('error', () => {
      const step = +(img.dataset.step || 0) + 1;
      img.dataset.step = String(step);
      if (step === 1) img.src = `img/${m.id}.jpg`;
      else if (step === 2) img.src = `img/${m.id}.png`;
      else img.remove(); 
    });
    cover.append(img,
      h('span', { class: 'myth-card__cover-tag mono', text: `УЛИКА · №${String(m.num).padStart(2, '0')}` }));
    return cover;
  }
  const grid = $('#myth-grid');
  const cardMap = new Map();
  const filters = { cat: 'all', verdict: 'all', query: '' };

  function setFlipped(card, flipped) {
    card.classList.toggle('is-flipped', flipped);
    const front = $('.myth-card__face--front', card);
    const back = $('.myth-card__face--back', card);
    front.setAttribute('aria-hidden', String(flipped));
    back.setAttribute('aria-hidden', String(!flipped));
    $('.myth-card__toggle', front).tabIndex = flipped ? -1 : 0;
    $('.myth-card__toggle', back).tabIndex = flipped ? 0 : -1;
    $('.myth-card__toggle', front).setAttribute('aria-expanded', String(flipped));
    $('.myth-card__toggle', back).setAttribute('aria-expanded', String(flipped));
    if (flipped) card.style.transform = '';
  }

  function buildCard(m) {
    const v = VERDICTS[m.verdict], cat = CATS[m.cat];
    const frontBtn = h('button', { class: 'btn btn--ghost btn--small myth-card__toggle', type: 'button', 'aria-expanded': 'false' },
      icon('rotate'), 'Показать вердикт');
    const backBtn = h('button', { class: 'btn btn--ghost btn--small myth-card__toggle', type: 'button', 'aria-expanded': 'true', tabindex: '-1' },
      icon('rotate'), 'К утверждению');
    const front = h('div', { class: 'myth-card__face myth-card__face--front' },
      h('div', { class: 'myth-card__top' },
        h('span', { class: 'myth-card__num', text: `ДОСЬЕ №${String(m.num).padStart(2, '0')}` }),
        h('span', { class: 'cat-chip' }, icon(cat.icon), cat.label)),
      buildCover(m),
      h('h3', { class: 'myth-card__statement', text: `«${m.statement}»` }),
      h('p', { class: 'myth-card__hint' }, icon('search'), 'Миф, частично или правда?'),
      frontBtn);
    const back = h('div', { class: 'myth-card__face myth-card__face--back', 'aria-hidden': 'true' },
      h('div', { class: 'myth-card__top' },
        h('span', { class: `stamp stamp--${v.cls}`, text: v.label }),
        h('span', { class: 'myth-card__num', text: `№${String(m.num).padStart(2, '0')}` })),
      h('p', { class: 'myth-card__explain', text: m.explain }),
      h('p', { class: 'myth-card__source', text: 'Источник: ' + m.source }),
      h('p', { class: 'myth-card__evidence' }, 'Доказательность', dotsEl(m.evidence)),
      backBtn);
    const card = h('article', { class: `myth-card myth-card--${v.cls}`, dataset: { id: m.id } },
      h('div', { class: 'myth-card__inner' }, front, back));
    const toggle = () => setFlipped(card, !card.classList.contains('is-flipped'));
    frontBtn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    backBtn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    card.addEventListener('click', e => { if (!e.target.closest('button')) toggle(); });
    cardMap.set(m.id, card);
    return card;
  }
  MYTHS.forEach(m => grid.append(buildCard(m)));
  if (window.matchMedia('(pointer: fine)').matches) {
    grid.addEventListener('pointermove', e => {
      if (RM.matches) return;
      const card = e.target.closest('.myth-card');
      if (!card || card.classList.contains('is-flipped')) return;
      const r = card.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - .5;
      const dy = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `rotateX(${(-dy * 4).toFixed(2)}deg) rotateY(${(dx * 4).toFixed(2)}deg)`;
    });
    grid.addEventListener('pointerleave', () => $$('.myth-card', grid).forEach(c => c.style.transform = ''));
    grid.addEventListener('pointerout', e => {
      const card = e.target.closest('.myth-card');
      if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
    });
  }

  // Фильтры
  function buildChips(container, items, key) {
    items.forEach(([value, label, count, cls]) => {
      const b = h('button', {
        class: `chip ${cls || ''}`.trim(), type: 'button',
        'aria-pressed': String(filters[key] === value), dataset: { value }
      }, label, h('span', { class: 'mono', text: String(count) }));
      b.addEventListener('click', () => {
        filters[key] = value;
        $$('button', container).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.value === value)));
        applyFilters();
      });
      container.append(b);
    });
  }
  const catCounts = {};
  MYTHS.forEach(m => catCounts[m.cat] = (catCounts[m.cat] || 0) + 1);
  buildChips($('#cat-chips'),
    [['all', 'Все', MYTHS.length], ...Object.entries(CATS).map(([k, c]) => [k, c.label, catCounts[k] || 0])], 'cat');
  const vCounts = { myth: 0, partial: 0, truth: 0 };
  MYTHS.forEach(m => vCounts[m.verdict]++);
  buildChips($('#verdict-chips'),
    [['all', 'Все вердикты', MYTHS.length], ['myth', 'Мифы', vCounts.myth, 'chip--myth'],
     ['partial', 'Частично', vCounts.partial, 'chip--partial'], ['truth', 'Правда', vCounts.truth, 'chip--truth']], 'verdict');

  function applyFilters() {
    let shown = 0;
    MYTHS.forEach(m => {
      const card = cardMap.get(m.id);
      const ok = (filters.cat === 'all' || m.cat === filters.cat)
        && (filters.verdict === 'all' || m.verdict === filters.verdict)
        && (!filters.query || norm(m.statement + ' ' + m.explain).includes(filters.query));
      card.classList.toggle('is-hidden', !ok);
      if (ok) {
        card.style.setProperty('--d', (shown * 40) + 'ms');
        card.classList.remove('card-in');
        void card.offsetWidth; 
        card.classList.add('card-in');
        shown++;
      }
    });
    $('#dossier-count').textContent = `Показано ${shown} из ${MYTHS.length}`;
    $('#dossier-empty').hidden = shown !== 0;
  }
  function resetFilters() {
    filters.cat = 'all'; filters.verdict = 'all'; filters.query = '';
    $('#dossier-search').value = '';
    [$('#cat-chips'), $('#verdict-chips')].forEach(g =>
      $$('button', g).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === 'all'))));
    applyFilters();
  }
  let searchTimer = 0;
  $('#dossier-search').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { filters.query = norm(e.target.value); applyFilters(); }, 130);
  });
  $('#filter-reset').addEventListener('click', resetFilters);
  $('#empty-reset').addEventListener('click', resetFilters);
  applyFilters();
  let spotTimer = 0;
  function openMyth(id) {
    const card = cardMap.get(id);
    if (!card) return;
    if (card.classList.contains('is-hidden')) resetFilters();
    setFlipped(card, true);
    card.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'center' });
    clearTimeout(spotTimer);
    $$('.myth-card.is-spotlight', grid).forEach(c => c.classList.remove('is-spotlight'));
    card.classList.add('is-spotlight');
    spotTimer = setTimeout(() => card.classList.remove('is-spotlight'), 2600);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open-myth]');
    if (t) openMyth(t.dataset.openMyth);
  });
  const scanSel = $('#scan-select'), scanCustom = $('#scan-custom'),
        scanRun = $('#scan-run'), scanBar = $('#scan-bar'),
        scanStatus = $('#scan-status'), scanResult = $('#scan-result'),
        scanLog = $('#scan-log'), scanLed = $('#scan-led'),
        scanPanel = $('#scanner-panel'), scanDice = $('#scan-dice');
  const PRESETS = ['brain10', 'vaccine', 'water8', 'steps10k', 'sleep79', 'detox'];
  PRESETS.forEach(id => scanSel.append(new Option(`«${mythById(id).statement}»`, id)));
  scanSel.append(new Option('✍ Свой вариант…', 'custom'));

  let scanToken = { dead: false };
  const SCAN_PHASES = [
    [0, 'Запрос принят. Нормализуем формулировку…'],
    [22, 'Поиск по базе: 12 досье…'],
    [46, 'Перекрёстная проверка: ВОЗ · Cochrane · PubMed…'],
    [72, 'Оцениваем силу доказательств…'],
    [92, 'Формируем вердикт…']
  ];
  const SCAN_DUR = 2300, SCAN_DUR_RM = 350;

  scanSel.addEventListener('change', () => {
    $('#scan-custom-row').hidden = scanSel.value !== 'custom';
    $('#scan-error').textContent = '';
    if (scanSel.value === 'custom') scanCustom.focus();
  });
  scanDice.addEventListener('click', () => {
    const pool = PRESETS.filter(id => id !== scanSel.value);
    scanSel.value = pool[Math.floor(Math.random() * pool.length)];
    $('#scan-custom-row').hidden = true;
    $('#scan-error').textContent = '';
  });

  function matchStatement(text) {
    const t = norm(text);
    let best = null, bestScore = 0;
    MYTHS.forEach(m => {
      let score = 0;
      m.keywords.forEach(k => { if (t.includes(k)) score += k.includes(' ') ? 2 : 1; });
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return bestScore >= 2 ? best : null;
  }
  function lockScanner(locked) {
    [scanSel, scanCustom, scanRun, scanDice].forEach(el => el.disabled = locked);
    scanPanel.classList.toggle('is-scanning', locked);
    scanLed.className = locked ? 'led led--busy' : 'led';
  }
  function renderVerdict(myth, statementText) {
    const box = h('div', { class: 'verdict' });
    if (myth) {
      const v = VERDICTS[myth.verdict];
      box.append(
        h('div', { class: 'verdict__top' },
          h('span', { class: `stamp stamp--${v.cls} stamp--slam`, text: v.label }),
          dotsEl(myth.evidence)),
        h('p', { class: 'verdict__statement', text: `«${myth.statement}»` }),
        h('p', { class: 'verdict__explain', text: myth.explain }),
        h('div', { class: 'verdict__meta' }, h('span', { class: 'verdict__source mono', text: myth.source })),
        h('div', { class: 'verdict__actions' },
          h('button', { class: 'btn btn--small', type: 'button', dataset: { openMyth: myth.id } },
            icon('arrow-right'), `Открыть досье №${myth.num}`)));
      scanLed.className = `led led--${v.cls}`;
      scanStatus.textContent = `Вердикт: ${v.label.toLowerCase()}. ${myth.short}.`;
    } else {
      box.append(
        h('div', { class: 'verdict__top' }, h('span', { class: 'stamp stamp--unknown stamp--slam', text: 'Нет данных' })),
        h('p', { class: 'verdict__statement', text: `«${statementText}»` }),
        h('p', { class: 'verdict__explain', text: 'Этого утверждения нет в нашей базе из 12 досье. Это не значит, что оно ложно, — проверь его сам(а) по четырёхшаговому методу фактчекера.' }),
        h('div', { class: 'verdict__actions' },
          h('a', { class: 'btn btn--ghost btn--small', href: '#method' }, icon('shield'), 'Как проверять')));
      scanLed.className = 'led led--unknown';
      scanStatus.textContent = 'Вердикт: нет данных в базе. Смотри метод проверки.';
    }
    scanResult.replaceChildren(box);
  }
  function runScan() {
    const isCustom = scanSel.value === 'custom';
    const customText = sanitize(scanCustom.value);
    if (isCustom && customText.length < 8) {
      $('#scan-error').textContent = 'Напиши утверждение хотя бы из 8 символов.';
      scanCustom.focus();
      return;
    }
    $('#scan-error').textContent = '';
    scanToken.dead = true;
    const token = scanToken = { dead: false };
    const myth = isCustom ? matchStatement(customText) : mythById(scanSel.value);
    const statement = isCustom ? customText : myth.statement;
    lockScanner(true);
    scanLog.replaceChildren();
    scanResult.replaceChildren(h('p', { class: 'scan-result__idle' }, icon('flask'), 'Идёт проверка…'));
    const dur = RM.matches ? SCAN_DUR_RM : SCAN_DUR;
    const start = performance.now();
    let phaseIdx = -1;
    const tick = now => {
      if (token.dead) return;
      const p = clamp((now - start) / dur, 0, 1);
      const pct = Math.round(p * 100);
      scanBar.style.setProperty('--p', pct + '%');
      while (phaseIdx + 1 < SCAN_PHASES.length && pct >= SCAN_PHASES[phaseIdx + 1][0]) {
        phaseIdx++;
        const line = SCAN_PHASES[phaseIdx][1];
        scanStatus.textContent = line;
        scanLog.append(h('p', { text: line }));
        while (scanLog.children.length > 4) scanLog.firstChild.remove();
      }
      if (p < 1) requestAnimationFrame(tick);
      else { lockScanner(false); renderVerdict(myth, statement); }
    };
    requestAnimationFrame(tick);
  }
  scanRun.addEventListener('click', runScan);
  scanCustom.addEventListener('keydown', e => { if (e.key === 'Enter') runScan(); });
  const quizStage = $('#quiz-stage'), quizSegs = $('#quiz-segs'),
        quizStep = $('#quiz-step'), quizScoreEl = $('#quiz-score'),
        quizStreak = $('#quiz-streak'), quizStreakN = $('#quiz-streak-n'),
        quizBestEl = $('#quiz-best'), quizLive = $('#quiz-live');
  const quiz = { order: [], idx: 0, score: 0, streak: 0, locked: false, results: [], missed: [] };
  let quizBest = store.get(KEYS.quizBest, null);
  if (typeof quizBest !== 'number' || quizBest < 0 || quizBest > QUIZ.length) quizBest = null;

  for (let i = 0; i < QUIZ.length; i++) quizSegs.append(h('span'));
  const updateBestBadge = () => quizBestEl.textContent = quizBest === null ? 'Рекорд: —' : `Рекорд: ${quizBest}/${QUIZ.length}`;
  updateBestBadge();

  function paintQuizTop() {
    quizScoreEl.textContent = `Счёт ${quiz.score}`;
    quizStreak.hidden = quiz.streak < 2;
    quizStreakN.textContent = String(quiz.streak);
    $$('span', quizSegs).forEach((s, i) => {
      s.className = '';
      if (i < quiz.results.length) s.classList.add(quiz.results[i] ? 'ok' : 'bad');
      else if (i === quiz.idx && quiz.results.length < QUIZ.length && quiz.order.length) s.classList.add('cur');
    });
  }
  function renderQuizIntro() {
    quiz.order = []; quiz.results = []; quiz.idx = 0; quiz.score = 0; quiz.streak = 0;
    quizStep.textContent = `${QUIZ.length} утверждений`;
    paintQuizTop();
    quizStage.replaceChildren(h('div', { class: 'quiz-intro' },
      icon('flask', 'icon--xl'),
      h('p', { text: 'Восемь утверждений из наших досье. Без таймера — думай спокойно. После каждого ответа — разбор с источником, в конце — персональные рекомендации.' }),
      quizBest !== null ? h('p', { class: 'mono', text: `Твой рекорд: ${quizBest}/${QUIZ.length}` }) : null,
      h('button', { class: 'btn', type: 'button', dataset: { action: 'start' } }, icon('arrow-right'), 'Начать проверку')));
  }
  function renderQuestion() {
    const q = QUIZ[quiz.order[quiz.idx]];
    const m = mythById(q.mythId);
    quiz.locked = false;
    quizStep.textContent = `Вопрос ${quiz.idx + 1}/${QUIZ.length}`;
    paintQuizTop();
    const fbWrap = h('div', { class: 'reveal-box' }, h('div', {}, h('div', { class: 'quiz-fb' })));
    quizStage.replaceChildren(
      h('span', { class: 'cat-chip quiz-q__cat' }, icon(CATS[m.cat].icon), CATS[m.cat].label),
      h('p', { class: 'quiz-q__statement', text: `«${q.statement}»` }),
      h('div', { class: 'quiz-q__options' },
        h('button', { class: 'quiz-opt quiz-opt--myth', type: 'button', dataset: { action: 'answer', value: 'myth' } }, icon('x'), 'Миф'),
        h('button', { class: 'quiz-opt quiz-opt--truth', type: 'button', dataset: { action: 'answer', value: 'truth' } }, icon('check'), 'Правда')),
      fbWrap);
  }
  function answerQuiz(picked, btn) {
    if (quiz.locked) return;
    quiz.locked = true;
    const q = QUIZ[quiz.order[quiz.idx]];
    const correct = picked === q.answer;
    quiz.results.push(correct);
    if (correct) { quiz.score++; quiz.streak++; }
    else { quiz.streak = 0; if (!quiz.missed.includes(q.mythId)) quiz.missed.push(q.mythId); }
    $$('.quiz-opt', quizStage).forEach(b => {
      b.disabled = true;
      if (b.dataset.value === q.answer) b.classList.add('is-correct');
      else if (b === btn) b.classList.add('is-wrong');
    });
    const last = quiz.idx === QUIZ.length - 1;
    const fb = $('.quiz-fb', quizStage);
    const nextBtn = h('button', { class: 'btn btn--small', type: 'button', dataset: { action: 'next' } },
      last ? 'К результатам' : 'Дальше', icon('arrow-right'));
    fb.append(
      h('p', { class: `quiz-fb__title ${correct ? 'good' : 'bad'}` },
        icon(correct ? 'check' : 'x'), correct ? 'Верно!' : `Не совсем — это ${q.answer === 'myth' ? 'миф' : 'правда'}.`),
      h('p', { class: 'quiz-fb__text', text: q.explain }),
      h('p', { class: 'quiz-fb__source mono', text: q.source }),
      nextBtn);
    $('.reveal-box', quizStage).classList.add('is-open');
    paintQuizTop();
    quizLive.textContent = `${correct ? 'Верно.' : 'Неверно.'} ${q.explain}`;
    setTimeout(() => nextBtn.focus(), RM.matches ? 0 : 350);
  }
  function renderQuizDone() {
    quizStep.textContent = 'Результат';
    paintQuizTop();
    const total = QUIZ.length, s = quiz.score;
    const tier = s === total ? ['Абсолютный скептик', 'Ни один миф не прошёл. Твой уровень — научный редактор: помогай друзьям проверять «сенсации».']
      : s >= 6 ? ['Уверенный фактчекер', 'База крепкая. Осталось закрыть пару слепых зон — загляни в досье ниже.']
      : s >= 4 ? ['Любознательный исследователь', 'Половина пути пройдена. Разбери ошибки и попробуй ещё раз — это тренажёр, а не экзамен.']
      : ['Начинающий скептик', 'Мифы коварны — их повторяют все. Пройди досье и вернись: рекорд ждёт.'];
    const ringBar = svgEl('circle', { class: 'ring__bar', cx: 60, cy: 60, r: RING_R, stroke: 'url(#grad-violet)', transform: 'rotate(-90 60 60)' });
    const ringSvg = svgEl('svg', { class: 'ring', viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' });
    svgEl('circle', { class: 'ring__track', cx: 60, cy: 60, r: RING_R }, ringSvg);
    ringSvg.appendChild(ringBar);
    initRing(ringBar);
    const recsWrap = h('div', { class: 'quiz-done__recs' });
    if (quiz.missed.length) {
      recsWrap.append(h('p', { text: 'Твои слепые зоны — открой досье:' }),
        h('div', { class: 'quiz-done__chips' },
          quiz.missed.slice(0, 3).map(id => {
            const m = mythById(id);
            return h('button', { class: 'chip', type: 'button', dataset: { openMyth: id } }, icon('external'), `№${m.num} · ${m.short}`);
          })));
    } else {
      recsWrap.append(h('p', { text: 'Слепых зон нет — прокачай метод:' }),
        h('div', { class: 'quiz-done__chips' }, h('a', { class: 'chip', href: '#method' }, icon('shield'), 'Метод фактчекера')));
    }
    quizStage.replaceChildren(h('div', { class: 'quiz-done' },
      h('div', { class: 'ring-wrap' }, ringSvg,
        h('p', { class: 'ring__label' }, h('strong', { text: `${s}/${total}` }), h('span', { text: `${Math.round(s / total * 100)}%` }))),
      h('p', { class: 'quiz-done__tier', text: tier[0] }),
      h('p', { class: 'quiz-done__text', text: tier[1] }),
      recsWrap,
      h('div', { class: 'quiz-done__actions' },
        h('button', { class: 'btn', type: 'button', dataset: { action: 'restart' } }, icon('rotate'), 'Ещё раз'),
        h('a', { class: 'btn btn--ghost', href: '#dossier' }, 'В досье', icon('arrow-right')))));
    requestAnimationFrame(() => requestAnimationFrame(() => setRing(ringBar, s / total)));
    if (quizBest === null || s > quizBest) {
      quizBest = s;
      store.set(KEYS.quizBest, quizBest);
      updateBestBadge();
      toast(`Новый рекорд: ${s}/${total}!`, { type: 'success' });
    }
    quizLive.textContent = `Квиз завершён. Результат ${s} из ${total}. ${tier[0]}.`;
    if (s === total) confettiBurst($('.quiz-done .ring-wrap'));
  }
  quizStage.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const a = btn.dataset.action;
    if (a === 'start' || a === 'restart') {
      quiz.order = shuffle(QUIZ.map((_, i) => i));
      quiz.idx = 0; quiz.score = 0; quiz.streak = 0; quiz.results = []; quiz.missed = [];
      renderQuestion();
    } else if (a === 'answer') answerQuiz(btn.dataset.value, btn);
    else if (a === 'next') {
      quiz.idx++;
      if (quiz.idx >= QUIZ.length) renderQuizDone();
      else renderQuestion();
    }
  });
  renderQuizIntro();
  const tabs = $$('.calc__tab');
  function activateTab(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (tab.id === 'tab-steps') updateSteps(true);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activateTab(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      activateTab(next);
    });
  });

  function paintRange(input) {
    const pct = (input.value - input.min) / (input.max - input.min) * 100;
    input.style.setProperty('--fill', pct + '%');
  }
  const WATER = { ML_PER_KG: 30, ACT_BONUS_ML: 350, HEAT_BONUS_ML: 500, GLASS_ML: 250, GAUGE_MAX_L: 4 };
  const wWeight = $('#w-weight'), wActivity = $('#w-activity'), wHeat = $('#w-heat');
  function updateWater() {
    const kg = +wWeight.value;
    const ml = kg * WATER.ML_PER_KG + (+wActivity.value) * WATER.ACT_BONUS_ML + (wHeat.checked ? WATER.HEAT_BONUS_ML : 0);
    const liters = ml / 1000;
    $('#w-weight-out').textContent = `${kg} кг`;
    $('#water-liters').textContent = fmt(liters, 1) + ' л';
    $('#w-glasses').textContent = String(Math.round(ml / WATER.GLASS_ML));
    setRing($('#water-ring-bar'), liters / WATER.GAUGE_MAX_L);
    paintRange(wWeight);
  }
  [wWeight, wActivity, wHeat].forEach(el => el.addEventListener('input', updateWater));
  updateWater();
  const SLEEP = { CYCLE_MIN: 90, FALL_ASLEEP_MIN: 15, ranges: { teen: [8, 10], adult: [7, 9], senior: [7, 8] }, cycles: [6, 5, 4] };
  const sAge = $('#s-age'), sWake = $('#s-wake');
  function updateSleep() {
    const [lo, hi] = SLEEP.ranges[sAge.value];
    $('#s-range').textContent = `${lo}–${hi} ч`;
    const [hh, mm] = (sWake.value || '07:00').split(':').map(Number);
    const wakeMin = hh * 60 + mm;
    const box = $('#s-beds');
    box.replaceChildren();
    SLEEP.cycles.forEach(c => {
      const sleepH = c * SLEEP.CYCLE_MIN / 60;
      const bed = (wakeMin - (c * SLEEP.CYCLE_MIN + SLEEP.FALL_ASLEEP_MIN) + 2880) % 1440;
      const time = `${String(Math.floor(bed / 60)).padStart(2, '0')}:${String(bed % 60).padStart(2, '0')}`;
      const ok = sleepH >= lo && sleepH <= hi;
      box.append(h('div', { class: `bed-chip ${ok ? 'is-recommended' : ''}` },
        icon('clock'),
        h('strong', { text: time }),
        h('small', { text: `${c} циклов · ${fmt(sleepH, 1)} ч сна` }),
        h('span', { class: 'bed-ok', text: 'рекомендуем' })));
    });
  }
  [sAge, sWake].forEach(el => el.addEventListener('input', updateSleep));
  updateSleep();
  const STEPS = { MAX: 15000, BASELINE: 2000, PLATEAU: 32, TAU: 3200, PER_MIN: 100, KM_PER_STEP: 0.0007 };
  const riskReduction = s => s <= STEPS.BASELINE ? 0 : STEPS.PLATEAU * (1 - Math.exp(-(s - STEPS.BASELINE) / STEPS.TAU));
  const stInput = $('#st-steps');
  const CH = { W: 560, H: 250, L: 46, R: 14, T: 16, B: 30, Y_MAX: 35 };
  const plotW = CH.W - CH.L - CH.R, plotH = CH.H - CH.T - CH.B;
  const sx = s => CH.L + s / STEPS.MAX * plotW;
  const sy = r => CH.T + plotH - r / CH.Y_MAX * plotH;
  let chartRefs = null;
  function buildStepsChart() {
    const svg = $('#steps-chart');
    const defs = svgEl('defs', {}, svg);
    const gs = svgEl('linearGradient', { id: 'stepsStroke', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    svgEl('stop', { offset: 0, 'stop-color': '#2ce0a6' }, gs);
    svgEl('stop', { offset: 1, 'stop-color': '#3fa4ff' }, gs);
    const gf = svgEl('linearGradient', { id: 'stepsFill', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl('stop', { offset: 0, 'stop-color': '#2ce0a6', 'stop-opacity': .32 }, gf);
    svgEl('stop', { offset: 1, 'stop-color': '#2ce0a6', 'stop-opacity': 0 }, gf);
    const clip = svgEl('clipPath', { id: 'stepsClip' }, defs);
    const clipRect = svgEl('rect', { x: CH.L, y: 0, width: 0, height: CH.H }, clip);
    [0, 10, 20, 30].forEach(r => {
      svgEl('line', { class: 'chart-grid', x1: CH.L, x2: CH.W - CH.R, y1: sy(r), y2: sy(r) }, svg);
      const t = svgEl('text', { class: 'chart-label', x: CH.L - 8, y: sy(r) + 4, 'text-anchor': 'end' }, svg);
      t.textContent = r === 0 ? '0' : r + '%';
    });
    [[0, '0'], [5000, '5к'], [10000, '10к'], [15000, '15к']].forEach(([s, label]) => {
      const t = svgEl('text', { class: 'chart-label', x: sx(s), y: CH.H - 8, 'text-anchor': 'middle' }, svg);
      t.textContent = label;
    });
    let d = '';
    for (let s = 0; s <= STEPS.MAX; s += 250) d += `${s === 0 ? 'M' : 'L'}${sx(s).toFixed(1)} ${sy(riskReduction(s)).toFixed(1)}`;
    svgEl('path', { d: `${d}L${sx(STEPS.MAX).toFixed(1)} ${sy(0).toFixed(1)}L${sx(0).toFixed(1)} ${sy(0).toFixed(1)}Z`, fill: 'url(#stepsFill)', 'clip-path': 'url(#stepsClip)' }, svg);
    svgEl('path', { d, fill: 'none', stroke: 'url(#stepsStroke)', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svg);
    const dotG = svgEl('g', {}, svg);
    const guide = svgEl('line', { class: 'chart-guide', x1: 0, x2: 0, y1: 0, y2: 0 }, dotG);
    svgEl('circle', { class: 'chart-halo', r: 11 }, dotG);
    svgEl('circle', { class: 'chart-dot', r: 5.5 }, dotG);
    const val = svgEl('text', { class: 'chart-val', y: -16, 'text-anchor': 'middle' }, dotG);
    chartRefs = { svg, clipRect, dotG, guide, val };
  }
  buildStepsChart();
  let stepsAnimated = false;
  function updateSteps(animateFill = false) {
    const s = +stInput.value;
    const r = riskReduction(s);
    const x = sx(s), y = sy(r);
    $('#st-steps-out').textContent = fmt(s);
    $('#st-risk').textContent = `−${Math.round(r)}%`;
    $('#st-min').textContent = `≈ ${fmt(Math.round(s / STEPS.PER_MIN))} мин ходьбы`;
    $('#st-km').textContent = `≈ ${fmt(s * STEPS.KM_PER_STEP, 1)} км`;
    chartRefs.dotG.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    chartRefs.guide.setAttribute('y2', (sy(0) - y).toFixed(1));
    chartRefs.val.textContent = `−${Math.round(r)}%`;
    chartRefs.svg.setAttribute('aria-label', `График: при ${fmt(s)} шагах в день оценка снижения риска — минус ${Math.round(r)} процентов`);
    paintRange(stInput);
    const targetW = x - CH.L;
    if (animateFill && !stepsAnimated && !RM.matches) {
      stepsAnimated = true;
      const start = performance.now(), dur = 700;
      const tick = now => {
        const p = clamp((now - start) / dur, 0, 1);
        chartRefs.clipRect.setAttribute('width', (targetW * (1 - Math.pow(1 - p, 3))).toFixed(1));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } else {
      if (animateFill) stepsAnimated = true;
      chartRefs.clipRect.setAttribute('width', targetW.toFixed(1));
    }
  }
  stInput.addEventListener('input', () => updateSteps(false));
  updateSteps(false);
  const stepsIO = 'IntersectionObserver' in window ? new IntersectionObserver(en => {
    if (en[0].isIntersecting && !$('#panel-steps').hidden) { updateSteps(true); stepsIO.disconnect(); }
  }, { threshold: .3 }) : null;
  if (stepsIO) stepsIO.observe($('#steps-chart'));
  const habitList = $('#habit-list'), chBar = $('#ch-ring-bar'),
        chCount = $('#ch-count'), chStatus = $('#ch-status');
  let challenge = store.get(KEYS.challenge, null);
  const freshChallenge = () => ({ date: todayStr(), done: HABITS.map(() => false) });
  if (!challenge || !Array.isArray(challenge.done) || challenge.done.length !== HABITS.length) challenge = freshChallenge();
  else if (challenge.date !== todayStr()) {
    challenge = freshChallenge();
    store.set(KEYS.challenge, challenge);
    setTimeout(() => toast('Новый день — чек-лист обновлён.', { type: 'info' }), 900);
  }
  let celebrated = challenge.done.every(Boolean);
  HABITS.forEach((hb, i) => {
    const input = h('input', { type: 'checkbox', id: `habit-${i}` });
    input.checked = !!challenge.done[i];
    const label = h('label', { class: `habit ${input.checked ? 'is-done' : ''}`, for: `habit-${i}` },
      input,
      h('span', { class: 'habit__box', 'aria-hidden': 'true' }, icon('check')),
      h('span', { class: 'habit__body' },
        h('span', { class: 'habit__title' }, icon(hb.icon), hb.title),
        h('span', { class: 'habit__why', text: hb.why })));
    habitList.append(h('li', {}, label));
  });
  function updateChallenge() {
    const n = challenge.done.filter(Boolean).length;
    chCount.textContent = `${n}/${HABITS.length}`;
    setRing(chBar, n / HABITS.length);
    chStatus.textContent = n === 0 ? 'Начни с одного пункта — этого уже достаточно.'
      : n <= 3 ? 'Хороший разгон. Маленькие шаги складываются.'
      : n <= 6 ? 'Почти идеально — остался последний рывок.'
      : 'Комбо! Все 7 привычек закрыты. Так и строится ЗОЖ.';
    $$('.habit', habitList).forEach((el, i) => el.classList.toggle('is-done', challenge.done[i]));
    store.set(KEYS.challenge, challenge);
    if (n === HABITS.length && !celebrated) {
      celebrated = true;
      confettiBurst($('#ch-ring-anchor'));
      toast('Челлендж закрыт: 7 из 7! Возвращайся завтра.', { type: 'success' });
    }
    if (n < HABITS.length) celebrated = false;
  }
  habitList.addEventListener('change', e => {
    const input = e.target.closest('input[type="checkbox"]');
    if (!input) return;
    const i = +input.id.split('-')[1];
    challenge.done[i] = input.checked;
    updateChallenge();
  });
  $('#ch-reset').addEventListener('click', () => {
    challenge.done = HABITS.map(() => false);
    $$('input', habitList).forEach(inp => inp.checked = false);
    updateChallenge();
    toast('Чек-лист сброшен — новый заход.', { type: 'info' });
  });
  updateChallenge();
  function confettiBurst(anchor) {
    if (RM.matches || !anchor) return;
    const r = anchor.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const layer = h('div', { class: 'confetti-layer', 'aria-hidden': 'true' });
    document.body.append(layer);
    const colors = ['#2ce0a6', '#ff4d6d', '#ffb020', '#7c6cff', '#3fa4ff', '#7cf5cd']; // = палитра CSS
    for (let i = 0; i < 28; i++) {
      const p = h('span', { class: 'confetti' });
      p.style.background = colors[i % colors.length];
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      layer.append(p);
      const ang = Math.random() * Math.PI * 2;
      const v = 90 + Math.random() * 160;
      const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v - 130;
      const anim = p.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx.toFixed(0)}px, ${(dy + 260).toFixed(0)}px) rotate(${((Math.random() * 2 - 1) * 540).toFixed(0)}deg)`, opacity: 0 }
      ], { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.16,.84,.44,1)', fill: 'forwards' });
      anim.onfinish = () => p.remove();
    }
    setTimeout(() => layer.remove(), 1900);
  }
  const form = $('#myth-form');
  const F = {
    name: { el: $('#f-name'), err: $('#e-name'), max: 40, required: false },
    cat: { el: $('#f-cat'), err: $('#e-cat'), required: true },
    text: { el: $('#f-text'), err: $('#e-text'), min: 10, max: 280, required: true },
    source: { el: $('#f-source'), err: $('#e-source'), max: 120, required: false },
    consent: { el: $('#f-consent'), err: $('#e-consent'), required: true }
  };
  const MAX_SUBS = 20;
  let subs = store.get(KEYS.subs, []);
  if (!Array.isArray(subs)) subs = [];
  subs = subs.filter(s => s && typeof s.text === 'string' && typeof s.id === 'number').slice(0, MAX_SUBS);

  function validateField(key) {
    const f = F[key];
    let msg = '';
    if (key === 'consent') {
      if (f.required && !f.el.checked) msg = 'Нужно согласие на локальное сохранение.';
    } else {
      const v = sanitize(f.el.value);
      if (f.required && !v) msg = key === 'cat' ? 'Выбери категорию.' : 'Заполни это поле.';
      else if (v && f.min && v.length < f.min) msg = `Слишком коротко: минимум ${f.min} символов.`;
      else if (v && f.max && v.length > f.max) msg = `Слишком длинно: максимум ${f.max} символов.`;
    }
    f.err.textContent = msg;
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  form.addEventListener('focusout', e => {
    const key = Object.keys(F).find(k => F[k].el === e.target);
    if (key) validateField(key);
  });
  const fCount = $('#f-count');
  F.text.el.addEventListener('input', () => {
    const len = F.text.el.value.length;
    fCount.textContent = `${len}/${F.text.max}`;
    fCount.className = `mono char-count ${len >= F.text.max ? 'max' : len > 250 ? 'warn' : ''}`;
  });

  const subsList = $('#subs-list'), subsEmpty = $('#subs-empty'), subsCount = $('#subs-count');
  function renderSubs(newId = null) {
    subsCount.textContent = String(subs.length);
    subsEmpty.hidden = subs.length > 0;
    subsList.replaceChildren();
    subs.forEach(s => {
      const del = h('button', { class: 'btn-icon', type: 'button', 'aria-label': 'Удалить заявку', dataset: { del: String(s.id) } }, icon('trash'));
      subsList.append(h('li', { class: `sub-item ${s.id === newId ? 'is-new' : ''}` },
        h('div', { class: 'sub-item__body' },
          h('p', { class: 'sub-item__text', text: `«${s.text}»` }),
          h('p', { class: 'sub-item__meta mono' },
            h('span', { text: s.cat }),
            h('span', { text: `от ${s.name || 'Аноним'}` }),
            h('span', { text: s.date }),
            h('span', { class: 'sub-item__status', text: 'в очереди · локально' }))),
        del));
    });
  }
  renderSubs();

  form.addEventListener('submit', e => {
    e.preventDefault();
    if ($('#f-website').value) { form.reset(); toast('Заявка принята в очередь!', { type: 'success' }); return; }
    const keys = Object.keys(F);
    const allOk = keys.map(validateField).every(Boolean);
    if (!allOk) {
      form.classList.remove('is-shaking'); void form.offsetWidth; form.classList.add('is-shaking');
      const firstBad = keys.find(k => F[k].el.getAttribute('aria-invalid') === 'true');
      if (firstBad) F[firstBad].el.focus();
      toast('Проверь выделенные поля формы.', { type: 'error' });
      return;
    }
    const entry = {
      id: Date.now(),
      name: sanitize(F.name.el.value),
      cat: F.cat.el.value,
      text: sanitize(F.text.el.value),
      source: sanitize(F.source.el.value),
      date: new Date().toLocaleDateString('ru-RU')
    };
    subs.unshift(entry);
    if (subs.length > MAX_SUBS) { subs = subs.slice(0, MAX_SUBS); toast('Храним последние 20 заявок — старая удалена.', { type: 'info' }); }
    store.set(KEYS.subs, subs);
    renderSubs(entry.id);
    form.reset();
    fCount.textContent = `0/${F.text.max}`;
    fCount.className = 'mono char-count';
    keys.forEach(k => { F[k].err.textContent = ''; F[k].el.setAttribute('aria-invalid', 'false'); });
    toast(`Заявка №${subs.length} сохранена локально.`, { type: 'success' });
  });
  subsList.addEventListener('click', e => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    const id = +btn.dataset.del;
    const idx = subs.findIndex(s => s.id === id);
    if (idx < 0) return;
    const [removed] = subs.splice(idx, 1);
    store.set(KEYS.subs, subs);
    renderSubs();
    toast('Заявка удалена.', {
      type: 'info', actionLabel: 'Вернуть',
      onAction: () => { subs.splice(Math.min(idx, subs.length), 0, removed); store.set(KEYS.subs, subs); renderSubs(removed.id); }
    });
  });
  $('#subs-export').addEventListener('click', () => {
    if (!subs.length) { toast('Пока нечего экспортировать.', { type: 'info' }); return; }
    const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), items: subs }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: 'my-mif-requests.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('JSON с заявками скачан.', { type: 'success' });
  });
  const clearBtn = $('#subs-clear');
  let clearArmed = 0;
  clearBtn.addEventListener('click', () => {
    if (!subs.length) { toast('Список и так пуст.', { type: 'info' }); return; }
    if (!clearArmed) {
      clearBtn.textContent = 'Точно удалить?';
      clearBtn.classList.add('is-armed');
      clearArmed = setTimeout(() => { clearBtn.textContent = 'Очистить'; clearBtn.classList.remove('is-armed'); clearArmed = 0; }, 4000);
      return;
    }
    clearTimeout(clearArmed); clearArmed = 0;
    clearBtn.textContent = 'Очистить';
    clearBtn.classList.remove('is-armed');
    subs = [];
    store.set(KEYS.subs, subs);
    renderSubs();
    toast('Все заявки удалены.', { type: 'success' });
  });
  const modal = $('#privacy-modal');
  let lastFocus = null, modalTimer = 0;
  const focusables = () => $$('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
    .filter(el => el.offsetParent !== null);
  function openModal() {
    lastFocus = document.activeElement;
    clearTimeout(modalTimer);
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('u-lock');
    $('#privacy-close').focus();
  }
  function closeModal() {
    modal.classList.remove('is-open');
    document.body.classList.remove('u-lock');
    modalTimer = setTimeout(() => { modal.hidden = true; }, RM.matches ? 0 : 260);
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-privacy]')) openModal(); });
  $('#privacy-close').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $('#data-wipe').addEventListener('click', () => {
    Object.values(KEYS).forEach(k => store.del(k));
    subs = []; renderSubs();
    challenge = freshChallenge();
    $$('input', habitList).forEach(inp => inp.checked = false);
    celebrated = false;
    updateChallenge();
    quizBest = null; updateBestBadge();
    toast('Все локальные данные удалены.', { type: 'success' });
  });
  const head = $('#site-head'), burger = $('#nav-burger'), menu = $('#nav-menu'), headBar = $('#head-bar');
  const navLinks = $$('.nav__link');
  const wide = window.matchMedia('(min-width: 1081px)');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('u-lock', open && !wide.matches);
  }
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });
  wide.addEventListener('change', () => setMenu(false));

  const sections = $$('[data-nav]');
  function setActive(id) {
    navLinks.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(s => spy.observe(s));
  }
  const parallaxEls = $$('[data-parallax]');
  const hero = $('#scanner');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      head.classList.toggle('is-scrolled', y > 8);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      headBar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 60) setActive('request');
      if (!RM.matches && wide.matches && y < hero.offsetHeight) {
        parallaxEls.forEach(el => {
          const f = +el.dataset.parallax;
          el.style.transform = el.classList.contains('hero__ghost')
            ? `translateX(-50%) translateY(${(y * f).toFixed(1)}px)`
            : `translateY(${(y * f).toFixed(1)}px)`;
        });
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  (() => {
    const canvas = $('#hero-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const CONF = { DENSITY: 1 / 16000, MIN: 24, MAX: 88, LINK: 130, SPEED: .22, DPR_CAP: 1.75 };
    const TINTS = ['44,224,166', '63,164,255', '124,108,255', '255,77,109'];
    let W = 0, H = 0, nodes = [], rafId = 0, inView = true, mouse = null;

    function resize() {
      const r = hero.getBoundingClientRect();
      W = Math.max(r.width, 1); H = Math.max(r.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, CONF.DPR_CAP);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.round(W * H * CONF.DENSITY), CONF.MIN, CONF.MAX);
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * CONF.SPEED * 2, vy: (Math.random() - .5) * CONF.SPEED * 2,
        r: .8 + Math.random() * 1.6,
        tint: TINTS[Math.random() < .55 ? 0 : Math.random() < .6 ? 1 : Math.random() < .5 ? 2 : 3]
      }));
      drawFrame();
    }
    function drawFrame() {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < CONF.LINK * CONF.LINK) {
            const alpha = (1 - Math.sqrt(d2) / CONF.LINK) * .34;
            ctx.strokeStyle = `rgba(96,190,200,${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      nodes.forEach(n => {
        ctx.fillStyle = `rgba(${n.tint},.85)`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${n.tint},.12)`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 3.2, 0, Math.PI * 2); ctx.fill();
      });
    }
    function step() {
      rafId = 0;
      if (!inView || document.hidden || RM.matches) return;
      nodes.forEach(n => {
        if (mouse) {
          const dx = n.x - mouse.x, dy = n.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 140 * 140 && d2 > 1) {
            const d = Math.sqrt(d2), push = (140 - d) / 140 * .35;
            n.vx += dx / d * push; n.vy += dy / d * push;
          }
        }
        n.vx = clamp(n.vx, -.8, .8); n.vy = clamp(n.vy, -.8, .8);
        n.x += n.vx; n.y += n.vy;
        if (n.x < -10) n.x = W + 10; if (n.x > W + 10) n.x = -10;
        if (n.y < -10) n.y = H + 10; if (n.y > H + 10) n.y = -10;
      });
      drawFrame();
      start();
    }
    function start() { if (!rafId && inView && !document.hidden && !RM.matches) rafId = requestAnimationFrame(step); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(en => { inView = en[0].isIntersecting; if (inView) start(); }, { threshold: 0 }).observe(canvas);
    }
    document.addEventListener('visibilitychange', start);
    hero.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    }, { passive: true });
    hero.addEventListener('pointerleave', () => mouse = null);
    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); }, { passive: true });
    RM.addEventListener('change', () => { if (RM.matches) { cancelAnimationFrame(rafId); rafId = 0; drawFrame(); } else start(); });
    resize();
    start();
  })();
  $('#year').textContent = String(new Date().getFullYear());
})();