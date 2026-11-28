/* ============================================================
   Prompt Atelier · 提示词工坊
   UI controller: analysis rendering, versions, diff, export
   ============================================================ */
(function () {
  'use strict';

  var ENGINE = window.PromptEngine;
  var STORE_HISTORY = 'prompt-atelier.history.v1';
  var STORE_THEME = 'prompt-atelier.theme';
  var MAX_HISTORY = 20;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var EXAMPLES = [
    {
      id: 'marketing',
      title: '小红书推广文案',
      tag: '营销 · 中文',
      desc: '带受众、语气、字数与渠道的口语需求，适合看五要素如何被补齐。',
      text: '帮我写一个关于智能手表的推广文案，300字左右。目标受众是25-35岁的年轻上班族，语气轻松一点，不要太夸张，最好能突出续航和健康监测功能。输出要适合小红书风格。'
    },
    {
      id: 'weekly',
      title: '给领导写周报',
      tag: '职场 · 中文',
      desc: '信息零散、没有结构，适合演示范围与输出格式的补全。',
      text: '帮我写个周报，就是这周做了用户增长活动、修了几个bug，还有下周要上线新版本。给领导看的，简洁一点，别太啰嗦。'
    },
    {
      id: 'code',
      title: '代码审查',
      tag: '研发 · 中文',
      desc: '包含角色、审查重点和禁用项，适合演示约束分类与问题清单输出。',
      text: '你是一个资深的后端工程师，帮我审查这段用户登录接口的代码。重点看安全问题和异常处理，不要改业务逻辑，输出问题清单和修复建议。'
    },
    {
      id: 'saas',
      title: 'English landing copy',
      tag: 'English · SaaS',
      desc: '英文输入，验证语言一致、长度本地化与英文段落切分。',
      text: 'Write landing page copy for our new AI note-taking app. Audience: busy founders. Keep it under 150 words, friendly but professional, no hype. Output as three short sections with a headline.'
    },
    {
      id: 'lesson',
      title: '课程大纲',
      tag: '教育 · 中文',
      desc: '主题明确但缺少受众水平与课时约束，适合演示追问式补全。',
      text: '帮我设计一个Python入门课程的大纲，要能带着零基础的人做出一个小项目，大概八节课。'
    },
    {
      id: 'email',
      title: '英文商务邮件',
      tag: 'English · Email',
      desc: '语气与结构要求藏在句子里，适合演示语气保持与格式明确。',
      text: 'Draft a short email to a client explaining that the delivery will be delayed by one week. Be apologetic but confident, offer a new date, and keep it under 120 words.'
    }
  ];

  var state = {
    raw: '',
    versions: [],
    activeId: null,
    sessionId: null,
    history: [],
    strength: 'standard',
    instant: false,
    running: false,
    token: 0,
    editingId: null,
    lastFocus: null
  };

  var el = {};
  var syncingScroll = false;

  function reportClientError(kind, message, stack) {
    try {
      if (window.desktop && window.desktop.logError) {
        window.desktop.logError(kind + ': ' + String(message || ''), stack);
      }
    } catch (e) { /* diagnostics must never break the UI */ }
  }

  window.addEventListener('error', function (event) {
    if (!event || !event.message) return;
    reportClientError('window.error', event.message, event.error && event.error.stack);
  });
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    reportClientError('unhandledrejection', reason && reason.message ? reason.message : reason, reason && reason.stack);
  });

  /* ---------------- utilities ---------------- */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function charLen(s) { return Array.from(String(s == null ? '' : s)).length; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function nowLabel(ts) {
    var d = new Date(ts || Date.now());
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function stamp() {
    var d = new Date();
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }
  function activeVersion() {
    for (var i = 0; i < state.versions.length; i++) if (state.versions[i].id === state.activeId) return state.versions[i];
    return state.versions[state.versions.length - 1] || null;
  }
  function findVersion(id) {
    for (var i = 0; i < state.versions.length; i++) if (state.versions[i].id === id) return state.versions[i];
    return null;
  }
  function splitList(s) {
    return String(s || '').split(/[、，,;；\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function ic(name) { return '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }

  /* ---------------- toast ---------------- */
  function toast(message, type) {
    var kind = type || 'success';
    var icon = kind === 'error' ? 'x' : kind === 'info' ? 'info' : 'check';
    var node = document.createElement('div');
    node.className = 'toast ' + kind;
    node.innerHTML = ic(icon) + '<span>' + escapeHtml(message) + '</span>';
    el.toastHost.appendChild(node);
    setTimeout(function () {
      node.classList.add('out');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 220);
    }, 2600);
  }

  /* ---------------- theme ---------------- */
  function applyTheme(theme) {
    var t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(STORE_THEME, t); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f5f7fb' : '#07090d');
  }
  function initTheme() {
    var forced = null;
    try { forced = new URLSearchParams(window.location.search).get('theme'); } catch (e) {}
    if (forced === 'light' || forced === 'dark') {
      document.documentElement.setAttribute('data-theme', forced);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', forced === 'light' ? '#f5f7fb' : '#07090d');
      return;
    }
    var saved = null;
    try { saved = localStorage.getItem(STORE_THEME); } catch (e) {}
    applyTheme(saved || 'dark');
  }

  /* ---------------- desktop shell ---------------- */
  function setText(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  }
  function initDesktop() {
    var desktop = window.desktop;
    var isDesktop = !!(desktop && desktop.isDesktop);
    var version = (desktop && desktop.version) || '1.2.1';
    setText('appVersion', 'v' + version);
    setText('aboutVersion', 'v' + version);
    setText('aboutVersionLine', version + ' · 引擎 ' + (ENGINE && ENGINE.version ? ENGINE.version : '—'));
    setText('runtimeBadge', isDesktop ? '桌面版' : '浏览器版');
    if (!isDesktop) {
      setText('aboutRuntime', '浏览器 · 本地文件');
      return;
    }
    var logsBtn = document.getElementById('btnOpenLogs');
    if (logsBtn) logsBtn.hidden = false;
    if (desktop.getInfo) {
      desktop.getInfo().then(function (info) {
        if (!info) return;
        if (info.version) {
          setText('appVersion', 'v' + info.version);
          setText('aboutVersion', 'v' + info.version);
          setText('aboutVersionLine', info.version + ' · 引擎 ' + (ENGINE && ENGINE.version ? ENGINE.version : '—'));
        }
        setText('aboutRuntime', (info.packaged ? '安装版' : '开发版') + ' · Electron ' + info.electron + ' · ' + info.platform + '/' + info.arch);
      }).catch(function (err) {
        reportClientError('getInfo', err && err.message, err && err.stack);
      });
    }
  }
  function openAbout(section) {
    if (!document.getElementById('aboutModal')) return;
    openModal('aboutModal');
    if (section === 'privacy') {
      var box = document.getElementById('privacyBox');
      if (box) setTimeout(function () { box.scrollIntoView({ block: 'nearest' }); }, 80);
    }
  }
  function copyDiagnostics() {
    var v = activeVersion();
    var lines = [
      '提示词工坊 · Prompt Atelier',
      '版本：' + ((window.desktop && window.desktop.version) || '1.2.1'),
      '引擎：' + (ENGINE && ENGINE.version ? ENGINE.version : '—'),
      '运行环境：' + (window.desktop ? '桌面版 ' + (window.desktop.platform || '') : '浏览器版'),
      'UA：' + navigator.userAgent,
      '本地历史：' + state.history.length + ' 条',
      '当前会话版本：' + state.versions.length + ' 个'
    ];
    if (v) lines.push('当前版本：' + v.label + ' / ' + v.prompt.length + ' 字符 / 覆盖 ' + ENGINE.coverage(state.raw, v.prompt) + '%');
    copyPlain(lines.join('\n'), '诊断信息已复制');
  }

  /* ---------------- examples ---------------- */
  function renderExamples() {
    el.examples.innerHTML = EXAMPLES.slice(0, 4).map(function (ex) {
      return '<button type="button" class="example-chip" data-example="' + ex.id + '">' + ic('spark') + escapeHtml(ex.title) + '</button>';
    }).join('');
    el.exampleGrid.innerHTML = EXAMPLES.map(function (ex) {
      return '<button type="button" class="example-card" data-example="' + ex.id + '">' +
        '<b>' + escapeHtml(ex.title) + '</b>' +
        '<span>' + escapeHtml(ex.desc) + '</span>' +
        '<em>' + escapeHtml(ex.tag) + '</em></button>';
    }).join('');
  }
  function useExample(id) {
    var ex = null;
    for (var i = 0; i < EXAMPLES.length; i++) if (EXAMPLES[i].id === id) ex = EXAMPLES[i];
    if (!ex) return;
    el.input.value = ex.text;
    updateCount();
    autoGrow();
    closeModal('examplesModal');
    el.input.focus();
    toast('已填入示例，按 Ctrl + Enter 生成', 'info');
  }

  /* ---------------- input ---------------- */
  function updateCount() {
    var n = charLen(el.input.value.trim());
    el.charCount.textContent = n + ' 字';
  }
  function autoGrow() {
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(Math.max(el.input.scrollHeight, 176), 420) + 'px';
  }

  /* ---------------- options ---------------- */
  function readOptions() {
    var strength = state.strength;
    var fidelity = el.modeSel.value === 'fidelity';
    return {
      fidelity: fidelity,
      strength: strength,
      tone: el.toneSel.value,
      language: el.langSel.value,
      addRole: fidelity ? false : el.optRole.checked,
      addChecklist: fidelity ? false : el.optChecklist.checked,
      depth: strength === 'conservative' ? 0 : strength === 'deep' ? 2 : 1
    };
  }

  function syncModeUI() {
    var fidelity = el.modeSel.value === 'fidelity';
    el.modeHint.hidden = !fidelity;
    [el.optRole, el.optChecklist].forEach(function (x) {
      if (x) x.disabled = fidelity;
    });
    el.toneSel.disabled = fidelity;
    el.strengthGroup.classList.toggle('is-disabled', fidelity);
    Array.prototype.forEach.call(el.strengthGroup.querySelectorAll('button'), function (b) { b.disabled = fidelity; });
    el.btnOptimize.querySelector('span').textContent = fidelity ? '生成保真版' : '生成优化版';
  }

  /* ---------------- loading ---------------- */
  var LOADING_NOTES = ['拆解语义结构…', '匹配领域与受众…', '重建可执行结构…'];
  function showLoading() {
    el.loading.hidden = false;
    el.loadingBar.style.width = '6%';
    el.loadingNote.textContent = LOADING_NOTES[0];
    $$('#loadingSteps li').forEach(function (li, i) {
      li.className = i === 0 ? 'active' : '';
    });
  }
  async function playStages(token) {
    if (state.instant) return;
    for (var i = 0; i < 3; i++) {
      if (token !== state.token) return;
      $$('#loadingSteps li').forEach(function (li, idx) {
        li.className = idx < i ? 'done' : idx === i ? 'active' : '';
      });
      el.loadingNote.textContent = LOADING_NOTES[i];
      el.loadingBar.style.width = (18 + i * 30) + '%';
      await sleep(i === 2 ? 180 : 220);
    }
    if (token !== state.token) return;
    el.loadingBar.style.width = '100%';
    el.loadingNote.textContent = '整理版本与对照…';
  }
  function hideLoading() { el.loading.hidden = true; }

  /* ---------------- versions ---------------- */
  function addVersion(payload) {
    var n = state.versions.length + 1;
    var v = {
      id: payload.id || ('v' + n + '-' + uid()),
      label: 'V' + n,
      source: payload.source,
      prompt: payload.prompt,
      analysis: payload.analysis,
      options: payload.options,
      note: payload.note || '',
      ts: Date.now()
    };
    state.versions.push(v);
    state.activeId = v.id;
    return v;
  }

  async function runOptimize(text, opts) {
    opts = opts || {};
    if (state.running) return;
    var source = String(text == null ? '' : text).trim();
    if (!source) {
      toast('先写一句要优化的提示词', 'error');
      el.input.focus();
      return;
    }
    if (!ENGINE) { toast('解析引擎未加载，请刷新页面', 'error'); return; }

    state.running = true;
    var token = ++state.token;
    el.btnOptimize.disabled = true;
    el.btnOptimize.querySelector('span').textContent = '生成中…';
    showLoading();

    try {
      await playStages(token);
      if (token !== state.token) return;
      var analysis = ENGINE.analyze(source);
      var options = readOptions();
      if (options.fidelity) options.sourceText = source;
      var prompt = ENGINE.optimize(analysis, options);
      if (token !== state.token) return;

      if (!opts.continue) {
        state.raw = source;
        state.versions = [];
        state.sessionId = uid();
      } else if (!state.raw) {
        state.raw = source;
      }
      addVersion({
        source: source,
        prompt: prompt,
        analysis: analysis,
        options: options,
        note: opts.note || ''
      });
      renderAll();
      saveHistory();
      toast(opts.continue ? '已基于上一版生成 ' + activeVersion().label : '优化完成，已生成 ' + activeVersion().label);
      if (!state.instant) {
        setTimeout(function () {
          el.workspace.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 90);
      }
    } catch (err) {
      console.error(err);
      toast('解析失败：' + (err && err.message ? err.message : '未知错误'), 'error');
    } finally {
      if (token === state.token) {
        hideLoading();
        state.running = false;
        el.btnOptimize.disabled = false;
        el.btnOptimize.querySelector('span').textContent = el.modeSel.value === 'fidelity' ? '生成保真版' : '生成优化版';
      }
    }
  }

  /* ---------------- analysis render ---------------- */
  function scoreColor(score) {
    if (score >= 85) return 'var(--teal)';
    if (score >= 70) return 'var(--indigo)';
    if (score >= 50) return 'var(--amber)';
    return 'var(--rose)';
  }
  function verdictOf(score) {
    if (score >= 85) return '结构完整';
    if (score >= 70) return '基本可用';
    if (score >= 50) return '偏口语化';
    return '信息不足';
  }
  function explicitCount(a) {
    var n = 0;
    if (a.goal && a.goal.value) n++;
    if (a.scope && (a.scope.value || (a.scope.includes && a.scope.includes.length))) n++;
    if (a.audience && a.audience.value) n++;
    if (a.constraints && a.constraints.length) n++;
    if (a.output && a.output.form) n++;
    return n;
  }

  function badgeFor(field, hasValue) {
    if (!hasValue) return { cls: 'missing', text: '未提供' };
    if (field && field.explicit) return { cls: 'explicit', text: '明确' };
    if (field && field.suggested) return { cls: 'suggest', text: '建议' };
    return { cls: 'inferred', text: '推断' };
  }

  function fieldCard(key, icon, label, value, badge, evidence, wide) {
    var missing = badge.cls === 'missing';
    return '<div class="field-card' + (wide ? ' wide' : '') + (missing ? ' missing' : '') + '" role="button" tabindex="0" data-field="' + key + '">' +
      '<div class="fc-head">' +
        '<span class="fc-ico">' + ic(icon) + '</span>' +
        '<span class="fc-label">' + label + '</span>' +
        '<span class="badge badge-' + badge.cls + '">' + badge.text + '</span>' +
      '</div>' +
      '<div class="fc-value' + (missing ? ' empty' : '') + '">' + escapeHtml(value) + '</div>' +
      (evidence ? '<div class="fc-evidence"><b>依据</b> ' + escapeHtml(evidence) + '</div>' : '') +
      '<button class="fc-edit" type="button" data-field="' + key + '" aria-label="编辑' + label + '">' + ic('edit') + '</button>' +
      '</div>';
  }

  function renderAnalysis() {
    var v = activeVersion();
    if (!v) return;
    var a = v.analysis;
    var fidelity = !!(v.options && v.options.fidelity);
    var q = a.quality || { score: 0, dims: [] };
    var first = state.versions[0];
    var baseScore = first && first.analysis.quality ? first.analysis.quality.score : q.score;
    var delta = q.score - baseScore;

    el.scoreValue.textContent = q.score;
    el.scoreRing.style.strokeDasharray = '326.7';
    el.scoreRing.style.strokeDashoffset = String(326.7 * (1 - q.score / 100));
    el.scoreRing.style.stroke = scoreColor(q.score);
    el.scoreVerdict.textContent = verdictOf(q.score);
    el.scoreDelta.textContent = state.versions.length <= 1 ? '原始解析' : (delta >= 0 ? '+' + delta : String(delta));
    el.scoreDelta.className = 'badge ' + (state.versions.length <= 1 ? 'badge-soft' : delta > 0 ? 'badge-up' : 'badge-soft');

    var n = explicitCount(a);
    el.scoreNote.textContent = fidelity
      ? '保真模式不靠角色和结构加分；这里只衡量原文信息是否足以界定事实、边界与输出。'
      : '五要素中 ' + n + ' 项有明确信息；' +
        (n >= 4 ? '可以直接执行，剩下的是可选补强。' : '建议先补齐缺口，再交给模型。');

    el.qualityBars.innerHTML = q.dims.map(function (d) {
      return '<div class="qbar"><span>' + escapeHtml(d.label) + '</span><i style="--w:' + d.score + '%"></i><b>' + d.score + '</b></div>';
    }).join('');

    var scopeVal = '';
    if (a.scope) {
      var bits = [];
      if (a.scope.value) bits.push(a.scope.value);
      if (a.scope.includes && a.scope.includes.length) bits.push('覆盖：' + a.scope.includes.join('、'));
      if (a.scope.excludes && a.scope.excludes.length) bits.push('不包含：' + a.scope.excludes.join('、'));
      scopeVal = bits.join('；');
    }
    var consVal = (a.constraints || []).map(function (c) {
      return (c.kind === 'prefer' ? '偏好：' : '') + c.text;
    }).join('；');
    var outVal = '';
    if (a.output) {
      var ob = [];
      if (a.output.form) ob.push(a.output.form);
      if (a.output.structure) ob.push('结构：' + a.output.structure);
      if (a.output.length) ob.push('长度：' + a.output.length);
      outVal = ob.join(' · ');
    }

    var cards = [];
    cards.push(fieldCard('goal', 'target', '核心目标', (a.goal && a.goal.value) || '尚未识别到明确任务',
      badgeFor(a.goal, !!(a.goal && a.goal.value)),
      a.goal && a.goal.evidence ? '「' + a.goal.evidence.slice(0, 60) + '」' : '由首句语义推断', true));

    cards.push(fieldCard('scope', 'layers', '任务范围', scopeVal || '尚未说明覆盖与排除范围',
      badgeFor(a.scope, !!(a.scope && (a.scope.value || (a.scope.includes && a.scope.includes.length)))),
      a.scope && a.scope.evidence === '手动校正' ? '手动校正' : (a.scope && a.scope.explicit ? '原文明确给出主题或边界' : '根据目标与领域词推断'), true));

    cards.push(fieldCard('audience', 'users', '目标受众', (a.audience && a.audience.value) || '尚未指定读者',
      badgeFor(a.audience, !!(a.audience && a.audience.value)),
      a.audience && a.audience.evidence ? '「' + a.audience.evidence.slice(0, 52) + '」' : '按任务类型推断阅读者', false));

    cards.push(fieldCard('constraints', 'shield', '约束条件', consVal || '没有字数、格式、语气或禁用项',
      { cls: a.constraints && a.constraints.length ? 'explicit' : 'missing', text: a.constraints && a.constraints.length ? '明确' : '未提供' },
      a.constraints && a.constraints.length ? '共 ' + a.constraints.length + ' 条，已区分硬约束与偏好' : '按最佳实践执行', false));

    cards.push(fieldCard('output', 'file', '期望输出', outVal || '尚未指定交付物形式',
      badgeFor(a.output, !!(a.output && a.output.form)),
      a.output && a.output.evidence === '手动校正' ? '手动校正' : (a.output && a.output.explicit ? '原文指定了输出形式' : '按任务类型给出建议格式'), true));

    el.fieldGrid.innerHTML = cards.join('');

    var issues = (a.issues || []).filter(function (it) {
      return !(fidelity && /角色/.test(it.title || ''));
    });
    el.issuesWrap.hidden = issues.length === 0;
    el.issuesList.innerHTML = issues.map(function (it) {
      return '<li><b>' + escapeHtml(it.title) + '</b><span>' + escapeHtml(it.fix) + '</span></li>';
    }).join('');

    el.analysisMeta.textContent = (a.language === 'zh' ? '中文' : 'English') +
      ' · ' + (a.fromStructure ? '识别为结构化提示词' : '从自然语言中提取') +
      (a.redundancy && a.redundancy.items && a.redundancy.items.length ? ' · 已清理 ' + a.redundancy.items.length + ' 处冗余' : '');
  }

  /* ---------------- preview render ---------------- */
  function inline(text) {
    var out = escapeHtml(text);
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    return out;
  }

  function renderPrompt(text) {
    var lines = String(text || '').split('\n');
    var html = [];
    var list = null;
    var listType = '';

    function closeList() {
      if (list) { html.push('</' + listType + '>'); list = null; listType = ''; }
    }
    function tableCells(row) {
      return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (s) { return s.trim(); });
    }
    function renderTable(rows) {
      var cells = rows.map(tableCells);
      var hasHead = cells.length > 1 && cells[1].every(function (c) { return /^:?-{2,}:?$/.test(c); });
      var head = hasHead ? cells[0] : null;
      var body = hasHead ? cells.slice(2) : cells;
      var out = '<div class="prompt-table-wrap"><table class="prompt-table">';
      if (head) out += '<thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead>';
      out += '<tbody>' + body.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      return out;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, '');
      var t = line.trim();
      if (!t) { closeList(); continue; }
      if (/^-{3,}$/.test(t)) { closeList(); html.push('<hr/>'); continue; }
      if (/^\|.*\|$/.test(t)) {
        var rows = [];
        while (i < lines.length && /^\|.*\|$/.test(lines[i].trim())) { rows.push(lines[i].trim()); i++; }
        i--;
        closeList();
        html.push(renderTable(rows));
        continue;
      }
      var h = t.match(/^#{1,6}\s+(.+)$/);
      if (h) { closeList(); html.push('<h3>' + inline(h[1]) + '</h3>'); continue; }
      var check = t.match(/^-\s+\[\s?[xX ]?\s?\]\s*(.+)$/);
      if (check) { closeList(); html.push('<div class="check-item">' + inline(check[1]) + '</div>'); continue; }
      var ul = t.match(/^[-*•·]\s+(.+)$/);
      if (ul) {
        if (listType !== 'ul') { closeList(); html.push('<ul>'); listType = 'ul'; list = true; }
        html.push('<li>' + inline(ul[1]) + '</li>');
        continue;
      }
      var ol = t.match(/^(\d{1,2})[.)、]\s*(.+)$/);
      if (ol) {
        if (listType !== 'ol') { closeList(); html.push('<ol>'); listType = 'ol'; list = true; }
        html.push('<li>' + inline(ol[2]) + '</li>');
        continue;
      }
      closeList();
      html.push('<p>' + inline(t) + '</p>');
    }
    closeList();
    return html.join('');
  }

  function renderPreview() {
    var v = activeVersion();
    if (!v) return;
    var cov = ENGINE.coverage(state.raw || v.source, v.prompt);
    var fields = explicitCount(v.analysis);
    var fidelity = !!(v.options && v.options.fidelity);
    el.statCoverage.textContent = cov + '%';
    el.statChars.textContent = charLen(v.prompt);
    el.statFields.textContent = fields + '/5';
    el.statNote.textContent = state.versions.length + ' 个版本 · ' + nowLabel(v.ts) + ' 生成';
    if (el.resultMode) el.resultMode.hidden = !fidelity;
    if (el.resultSubtitle) {
      el.resultSubtitle.textContent = fidelity
        ? '只改写表达，保留原文事实与强度；自动附意图账本、信息缺口与验收清单。'
        : '保留原意、语气与语言，只补结构、上下文和可执行细节。';
    }
    el.promptBody.innerHTML = renderPrompt(v.prompt);
  }

  /* ---------------- timeline / tabs ---------------- */
  function renderTimeline() {
    var rawLen = charLen(state.raw || (state.versions[0] && state.versions[0].source) || '');
    var html = '<button type="button" class="v-chip" data-original="1" title="查看原文与当前版本的对照">原文 <small>' + rawLen + ' 字</small></button>';
    state.versions.forEach(function (v) {
      html += '<button type="button" class="v-chip' + (v.id === state.activeId ? ' active' : '') + '" data-vid="' + v.id + '">' +
        escapeHtml(v.label) + (v.note ? ' <small>' + escapeHtml(v.note) + '</small>' : '') + '</button>';
    });
    el.versionTimeline.innerHTML = html;
    var v = activeVersion();
    el.versionNote.textContent = state.versions.length + ' 个版本 · 最近 ' + (v ? nowLabel(v.ts) : '');
  }

  function setTab(name) {
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-pane').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-pane') === name);
    });
    if (name === 'diff') renderDiff();
    if (name === 'changes') renderChanges();
  }

  /* ---------------- diff ---------------- */
  function fillDiffSelects() {
    var prevFrom = el.diffFrom.value || 'orig';
    var prevTo = state.activeId;
    var opts = '<option value="orig">原文</option>';
    state.versions.forEach(function (v) {
      opts += '<option value="' + v.id + '">' + escapeHtml(v.label) + '</option>';
    });
    el.diffFrom.innerHTML = opts;
    el.diffTo.innerHTML = opts;
    var keys = state.versions.map(function (v) { return v.id; });
    el.diffFrom.value = prevFrom === 'orig' || keys.indexOf(prevFrom) !== -1 ? prevFrom : 'orig';
    el.diffTo.value = keys.indexOf(prevTo) !== -1 ? prevTo : state.activeId;
    if (el.diffTo.value === el.diffFrom.value && keys.length > 1) {
      el.diffTo.value = keys[keys.length - 1];
    }
  }

  function diffSide(d, side) {
    var tokens = side === 'a' ? d.tokensA : d.tokensB;
    var html = '';
    d.ops.forEach(function (op) {
      var text = tokens.slice(side === 'a' ? op.a0 : op.b0, side === 'a' ? op.a1 : op.b1).join('');
      if (!text) return;
      if (op.type === 'equal') html += escapeHtml(text);
      else if (side === 'a' && op.type === 'delete') html += '<mark class="tok-del">' + escapeHtml(text) + '</mark>';
      else if (side === 'b' && op.type === 'insert') html += '<mark class="tok-ins">' + escapeHtml(text) + '</mark>';
    });
    return html || '<span style="color:var(--faint)">（空）</span>';
  }

  function renderDiff() {
    var fromKey = el.diffFrom.value || 'orig';
    var toKey = el.diffTo.value || state.activeId;
    var fromV = fromKey === 'orig' ? null : findVersion(fromKey);
    var toV = findVersion(toKey) || activeVersion();
    if (!toV) return;
    var fromText = fromV ? fromV.prompt : state.raw;
    var toText = toV.prompt;
    var d = ENGINE.diff(fromText, toText);

    el.diffLeft.innerHTML = diffSide(d, 'a');
    el.diffRight.innerHTML = diffSide(d, 'b');
    el.diffLeftTitle.textContent = fromV ? fromV.label + ' · 优化版' : '原文';
    el.diffRightTitle.textContent = toV.label + ' · 优化版';
    el.diffLeftStat.textContent = charLen(fromText) + ' 字';
    el.diffRightStat.textContent = charLen(toText) + ' 字';

    el.diffStats.innerHTML =
      '<span class="dstat del"><b>-' + d.stats.removedChars + '</b>字符删除</span>' +
      '<span class="dstat ins"><b>+' + d.stats.addedChars + '</b>字符新增</span>' +
      '<span class="dstat"><b>' + d.stats.similarity + '%</b>相似度</span>' +
      '<span class="dstat"><b>' + d.stats.addedTokens + '</b>词新增</span>' +
      '<span class="dstat"><b>' + d.stats.removedTokens + '</b>词删除</span>';
  }

  function renderChanges() {
    var v = activeVersion();
    if (!v) return;
    var d = ENGINE.diff(state.raw, v.prompt);
    var removed = d.changes.removed.filter(function (t) { return t.trim().length >= 4; });

    el.changesRemoved.innerHTML = removed.length
      ? removed.slice(0, 8).map(function (t) { return '<li class="del">' + escapeHtml(t) + '</li>'; }).join('')
      : '<li class="empty">保留了原文全部关键信息，没有删除完整语义</li>';

    var origKeys = Object.create(null);
    ENGINE.sections(state.raw).forEach(function (s) { origKeys[s.key] = true; });
    var newSections = ENGINE.sections(v.prompt).filter(function (s) { return !origKeys[s.key]; });
    var rows = [];
    if (newSections.length) {
      rows.push('<li class="ins"><b>补全结构</b>：' + newSections.map(function (s) { return escapeHtml(s.title); }).join('、') + '</li>');
    }
    var a = v.analysis;
    if (a.role && a.role.value) rows.push('<li class="ins"><b>设定角色</b>：' + escapeHtml(a.role.value) + '</li>');
    if (a.audience && a.audience.value) rows.push('<li class="ins"><b>明确受众</b>：' + escapeHtml(a.audience.value) + '</li>');
    if (a.output && (a.output.form || a.output.length)) {
      rows.push('<li class="ins"><b>明确输出</b>：' + escapeHtml([a.output.form, a.output.length].filter(Boolean).join(' · ')) + '</li>');
    }
    if (a.constraints && a.constraints.length) {
      var hard = a.constraints.filter(function (c) { return c.kind !== 'prefer'; }).length;
      var pref = a.constraints.length - hard;
      rows.push('<li class="ins"><b>归并约束</b>：共 ' + a.constraints.length + ' 条' + (hard ? '（硬约束 ' + hard + ' 条' : '') + (pref ? (hard ? '，' : '（') + '偏好 ' + pref + ' 条' : '') + (hard || pref ? '）' : '') + '</li>');
    }
    if (newSections.some(function (s) { return s.key === 'quality' || s.key === 'steps'; })) {
      rows.push('<li class="ins"><b>可执行化</b>：补充质量要求' + (newSections.some(function (s) { return s.key === 'steps'; }) ? '与执行步骤' : '') + '</li>');
    }
    el.changesAdded.innerHTML = rows.length ? rows.join('') : '<li class="empty">没有新增片段</li>';

    var red = (state.versions[0] && state.versions[0].analysis.redundancy) || v.analysis.redundancy || { items: [], removedChars: 0 };
    var chips = (red.items || []).map(function (it) {
      var label = it.type === 'duplicate' ? '重复' : it.type === 'punct' ? '标点' : '口头语';
      return '<span class="rchip"><b>' + label + '</b> ' + escapeHtml(it.text) + (it.count > 1 ? ' ×' + it.count : '') + '</span>';
    });
    if (red.removedChars) chips.push('<span class="rchip"><b>已清理</b> ' + red.removedChars + ' 字</span>');
    el.redundancyList.innerHTML = chips.length ? chips.join('') : '<span class="rchip">原文没有明显冗余</span>';
  }

  /* ---------------- render all ---------------- */
  function renderAll() {
    var has = state.versions.length > 0;
    el.emptyState.hidden = has;
    el.workspace.hidden = !has;
    if (!has) return;
    if (!activeVersion()) state.activeId = state.versions[state.versions.length - 1].id;
    var activeTabEl = $('.tab.active');
    var currentTab = activeTabEl ? activeTabEl.getAttribute('data-tab') : 'preview';
    renderAnalysis();
    renderPreview();
    renderTimeline();
    fillDiffSelects();
    renderDiff();
    renderChanges();
    setTab(currentTab || 'preview');
    updateHistoryCount();
  }

  /* ---------------- history ---------------- */
  function loadHistory() {
    try {
      var raw = localStorage.getItem(STORE_HISTORY);
      state.history = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(state.history)) state.history = [];
    } catch (e) { state.history = []; }
  }
  function persistHistory() {
    try { localStorage.setItem(STORE_HISTORY, JSON.stringify(state.history)); } catch (e) {}
  }
  function saveHistory() {
    if (!state.versions.length) return;
    var snap = {
      id: state.sessionId,
      ts: Date.now(),
      raw: state.raw,
      activeId: state.activeId,
      versions: state.versions
    };
    var idx = -1;
    for (var i = 0; i < state.history.length; i++) if (state.history[i].id === snap.id) idx = i;
    if (idx >= 0) state.history.splice(idx, 1);
    state.history.unshift(snap);
    state.history = state.history.slice(0, MAX_HISTORY);
    persistHistory();
    updateHistoryCount();
  }
  function updateHistoryCount() {
    el.historyCount.hidden = state.history.length === 0;
    el.historyCount.textContent = String(state.history.length);
  }
  function renderHistory() {
    if (!state.history.length) {
      el.historyList.innerHTML = '<div class="hist-empty">' + ic('history') + '<span>还没有记录。生成一次优化后会自动保存。</span></div>';
      return;
    }
    el.historyList.innerHTML = state.history.map(function (h) {
      var first = h.versions && h.versions[0];
      var text = (first && first.prompt) || h.raw || '';
      return '<button type="button" class="hist-item" data-hid="' + h.id + '">' +
        '<span class="hi-top"><b>' + escapeHtml((first && first.label) || '原文') + ' · ' + (h.versions ? h.versions.length : 0) + ' 版</b><time>' + nowLabel(h.ts) + '</time></span>' +
        '<span class="hi-text">' + escapeHtml(String(text).replace(/^#.*$/gm, '').trim().slice(0, 120)) + '</span>' +
        '</button>';
    }).join('');
  }
  function restoreHistory(id) {
    var snap = null;
    for (var i = 0; i < state.history.length; i++) if (state.history[i].id === id) snap = state.history[i];
    if (!snap) return;
    state.raw = snap.raw;
    state.versions = snap.versions || [];
    state.activeId = snap.activeId || (state.versions[0] && state.versions[0].id);
    state.sessionId = snap.id;
    el.input.value = state.raw;
    updateCount();
    autoGrow();
    renderAll();
    closeDrawer();
    toast('已恢复历史记录');
  }

  /* ---------------- drawer ---------------- */
  function openDrawer() {
    renderHistory();
    el.drawerOverlay.hidden = false;
    el.historyDrawer.classList.add('open');
    el.historyDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    state.lastFocus = document.activeElement;
    $('#btnCloseHistory').focus();
  }
  function closeDrawer() {
    el.drawerOverlay.hidden = true;
    el.historyDrawer.classList.remove('open');
    el.historyDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  /* ---------------- modals ---------------- */
  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    state.lastFocus = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    var focusable = m.querySelector('input, textarea, button');
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
  }
  function closeModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }
  function closeAllOverlays() {
    if (el.exportMenu && !el.exportMenu.hidden) { el.exportMenu.hidden = true; el.btnExport.setAttribute('aria-expanded', 'false'); }
    if (!$('#examplesModal').hidden) closeModal('examplesModal');
    if (!$('#analysisModal').hidden) closeModal('analysisModal');
    if (el.aboutModal && !el.aboutModal.hidden) closeModal('aboutModal');
    if (el.historyDrawer.classList.contains('open')) closeDrawer();
  }

  /* ---------------- analysis editor ---------------- */
  function openAnalysisEditor(field) {
    var v = activeVersion();
    if (!v) return;
    var a = v.analysis;
    state.editingId = v.id;
    el.editGoal.value = (a.goal && a.goal.value) || '';
    el.editScope.value = (a.scope && a.scope.value) || '';
    el.editIncludes.value = (a.scope && a.scope.includes ? a.scope.includes : []).join('、');
    el.editExcludes.value = (a.scope && a.scope.excludes ? a.scope.excludes : []).join('、');
    el.editAudience.value = (a.audience && a.audience.value) || '';
    el.editConstraints.value = (a.constraints || []).map(function (c) {
      return (c.kind === 'prefer' ? '偏好：' : '') + c.text;
    }).join('\n');
    el.editForm.value = (a.output && a.output.form) || '';
    el.editStructure.value = (a.output && a.output.structure) || '';
    el.editLength.value = (a.output && a.output.length) || '';
    el.editRole.value = (a.role && a.role.value) || '';
    el.editTone.value = a.tone || 'keep';
    openModal('analysisModal');
    if (field) {
      var map = { goal: 'editGoal', scope: 'editScope', audience: 'editAudience', constraints: 'editConstraints', output: 'editForm' };
      var target = document.getElementById(map[field] || 'editGoal');
      if (target) setTimeout(function () { target.focus(); target.select && target.select(); }, 60);
    }
  }

  function classifyEdited(text) {
    if (/^(偏好|prefer)/i.test(text)) return 'prefer';
    if (/不要|避免|禁用|别|no |avoid/i.test(text)) return 'avoid';
    if (/字|词|句|段|words?|characters?|length/i.test(text)) return 'length';
    if (/表格|清单|列表|markdown|json|邮件|报告|文案|大纲|格式|format/i.test(text)) return 'format';
    if (/语气|风格|友好|正式|口语|tone|style/i.test(text)) return 'style';
    return 'other';
  }

  function saveAnalysisEdit() {
    var v = findVersion(state.editingId);
    if (!v) return;
    var a = JSON.parse(JSON.stringify(v.analysis));

    var goal = el.editGoal.value.trim();
    a.goal = {
      value: goal || null,
      explicit: !!goal,
      confidence: goal ? 1 : 0,
      evidence: goal ? '手动校正' : null,
      inferred: false
    };
    var scopeVal = el.editScope.value.trim();
    var inc = splitList(el.editIncludes.value);
    var exc = splitList(el.editExcludes.value);
    a.scope = {
      value: scopeVal || null,
      includes: inc,
      excludes: exc,
      explicit: !!(scopeVal || inc.length || exc.length),
      confidence: 1,
      evidence: '手动校正',
      inferred: false
    };
    a.audience = {
      value: el.editAudience.value.trim() || null,
      explicit: !!el.editAudience.value.trim(),
      confidence: 1,
      evidence: el.editAudience.value.trim() ? '手动校正' : null,
      inferred: false
    };
    a.constraints = el.editConstraints.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (t) {
      var clean = t.replace(/^(偏好|preference)\s*[:：]\s*/i, '');
      return { text: clean, kind: classifyEdited(t), source: '手动校正' };
    });
    a.output = {
      form: el.editForm.value.trim() || null,
      channel: (a.output && a.output.channel) || null,
      base: (a.output && a.output.base) || null,
      structure: el.editStructure.value.trim() || null,
      length: el.editLength.value.trim() || null,
      explicit: true,
      suggested: false,
      confidence: 1,
      evidence: '手动校正'
    };
    var roleVal = el.editRole.value.trim()
      .replace(/^你\s*(?:是一位|是一个|是一名|是)\s*/, '')
      .replace(/^(?:一位|一个|一名)\s*/, '')
      .trim();
    a.role = {
      value: roleVal || null,
      explicit: !!roleVal,
      evidence: roleVal ? '手动校正' : null,
      inferred: false
    };
    a.tone = el.editTone.value === 'keep' ? (a.tone || 'neutral') : el.editTone.value;

    try {
      ENGINE.refresh(a);
      var prompt = ENGINE.optimize(a, v.options);
      addVersion({
        source: v.source,
        prompt: prompt,
        analysis: a,
        options: v.options,
        note: '校正'
      });
      closeModal('analysisModal');
      renderAll();
      saveHistory();
      toast('已按校正结果生成 ' + activeVersion().label);
    } catch (err) {
      console.error(err);
      toast('生成失败：' + err.message, 'error');
    }
  }

  /* ---------------- export ---------------- */
  function buildMarkdown() {
    var v = activeVersion();
    var a = v.analysis;
    var lines = [];
    lines.push('# 提示词工坊 · 优化结果');
    lines.push('');
    lines.push('- 版本：' + v.label);
    lines.push('- 生成时间：' + new Date(v.ts).toLocaleString('zh-CN'));
    lines.push('- 原意覆盖：' + ENGINE.coverage(state.raw, v.prompt) + '%');
    lines.push('- 清晰度评分：' + a.quality.score + '/100');
    lines.push('');
    lines.push('## 结构化解析');
    lines.push('');
    lines.push('| 要素 | 内容 |');
    lines.push('| --- | --- |');
    var scope = a.scope ? [a.scope.value, (a.scope.includes || []).length ? '覆盖：' + a.scope.includes.join('、') : '', (a.scope.excludes || []).length ? '不包含：' + a.scope.excludes.join('、') : ''].filter(Boolean).join('；') : '';
    var cons = (a.constraints || []).map(function (c) { return (c.kind === 'prefer' ? '偏好：' : '') + c.text; }).join('；');
    var out = a.output ? [a.output.form, a.output.structure, a.output.length].filter(Boolean).join(' · ') : '';
    var rows = [
      ['核心目标', (a.goal && a.goal.value) || '—'],
      ['任务范围', scope || '—'],
      ['目标受众', (a.audience && a.audience.value) || '—'],
      ['约束条件', cons || '—'],
      ['期望输出', out || '—']
    ];
    rows.forEach(function (r) {
      lines.push('| ' + r[0] + ' | ' + String(r[1]).replace(/\|/g, '\\|') + ' |');
    });
    lines.push('');
    lines.push('## 优化版');
    lines.push('');
    lines.push('```text');
    lines.push(v.prompt.replace(/```/g, '` ` `'));
    lines.push('```');
    lines.push('');
    var d = ENGINE.diff(state.raw, v.prompt);
    lines.push('## 变更摘要');
    lines.push('');
    lines.push('- 删除 / 改写：' + d.stats.removedChars + ' 字符');
    lines.push('- 新增 / 补充：' + d.stats.addedChars + ' 字符');
    lines.push('- 相似度：' + d.stats.similarity + '%');
    if (d.changes.removed.length) lines.push('- 删除片段：' + d.changes.removed.slice(0, 8).join('；'));
    if (d.changes.added.length) lines.push('- 新增片段：' + d.changes.added.slice(0, 8).join('；'));
    lines.push('');
    lines.push('---');
    lines.push('由提示词工坊在本地生成，原文与结果未上传。');
    return lines.join('\n');
  }

  function download(name, content, mime) {
    var blob = new Blob([content], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 120);
  }

  function doExport(kind) {
    var v = activeVersion();
    if (!v) return;
    el.exportMenu.hidden = true;
    el.btnExport.setAttribute('aria-expanded', 'false');
    var base = 'prompt-atelier-' + stamp();
    if (kind === 'md') {
      download(base + '.md', buildMarkdown(), 'text/markdown');
      toast('已导出 Markdown');
    } else if (kind === 'json') {
      var data = {
        app: '提示词工坊 Prompt Atelier',
        engine: ENGINE.version,
        exportedAt: new Date().toISOString(),
        raw: state.raw,
        activeId: state.activeId,
        versions: state.versions.map(function (x) {
          return { label: x.label, ts: x.ts, source: x.source, prompt: x.prompt, options: x.options, analysis: x.analysis, note: x.note };
        })
      };
      download(base + '.json', JSON.stringify(data, null, 2), 'application/json');
      toast('已导出 JSON');
    } else if (kind === 'txt') {
      download(base + '.txt', v.prompt, 'text/plain');
      toast('已导出纯文本');
    } else if (kind === 'print') {
      printVersion();
    }
  }

  function printVersion() {
    var v = activeVersion();
    if (!v) return;
    var a = v.analysis;
    var scope = a.scope ? [a.scope.value, (a.scope.includes || []).length ? '覆盖：' + a.scope.includes.join('、') : '', (a.scope.excludes || []).length ? '不包含：' + a.scope.excludes.join('、') : ''].filter(Boolean).join('；') : '—';
    var cons = (a.constraints || []).map(function (c) { return (c.kind === 'prefer' ? '偏好：' : '') + c.text; }).join('；') || '—';
    var out = a.output ? [a.output.form, a.output.structure, a.output.length].filter(Boolean).join(' · ') : '—';
    el.printArea.innerHTML =
      '<h1>提示词工坊 · ' + escapeHtml(v.label) + '</h1>' +
      '<div class="meta">' + new Date(v.ts).toLocaleString('zh-CN') + ' · 清晰度 ' + a.quality.score + '/100 · 原意覆盖 ' + ENGINE.coverage(state.raw, v.prompt) + '%</div>' +
      '<h2>结构化解析</h2>' +
      '<div class="cols"><div><p><b>核心目标</b><br/>' + escapeHtml((a.goal && a.goal.value) || '—') + '</p>' +
      '<p><b>任务范围</b><br/>' + escapeHtml(scope) + '</p>' +
      '<p><b>目标受众</b><br/>' + escapeHtml((a.audience && a.audience.value) || '—') + '</p></div>' +
      '<div><p><b>约束条件</b><br/>' + escapeHtml(cons) + '</p><p><b>期望输出</b><br/>' + escapeHtml(out) + '</p></div></div>' +
      '<h2>优化版</h2><pre>' + escapeHtml(v.prompt) + '</pre>';
    window.print();
  }

  function copyPlain(text, okMessage) {
    var done = okMessage || '已复制到剪贴板';
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(done); }
      catch (e) { toast('复制失败，请手动选择文本', 'error'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(done); }, fallback);
    } else fallback();
  }

  function copyPrompt() {
    var v = activeVersion();
    if (!v) return;
    copyPlain(v.prompt, '已复制到剪贴板');
  }

  /* ---------------- reset ---------------- */
  function resetAll() {
    state.raw = '';
    state.versions = [];
    state.activeId = null;
    state.sessionId = null;
    el.input.value = '';
    updateCount();
    autoGrow();
    el.workspace.hidden = true;
    el.emptyState.hidden = false;
    el.input.focus();
  }

  /* ---------------- bindings ---------------- */
  function bind() {
    el.input.addEventListener('input', function () { updateCount(); autoGrow(); });
    el.input.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runOptimize(el.input.value); }
    });
    el.btnClear.addEventListener('click', resetAll);
    el.btnOptimize.addEventListener('click', function () { runOptimize(el.input.value); });

    el.strengthGroup.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-strength]');
      if (!b) return;
      state.strength = b.getAttribute('data-strength');
      $$('button[data-strength]', el.strengthGroup).forEach(function (x) { x.classList.toggle('active', x === b); });
    });
    el.modeSel.addEventListener('change', syncModeUI);

    el.examples.addEventListener('click', function (e) {
      var b = e.target.closest('[data-example]');
      if (b) useExample(b.getAttribute('data-example'));
    });
    el.exampleGrid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-example]');
      if (b) useExample(b.getAttribute('data-example'));
    });

    el.btnExamples.addEventListener('click', function () { openModal('examplesModal'); });
    el.btnHistory.addEventListener('click', openDrawer);
    el.btnCloseHistory.addEventListener('click', closeDrawer);
    el.drawerOverlay.addEventListener('click', closeDrawer);
    el.btnTheme.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'light' ? 'dark' : 'light');
    });
    if (el.btnAbout) el.btnAbout.addEventListener('click', function () { openAbout('about'); });
    if (el.btnOpenLogs) el.btnOpenLogs.addEventListener('click', function () {
      if (window.desktop && window.desktop.openLogs) {
        window.desktop.openLogs().then(function () { toast('已打开日志目录', 'info'); }).catch(function () { toast('无法打开日志目录', 'error'); });
      }
    });
    if (el.btnCopyDiagnostics) el.btnCopyDiagnostics.addEventListener('click', copyDiagnostics);

    el.btnClearHistory.addEventListener('click', function () {
      if (!state.history.length) { toast('历史已经是空的', 'info'); return; }
      if (!window.confirm('清空全部历史记录？此操作只影响本机浏览器。')) return;
      state.history = [];
      persistHistory();
      updateHistoryCount();
      renderHistory();
      toast('历史记录已清空');
    });
    el.historyList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hid]');
      if (b) restoreHistory(b.getAttribute('data-hid'));
    });

    $$('.modal-backdrop').forEach(function (m) {
      m.addEventListener('click', function (e) { if (e.target === m) closeModal(m.id); });
    });
    $$('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(b.getAttribute('data-close')); });
    });

    el.fieldGrid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-field]');
      if (b) openAnalysisEditor(b.getAttribute('data-field'));
    });
    el.fieldGrid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var b = e.target.closest('[data-field]');
      if (!b) return;
      e.preventDefault();
      openAnalysisEditor(b.getAttribute('data-field'));
    });
    el.btnEditAnalysis.addEventListener('click', function () { openAnalysisEditor(null); });
    el.btnSaveAnalysis.addEventListener('click', saveAnalysisEdit);

    el.tabs = $$('.tab');
    el.tabs.forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    });

    el.versionTimeline.addEventListener('click', function (e) {
      var b = e.target.closest('[data-vid], [data-original]');
      if (!b) return;
      if (b.hasAttribute('data-original')) {
        setTab('diff');
        el.diffFrom.value = 'orig';
        el.diffTo.value = state.activeId;
        renderDiff();
        return;
      }
      state.activeId = b.getAttribute('data-vid');
      renderAll();
    });

    el.diffFrom.addEventListener('change', renderDiff);
    el.diffTo.addEventListener('change', renderDiff);

    el.diffLeft.addEventListener('scroll', function () {
      if (syncingScroll) return;
      syncingScroll = true;
      var max = el.diffLeft.scrollHeight - el.diffLeft.clientHeight;
      var ratio = max > 0 ? el.diffLeft.scrollTop / max : 0;
      el.diffRight.scrollTop = ratio * (el.diffRight.scrollHeight - el.diffRight.clientHeight);
      syncingScroll = false;
    });
    el.diffRight.addEventListener('scroll', function () {
      if (syncingScroll) return;
      syncingScroll = true;
      var max = el.diffRight.scrollHeight - el.diffRight.clientHeight;
      var ratio = max > 0 ? el.diffRight.scrollTop / max : 0;
      el.diffLeft.scrollTop = ratio * (el.diffLeft.scrollHeight - el.diffLeft.clientHeight);
      syncingScroll = false;
    });

    el.btnCopy.addEventListener('click', copyPrompt);
    el.btnCopyBottom.addEventListener('click', copyPrompt);
    el.btnContinue.addEventListener('click', function () {
      var v = activeVersion();
      if (!v) return;
      runOptimize(v.prompt, { continue: true });
    });

    el.btnExport.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = el.exportMenu.hidden;
      el.exportMenu.hidden = !open;
      el.btnExport.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    el.exportMenu.addEventListener('click', function (e) {
      var b = e.target.closest('[data-export]');
      if (b) doExport(b.getAttribute('data-export'));
    });

    document.addEventListener('click', function (e) {
      if (!el.exportMenu.hidden && !e.target.closest('.menu-wrap')) {
        el.exportMenu.hidden = true;
        el.btnExport.setAttribute('aria-expanded', 'false');
      }
      if (el.advanced.open && !e.target.closest('.advanced')) el.advanced.open = false;
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeAllOverlays(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.activeElement !== el.input) {
        e.preventDefault();
        if (state.versions.length) runOptimize(el.input.value);
      }
    });

    window.addEventListener('afterprint', function () { el.printArea.innerHTML = ''; });
  }

  /* ---------------- init ---------------- */
  function init() {
    el = {
      input: $('#input'),
      charCount: $('#charCount'),
      btnClear: $('#btnClear'),
      btnOptimize: $('#btnOptimize'),
      examples: $('#examples'),
      exampleGrid: $('#exampleGrid'),
      examplesModal: $('#examplesModal'),
      strengthGroup: $('#strengthGroup'),
      modeSel: $('#modeSel'),
      modeHint: $('#modeHint'),
      toneSel: $('#toneSel'),
      langSel: $('#langSel'),
      optRole: $('#optRole'),
      optChecklist: $('#optChecklist'),
      advanced: $('.advanced'),
      loading: $('#loading'),
      loadingBar: $('#loadingBar'),
      loadingNote: $('#loadingNote'),
      workspace: $('#workspace'),
      emptyState: $('#emptyState'),
      analysisMeta: $('#analysisMeta'),
      scoreRing: $('#scoreRing'),
      scoreValue: $('#scoreValue'),
      scoreVerdict: $('#scoreVerdict'),
      scoreDelta: $('#scoreDelta'),
      scoreNote: $('#scoreNote'),
      qualityBars: $('#qualityBars'),
      fieldGrid: $('#fieldGrid'),
      issuesWrap: $('#issuesWrap'),
      issuesList: $('#issuesList'),
      btnEditAnalysis: $('#btnEditAnalysis'),
      resultMode: $('#resultMode'),
      resultSubtitle: $('#resultSubtitle'),
      versionTimeline: $('#versionTimeline'),
      versionNote: $('#versionNote'),
      statCoverage: $('#statCoverage'),
      statChars: $('#statChars'),
      statFields: $('#statFields'),
      statNote: $('#statNote'),
      promptBody: $('#promptBody'),
      diffFrom: $('#diffFrom'),
      diffTo: $('#diffTo'),
      diffStats: $('#diffStats'),
      diffLeft: $('#diffLeft'),
      diffRight: $('#diffRight'),
      diffLeftTitle: $('#diffLeftTitle'),
      diffRightTitle: $('#diffRightTitle'),
      diffLeftStat: $('#diffLeftStat'),
      diffRightStat: $('#diffRightStat'),
      changesRemoved: $('#changesRemoved'),
      changesAdded: $('#changesAdded'),
      redundancyList: $('#redundancyList'),
      btnCopy: $('#btnCopy'),
      btnCopyBottom: $('#btnCopyBottom'),
      btnExport: $('#btnExport'),
      exportMenu: $('#exportMenu'),
      btnContinue: $('#btnContinue'),
      btnHistory: $('#btnHistory'),
      historyCount: $('#historyCount'),
      historyDrawer: $('#historyDrawer'),
      drawerOverlay: $('#drawerOverlay'),
      historyList: $('#historyList'),
      btnCloseHistory: $('#btnCloseHistory'),
      btnClearHistory: $('#btnClearHistory'),
      btnExamples: $('#btnExamples'),
      btnTheme: $('#btnTheme'),
      btnAbout: $('#btnAbout'),
      aboutModal: $('#aboutModal'),
      btnOpenLogs: $('#btnOpenLogs'),
      btnCopyDiagnostics: $('#btnCopyDiagnostics'),
      toastHost: $('#toastHost'),
      printArea: $('#printArea'),
      analysisModal: $('#analysisModal'),
      editGoal: $('#editGoal'),
      editScope: $('#editScope'),
      editIncludes: $('#editIncludes'),
      editExcludes: $('#editExcludes'),
      editAudience: $('#editAudience'),
      editConstraints: $('#editConstraints'),
      editForm: $('#editForm'),
      editStructure: $('#editStructure'),
      editLength: $('#editLength'),
      editRole: $('#editRole'),
      editTone: $('#editTone'),
      btnSaveAnalysis: $('#btnSaveAnalysis'),
      tabs: []
    };

    initTheme();
    initDesktop();
    renderExamples();
    bind();
    syncModeUI();
    loadHistory();
    updateHistoryCount();
    updateCount();
    autoGrow();

    var params = new URLSearchParams(window.location.search);
    state.instant = params.get('instant') === '1';
    if (params.get('mode') === 'fidelity') {
      el.modeSel.value = 'fidelity';
      syncModeUI();
    }
    if (params.get('demo') === '1') {
      var sample = EXAMPLES[0];
      var wanted = params.get('example');
      if (wanted) for (var i = 0; i < EXAMPLES.length; i++) if (EXAMPLES[i].id === wanted) sample = EXAMPLES[i];
      el.input.value = sample.text;
      updateCount();
      autoGrow();
      if (params.get('strength')) {
        state.strength = params.get('strength');
        $$('button[data-strength]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-strength') === state.strength);
        });
      }
      if (state.instant) setTimeout(function () { runOptimize(el.input.value); }, 60);
    }

    if (!ENGINE) toast('解析引擎未加载，请确认 assets/engine.js 存在', 'error');

    if (window.desktop && window.desktop.onMenu) {
      window.desktop.onMenu(function (action) {
        if (action === 'new') { resetAll(); closeAllOverlays(); toast('已新建空白提示词', 'info'); }
        else if (action === 'about' || action === 'privacy') openAbout(action);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
