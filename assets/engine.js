/*!
 * Prompt Atelier — 提示词工坊
 * Dependency-free engine: structured prompt analysis, optimization and token diff.
 * Works both in the browser (window.PromptEngine) and Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PromptEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.2.1';

  /* ------------------------------------------------------------------ *
   * Small utilities
   * ------------------------------------------------------------------ */

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function uniq(arr) { var seen = Object.create(null), out = []; for (var i = 0; i < arr.length; i++) { var k = arr[i]; if (k && !seen[k]) { seen[k] = 1; out.push(k); } } return out; }
  function normKey(s) { return String(s || '').toLowerCase().replace(/[\s，,。．.!！?？；;：:、（）()【】\[\]"'“”‘’]/g, ''); }
  function trimText(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/^\s+|\s+$/g, ''); }
  function charLen(s) { return Array.from(String(s || '')).length; }
  function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function detectLanguage(text) {
    var s = String(text || '');
    var cjk = (s.match(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) || []).length;
    var latin = (s.match(/[A-Za-z]/g) || []).length;
    if (!cjk && !latin) return 'zh';
    if (!latin) return 'zh';
    if (!cjk) return 'en';
    return cjk >= latin * 0.35 ? 'zh' : 'en';
  }

  var ZH_STOP = toSet('的 了 和 与 及 或 在 是 为 把 被 让 给 对 从 到 上 下 中 里 一个 一份 一篇 一段 我们 你们 他们 我 你 他 她 它 这 那 这个 那个 什么 怎么 如何 帮我 请 需要 可以 能够 要 会 就 都 也 还 很 更 最 并 而 但 如果 因为 所以 然后 以及 等 等等 一下 一些 进行 通过 关于 针对 目前 现在 主要 尽量 最好 希望 可能 大概 比较 非常 特别 内容 部分 相关 方面');
  var EN_STOP = toSet('the a an and or of to for in on with at by from as is are be been being it this that these those we you they i our your their please write generate create make give me do not no yes will would can could should may might must about into over under than then there here what how why when who whom which while also just really very more most some any all each other such own same so too only');
  function toSet(str) { var o = Object.create(null); str.split(/\s+/).forEach(function (w) { if (w) o[w] = 1; }); return o; }

  var PUNCT_ONLY = /^[\s，,。．.!！?？；;：:、（）()【】\[\]"'“”‘’—–\-…·~～]+$/;

  /* ------------------------------------------------------------------ *
   * Language resources
   * ------------------------------------------------------------------ */

  var LABELS = {
    zh: {
      role: '角色', objective: '任务目标', context: '背景与范围', audience: '目标受众',
      constraints: '约束条件', output: '输出格式', quality: '质量要求',
      material: '原始材料',
      steps: '执行步骤', selfcheck: '自检清单', examples: '参考示例',      roleLine: '你是一位{role}。',
      scopeTopic: '主题', scopeCovers: '覆盖', scopeExcludes: '不包含', scopeBackground: '背景', scopeScene: '使用场景',
      outputForm: '形式', outputStructure: '结构', outputLength: '长度',
      noConstraint: '无额外限制，按最佳实践执行。',
      placeholderGoal: '[待补充：用「动词 + 对象」写出要完成的核心任务]',
      placeholderScope: '[待补充：明确任务的主题、覆盖范围与不包含的内容]',
      placeholderAudience: '[待补充：说明这份内容写给谁看，例如「25-35 岁的职场新人」]',
      placeholderConstraint: '[待补充：列出必须满足或需要避免的要求]',
      placeholderInputs: '[待补充：可引用的数据、案例或资料]',
      placeholderExample: '[待补充：粘贴 1 条符合要求的参考样例；如不需要可删除本节]',
      toneLead: {
        formal: '请严格遵循以下要求，确保输出可直接使用。',
        neutral: '请按以下要求完成。',
        casual: '按下面的要求来就行，别跑偏。'
      },
      qualityLines: [
        '忠于「任务目标」，不扩写未要求的内容',
        '保持{tone}，不擅自拔高或降格',
        '不编造事实、数据或引用；不确定处标注 [待确认]',
        '使用与原始需求相同的语言，术语前后一致',
        '直接给出结果，不重复题目或解释规则'
      ],
      qualityCheck: '输出前逐条核对上述约束与输出格式。',
      goalFallback: '按原始需求完成可交付的结果',
      audienceFallback: '原始需求的目标读者',
      instruction: '严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。',
      instructionNoPlaceholder: '严格遵循上面的目标、范围、约束与输出格式；信息不足时按已有信息完成，不要编造，也不要使用占位符。',
      stepLines: [
        '先用一句话确认任务目标与目标受众，避免跑题。',
        '按「输出格式」组织内容，先给结论，再给支撑细节。',
        '对照「约束条件」和「质量要求」逐条自检，再输出最终结果。'
      ],
      checks: [
        '核心目标是否被完整覆盖',
        '是否满足全部硬性约束（长度 / 格式 / 禁用项）',
        '受众与语气是否匹配',
        '是否存在编造信息或未标注的假设'
      ],
      langName: '中文', toneName: { formal: '正式、严谨的语气', neutral: '与原始需求一致的语气', casual: '口语化、轻松的语气' }
    },
    en: {
      role: 'Role', objective: 'Objective', context: 'Context & Scope', audience: 'Audience',
      constraints: 'Constraints', output: 'Output Format', quality: 'Quality Bar',
      material: 'Source material',
      steps: 'Execution Steps', selfcheck: 'Self-check', examples: 'Examples',
      roleLine: 'You are a {role}.',
      scopeTopic: 'Topic', scopeCovers: 'Covers', scopeExcludes: 'Excludes', scopeBackground: 'Background', scopeScene: 'Use case',
      outputForm: 'Format', outputStructure: 'Structure', outputLength: 'Length',
      noConstraint: 'No extra constraints — apply best practices.',
      placeholderGoal: '[TBD: state the core task as verb + object]',
      placeholderScope: '[TBD: define the topic, what is covered, and what is out of scope]',
      placeholderAudience: '[TBD: describe who this is for, e.g. "busy founders"]',
      placeholderConstraint: '[TBD: list must-haves and things to avoid]',
      placeholderInputs: '[TBD: data, examples, or source material that can be cited]',
      placeholderExample: '[TBD: paste one reference example, or delete this section]',
      toneLead: {
        formal: 'Please follow the requirements below precisely so the output can be used as-is.',
        neutral: 'Please follow the requirements below.',
        casual: 'Just follow the notes below and keep it on track.'
      },
      qualityLines: [
        'Stay faithful to the objective; do not add unrequested scope',
        'Keep {tone}; do not upgrade or downgrade the register',
        'Do not fabricate facts, data, or citations; mark unknowns as [TBD]',
        'Write in the same language as the original request and keep terminology consistent',
        'Return the deliverable directly; do not restate the brief'
      ],
      qualityCheck: 'Before answering, check every constraint and the output format above.',
      goalFallback: 'complete the deliverable requested by the user',
      audienceFallback: 'the intended reader of the original request',
      instruction: 'Follow the objective, scope, constraints, and output format above. If information is missing, mark it [TBD] instead of inventing it.',
      instructionNoPlaceholder: 'Follow the objective, scope, constraints, and output format above. When information is missing, use what is available; do not invent facts or use placeholders.',
      stepLines: [
        'Restate the objective and audience in one sentence to stay on track.',
        'Organize the answer in the required output format: conclusion first, then supporting detail.',
        'Check each constraint and quality requirement before returning the final answer.'
      ],
      checks: [
        'The core objective is fully covered',
        'All hard constraints are met (length / format / exclusions)',
        'Audience and tone match',
        'No fabricated facts or unlabeled assumptions'
      ],
      langName: 'English', toneName: { formal: 'a formal, precise tone', neutral: 'the same tone as the original request', casual: 'a casual, conversational tone' }
    }
  };

  var ACTION_VERB = /(撰写|编写|写出|写|生成|创作|设计|制定|总结|概括|提炼|分析|解释|翻译|改写|润色|优化|校对|审查|评估|列出|整理|提取|转换|规划|构建|实现|开发|制作|提供|给出|输出|回答|解决|帮助|推荐|比较|对比|调研|研究|计算|推导|证明|检查|修复|复盘|排期|拆解|找出|定位|诊断|选择|选型|选(?:一个|型|择)?|做(?:一份|个|一场|一次)?|策划|write|generate|create|design|summari[sz]e|analy[sz]e|explain|translate|rewrite|edit|review|evaluate|list|organize|extract|convert|plan|build|implement|develop|draft|produce|provide|answer|solve|recommend|compare|research|calculate|fix|check|audit)/i;

  var LEAD_IN = /^(?:\s*(?:请|请你|请帮我|帮我|帮忙|麻烦你|麻烦|劳驾|我想请你|我想让你|我想|我需要你|我需要|需要你|能不能|能否|可以帮我|可以|可否|求你了?|给我|替我|请你帮我|请帮忙|please|can you|could you|would you|i need you to|i need|i want you to|i want|help me)\s*)+/i;

  var CONSTRAINT_HINT = /(必须|务必|一定要|需要|要求|不能|不得|不要|禁止|避免|限制|不超过|不少于|至少|最多|以内|以下|以上|左右|字数|篇幅|语气|风格|格式|包括|包含|突出|强调|保持|确保|只|仅|重点|侧重|关注|简洁|简短|精炼|详细|friendly|professional|concise|no hype|no fluff|must|should|need to|don't|do not|avoid|at most|at least|no more than|under \d|words|format|tone|style|include|focus|keep it)/i;

  var VAGUE_WORD = /(尽量|适当|一些|若干|等等|之类的|差不多|随便|合适|良好|较好|maybe|some|several|etc\.?|appropriate|reasonable|as needed)/gi;

  var FILLER = /(那个|就是说|怎么说呢|然后呢|其实吧|基本上|呃+|嗯+|emmm+|sort of|kind of|you know)/gi;

  var TONE_FORMAL = /(您|敬请|烦请|务必|兹|贵司|正式|严谨|专业|书面|商务|公函|学术|客观|克制|please kindly|dear|sincerely|formal|professional)/gi;
  var TONE_CASUAL = /(哈+|啦|呗|嘛|咱|哥们|姐妹|大佬|轻松|口语|活泼|俏皮|接地气|随便|hi\b|hey\b|gonna|wanna|folks|casual|friendly|conversational)/gi;

  var AUDIENCE_HEAD = '(?:(?:[0-9]{1,2}\\s*[-~至到]\\s*[0-9]{1,2}\\s*岁)\\s*的?\\s*)?';
  var AUDIENCE_MOD = '(?:(?:年轻|中年|老年|新手|资深|初级|高级|专业|非技术|技术|企业|个人|B端|C端|海外|国内|一线|下沉|小众|大众|忙碌|busy|young|senior|junior|professional|non-technical|technical|enterprise|individual|global|local)\\s*的?\\s*)*';
  var AUDIENCE_NOUN = '(?:上班族|职场人|打工人|程序员|开发者|工程师|设计师|产品经理|运营|市场人员|营销人员|销售人员|管理者|高管|创始人|创业者|投资人|客户|消费者|用户|读者|粉丝|学生|大学生|研究生|家长|儿童|青少年|老年人|宝妈|求职者|面试官|同事|团队成员|领导|老板|员工|学员|考生|医生|教师|老师|律师|博主|创作者|founders?|developers?|engineers?|designers?|product managers?|executives?|students?|beginners?|readers?|customers?|users?|managers?|investors?|marketers?|sales teams?|creators?|parents?|kids?|teenagers?|professionals?)';

  var FORMAT_RULES = [
    { re: /\bJSON\b/i, zh: 'JSON', en: 'JSON', p: 10 },
    { re: /\bMarkdown\b|\bmd\s*格式/i, zh: 'Markdown', en: 'Markdown', p: 9 },
    { re: /\bCSV\b|逗号分隔/i, zh: 'CSV', en: 'CSV', p: 9 },
    { re: /\bYAML\b/i, zh: 'YAML', en: 'YAML', p: 9 },
    { re: /小红书|xiaohongshu|rednote/i, zh: '小红书风格', en: 'Xiaohongshu-style post', p: 8, channel: true },    { re: /公众号|微信图文|wechat article/i, zh: '公众号图文', en: 'WeChat article', p: 8, channel: true },
    { re: /微博|weibo/i, zh: '微博文案', en: 'Weibo post', p: 8, channel: true },
    { re: /短视频|抖音|快手|tiktok|reels?/i, zh: '短视频脚本', en: 'short-video script', p: 8, channel: true },
    { re: /演示文稿|幻灯片|\bPPT\b|slides?|deck/i, zh: '演示文稿大纲', en: 'slide deck outline', p: 8 },
    { re: /思维导图|mind\s*map/i, zh: '思维导图', en: 'mind map', p: 8 },
    { re: /表格|table/i, zh: '表格', en: 'table', p: 7 },
    { re: /邮件|email/i, zh: '邮件', en: 'email', p: 7 },
    { re: /报告|report/i, zh: '报告', en: 'report', p: 6 },
    { re: /清单|列表|bullets?|checklist/i, zh: '清单', en: 'checklist', p: 6 },
    { re: /大纲|outline/i, zh: '结构化大纲', en: 'structured outline', p: 6 },
    { re: /摘要|summary/i, zh: '摘要', en: 'summary', p: 6 },
    { re: /方案|proposal|计划书/i, zh: '方案', en: 'proposal', p: 6 },
    { re: /剧本|screenplay|script (?:for|of)/i, zh: '剧本', en: 'script', p: 6 },
    { re: /代码|code snippet/i, zh: '代码', en: 'code', p: 5 },
    { re: /文案|copywriting|\bcopy\b/i, zh: '推广文案', en: 'marketing copy', p: 5 },
    { re: /诗|poem|poetry/i, zh: '诗', en: 'poem', p: 5 },
    { re: /口号|标语|slogan|tagline/i, zh: '口号', en: 'tagline', p: 5 },
    { re: /行程|itinerary/i, zh: '行程表', en: 'itinerary', p: 6 }
  ];

  /* ------------------------------------------------------------------ *
   * Cleaning / redundancy
   * ------------------------------------------------------------------ */

  function splitSentences(text) {
    var s = String(text || ''), out = [], start = 0, m;
    var re = /[。！？!?；;\n]+|\.(?=\s|$)/g;
    while ((m = re.exec(s))) {
      var end = m.index + m[0].length;
      var chunk = s.slice(start, end).trim();
      if (chunk) out.push({ text: chunk, start: start, end: end });
      start = end;
    }
    var tail = s.slice(start).trim();
    if (tail) out.push({ text: tail, start: start, end: s.length });
    return out;
  }

  function splitClauses(text) {
    var s = String(text || '')
      .replace(/\r/g, ' ')
      .replace(/(?:并且|而且|同时|另外|以及|还有|但是|不过|而是|然后)/g, '，');
    return s.split(/[，,、；;。！？!?\n]+|\.(?=\s|$)/)
      .map(function (x) { return x.replace(/^(?:[-*•·–—]\s+|\d{1,2}[.)、]\s*)/, '').trim(); })
      .filter(function (x) { return x && !PUNCT_ONLY.test(x); });
  }

  function cleanText(raw) {
    var original = String(raw == null ? '' : raw).replace(/\u200b/g, '');
    var text = original.replace(/\r\n?/g, '\n');
    var items = [];

    var before = text;
    text = text.replace(/([，,。．.!！?？；;、])\1+/g, '$1');
    if (text !== before) items.push({ type: 'punct', text: '重复标点', count: countMatches(before, /([，,。．.!！?？；;、])\1+/g) });

    var greet = text.match(/^(?:你好|您好|hi|hello|hey|哈喽|在吗)[\s，,。．.!！~～]*/i);
    if (greet) { items.push({ type: 'filler', text: greet[0].trim(), count: 1 }); text = text.slice(greet[0].length); }

    var thanks = text.match(/[\s，,。．.!！]*(?:谢谢|感谢|拜托了?|thanks|thank you)[\s。．.!！]*$/i);
    if (thanks) { items.push({ type: 'filler', text: thanks[0].trim() || '谢谢', count: 1 }); text = text.slice(0, text.length - thanks[0].length); }

    var fillers = [];
    text = text.replace(FILLER, function (m) { fillers.push(m); return ''; });
    if (fillers.length) items.push({ type: 'filler', text: uniq(fillers).join('、'), count: fillers.length });

    text = text.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    // Drop exact duplicate lines.
    var lines = text.split('\n');
    var seenLines = Object.create(null), kept = [];
    lines.forEach(function (line) {
      var k = normKey(line);
      if (k.length > 8 && seenLines[k]) {
        items.push({ type: 'duplicate', text: line.trim().slice(0, 80), count: 1 });
      } else {
        if (k.length > 8) seenLines[k] = 1;
        kept.push(line);
      }
    });
    text = kept.join('\n');

    // Drop duplicate sentences inside a line.
    var seenSent = Object.create(null);
    text = text.split('\n').map(function (line) {
      var parts = line.split(/(?<=[。！？!?；;])/);
      if (parts.length < 2) return line;
      var out = [];
      parts.forEach(function (p) {
        var k = normKey(p);
        if (k.length > 10 && seenSent[k]) items.push({ type: 'duplicate', text: p.trim().slice(0, 80), count: 1 });
        else { if (k.length > 10) seenSent[k] = 1; out.push(p); }
      });
      return out.join('');
    }).join('\n');

    text = text.replace(/\n{3,}/g, '\n\n').trim();

    return {
      text: text,
      items: items,
      removedChars: Math.max(0, charLen(original) - charLen(text)),
      rawChars: charLen(original)
    };
  }

  function countMatches(s, re) {
    var m = String(s).match(re);
    return m ? m.length : 0;
  }

  /* ------------------------------------------------------------------ *
   * Field extraction
   * ------------------------------------------------------------------ */

  function stripLead(s) {
    var prev, out = String(s || '').trim();
    for (var i = 0; i < 4; i++) {
      prev = out;
      out = out.replace(LEAD_IN, '').trim();
      if (out === prev) break;
    }
    return out.replace(/[，,]\s*(?:好吗|可以吗|行吗|谢谢|拜托了?|thanks)[。.!！?？]*$/i, '').trim();
  }

  function isActionClause(text) {
    return ACTION_VERB.test(text.slice(0, 60));
  }

  function extractGoal(text, language) {
    var clauses = splitClauses(text);
    var best = null;
    for (var i = 0; i < clauses.length; i++) {
      var raw = clauses[i];
      if (raw.length < 2) continue;
      if (/^(角色|任务目标|目标|背景|范围|受众|目标受众|约束|约束条件|输出|输出格式|质量|质量要求|步骤|自检|role|objective|context|scope|audience|constraints|output|quality|steps)\s*[:：]/i.test(raw)) continue;
      var cleaned = stripLead(raw);
      if (cleaned.length < 2) continue;
      var head = cleaned.slice(0, 48);
      var score = 0;
      if (isActionClause(cleaned)) score += 5;
      if (/^(请|帮我|麻烦|我想|我需要|能不能|write|please|can you|could you|i need|i want)/i.test(raw)) score += 2;
      if (i === 0) score += 1.6;
      if (cleaned.length >= 6 && cleaned.length <= 140) score += 1;
      if (CONSTRAINT_HINT.test(cleaned) && !isActionClause(cleaned)) score -= 4;
      if (cleaned.length < 4 && !isActionClause(cleaned)) score -= 2;
      if (!best || score > best.score) best = { score: score, value: cleaned, evidence: raw.slice(0, 90), index: i };
    }

    if (!best || best.score < 3.5) {
      return { value: null, confidence: 0, explicit: false, evidence: null, inferred: false };
    }

    // Attach a following topic clause when the verb clause is too thin, or
    // when the topic is introduced with 关于/针对/围绕 after a comma.
    var next = clauses[best.index + 1];
    if (next && best.value.length < 22 && /^(关于|针对|围绕|就|对于|有关)/.test(next) && !/^(关于|针对|围绕|就|对于|有关)/.test(best.value)) {
      best.value = best.value.replace(/[：:，,]$/, '') + '，' + next;
    }
    var words = charLen(best.value);
    return {
      value: best.value,
      confidence: clamp(0.62 + (isActionClause(best.value) ? 0.28 : 0) + (words > 8 ? 0.06 : 0), 0, 0.98),
      explicit: true,
      evidence: best.evidence,
      inferred: false
    };
  }

  function trimTopic(s) {
    return String(s || '')
      .replace(/(?:的)?(?:(?:推广|营销|宣传|种草))?(?:文案|文章)$/, '')
      .replace(/(?:的)(?:代码|脚本|清单|大纲|摘要|邮件)$/, '')
      .replace(/[的\s]+$/, '')
      .trim();
  }

  function extractScope(text, goal, language, audience) {
    var value = null, explicit = false, evidence = null, includes = [], excludes = [];

    var m = text.match(/(?:关于|针对|围绕|聚焦(?:于)?|主题(?:是|为|：|:)?|范围(?:是|为|：|:)?)\s*([^，,。；;！？!?\n]{2,50})/);
    if (!m) m = text.match(/\b(?:about|regarding|concerning)\s+([^,.!?;\n]{2,60})/i);
    if (!m) m = text.match(/\bon\s+((?:our|the|my|a|an)\s+[^,.!?;\n]{2,50})/i);
    if (m) {
      var cand = trimTopic(m[1].trim());
      var audVal = audience && audience.value ? normKey(audience.value) : '';
      if (cand.length >= 2 && (!audVal || normKey(cand).indexOf(audVal) === -1)) {
        value = cand;
        explicit = true;
        evidence = m[0].slice(0, 90);
      }
    }

    var inc = text.match(/(?:包括|包含|覆盖|涉及|涵盖)\s*([^。；;\n]{2,80})/);
    if (inc) {
      includes = inc[1].split(/[、，,]|以及|和(?=[^的])|与/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1 && !PUNCT_ONLY.test(x); });
      if (!value) { value = includes[0]; explicit = true; evidence = inc[0].slice(0, 90); }
    }

    var exc = text.match(/(?:不包含|不包括|不含|排除|除去)\s*([^。；;\n]{2,60})/);
    if (exc) {
      excludes = exc[1].split(/[、，,]|以及|和|与/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
      if (!evidence) evidence = exc[0].slice(0, 90);
    }

    var focus = text.match(/(?:重点|侧重|主要)(?:看|关注|考虑|分析|讲|写|是)?\s*([^，,。；;]{2,60})/);
    if (focus) {
      includes = includes.concat(focus[1].split(/以及|和|与|、/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; }));
      if (!evidence) evidence = focus[0].slice(0, 90);
    }

    // Weekly/status updates often list the actual work after "这周做了…".
    // Keep those items as scope coverage instead of dropping them with the goal clause.
    var done = text.match(/(?:这周|本周|最近|近期|目前)(?:主要)?(?:做了|完成了|推进了|在忙|工作(?:是|包括|有))\s*([^。；;\n]{2,120})/);
    if (done) {
      includes = includes.concat(done[1].split(/以及|还有|、|，|,|和(?=[^的])/).map(function (x) {
        return x.replace(/^(?:就是|主要是|以及|还有)\s*/, '').trim();
      }).filter(function (x) { return x.length > 1 && !PUNCT_ONLY.test(x); }));
      if (!evidence) evidence = done[0].slice(0, 90);
    }

    if (!value && goal && goal.value) {
      var g = stripLead(goal.value)
        .replace(ACTION_VERB, '')
        .replace(/^(?:一个|一篇|一份|一段|一套|一条|个|篇|份|段|套|条)\s*/, '')
        .replace(/^(?:下面|以下|上述|这个|这份|这篇|这段|该)\s*/, '')
        .replace(/^(?:关于|针对|围绕|对于)\s*/, '')
        .replace(/[，,。；;].*$/, '')
        .trim();
      g = trimTopic(g);
      if (g.length >= 2 && g.length <= 48) {
        value = g;
        explicit = false;
        evidence = goal.value.slice(0, 90);
      }
    }

    return {
      value: value,
      includes: uniq(includes),
      excludes: uniq(excludes),
      explicit: explicit,
      confidence: explicit ? 0.9 : (value ? 0.55 : 0),
      evidence: evidence,
      inferred: !!value && !explicit
    };
  }

  function looksLikeAudience(cand) {
    var c = String(cand || '').trim();
    if (!c) return false;
    if (/^(?:these|those|people who|anyone who|everyone who)\b/i.test(c)) return true;
    if (new RegExp('(?:' + AUDIENCE_NOUN + ')\\s*$', 'i').test(c)) return true;
    if (/[\u4e00-\u9fa5]/.test(c) && /(用户|读者|客户|团队|同事|领导|老板|员工|开发者|设计师|产品经理|运营|人群|受众|粉丝|家长|孩子|学员|考生|上班族|职场人|打工人)$/.test(c)) return true;
    return false;
  }

  function extractAudience(text, language) {
    var explicit = false, value = null, evidence = null;

    var patterns = [
      /(?:目标受众|目标人群|受众|读者|用户群体|人群|对象|audience|persona)\s*(?:是|为|：|:)?\s*([^，,。；;！？!?.\n]{2,30})/i,
      /(?:发给|写给|面向|针对|供|说给|讲给|推送給|推送给)\s*([^，,。；;！？!?]{2,28}?)(?:看|听|使用|阅读|参考|，|,|。|；|;|!|！|？|\?|$)/i,
      /(?:给)\s*([^，,。；;！？!?]{0,22}?(?:用户|读者|客户|团队|同事|领导|老板|员工|开发者|设计师|产品经理|运营|人群|受众|粉丝|家长|孩子|学员|考生|founders?|developers?|users?|readers?|customers?|managers?|teams?))\s*(?:看|听|用|阅读|参考)?/i,
      /for\s+([^,.!?\n]{2,40}?)(?:[,.!?]|$)/i
    ];

    for (var i = 0; i < patterns.length; i++) {
      var m = text.match(patterns[i]);
      if (!m) continue;
      var cand = m[1].trim().replace(/^(?:the|a|an)\s+/i, '').replace(/\s+(?:who|that)\s+.*$/i, '');
      var ok = cand.length >= 2 && cand.length <= 40 && !/^(一个|一份|一下|一些|我们|你们|他们)/.test(cand);
      if (!ok) continue;
      // The English "for ..." pattern is broad: it must look like people to count as an audience.
      if (i === patterns.length - 1 && !looksLikeAudience(cand)) continue;
      value = cand;
      explicit = true;
      evidence = m[0].slice(0, 90);
      break;
    }

    if (!value) {
      var re = new RegExp(AUDIENCE_HEAD + AUDIENCE_MOD + AUDIENCE_NOUN, 'i');
      var m2 = text.match(re);
      if (m2) {
        var tail = text.slice(m2.index + m2[0].length, m2.index + m2[0].length + 8);
        if (!/^(?:的)?(?:登录|接口|数据|体验|需求|画像|反馈|信息|内容|名称|列表|流程|系统|端|侧)/.test(tail)) {
          value = m2[0].trim();
          explicit = false;
          evidence = m2[0];
        }
      }
    }

    if (!value) {
      var inferred = inferAudience(text);
      if (inferred) { value = inferred; explicit = false; evidence = '根据任务类型推断'; }
    }

    return {
      value: value,
      explicit: explicit,
      confidence: explicit ? 0.92 : (value ? 0.55 : 0),
      evidence: evidence,
      inferred: !!value && !explicit
    };
  }

  function inferAudience(text) {
    var t = String(text || '');
    if (/周报|日报|月报|汇报|述职|工作总结/.test(t)) return '直属上级与团队成员';
    if (/代码审查|code review|重构|技术方案|审查.{0,12}代码|代码.{0,12}审查|(?:代码|接口|编程|bug|部署|database|api)/i.test(t)) return '开发团队';
    if (/论文|文献|学术|研究综述/.test(t)) return '同行研究者';
    if (/课程|教学|讲义|学生|培训/.test(t)) return '学习者';
    if (/简历|求职|面试/.test(t)) return '招聘方';
    return null;
  }

  function classifyConstraint(text) {
    if (/(\d+\s*(?:字|词|页|分钟|秒|条|行|字符|words?|characters?|pages?|minutes?)|不超过|不少于|至少|最多|以内|以下|以上|左右|篇幅|字数|no more than|at most|at least|under \d)/i.test(text)) return 'length';
    if (/(格式|输出成|整理成|做成|写成|JSON|Markdown|表格|清单|PPT|邮件|CSV|format)/i.test(text)) return 'format';
    if (/(最好|尽量|希望|建议|可以|不妨|prefer|ideally|try to)/i.test(text)) return 'prefer';
    if (/(不要|不能|不得|禁止|避免|排除|don't|do not|avoid|no hype|no fluff)/i.test(text)) return 'avoid';
    if (/(语气|风格|正式|口语|轻松|活泼|严谨|专业|客观|中立|幽默|简洁|详细|友好|亲切|tone|style|voice|formal|casual|concise|detailed|friendly|professional)/i.test(text)) return 'style';
    if (/(必须|务必|一定要|需要|要求|确保|保持|突出|强调|包含|包括|只|仅|重点|侧重|关注|must|should|need to|include|focus on|keep)/i.test(text)) return 'must';
    return 'other';
  }

  function extractConstraints(clauses, goal, language) {
    var out = [], seen = Object.create(null);
    var goalKey = goal && goal.value ? normKey(goal.value) : '';
    clauses.forEach(function (clause) {
      var t = stripLead(clause).replace(/^(?:要|需要|然后|另外|同时|并且|而且)\s*/, '').trim();
      if (!t || t.length < 2) return;
      if (!CONSTRAINT_HINT.test(t) && !/^\d+\s*(?:字|词|页|分钟|words?)/i.test(t)) return;
      if (isActionClause(t) && !/^(不要|不能|不得|禁止|避免|必须|务必|至少|最多|不超过)/.test(t) && !/^\d/.test(t)) return;
      var key = normKey(t);
      if (!key || seen[key]) return;
      if (goalKey && goalKey.indexOf(key) !== -1 && key.length > 4) return;
      seen[key] = 1;
      out.push({ text: t, kind: classifyConstraint(t), source: clause.slice(0, 90) });
    });
    return out;
  }

  function extractOutput(text, goal, language) {
    var form = null, channel = null, base = null, explicit = false, evidence = null;
    var clauses = splitClauses(text);
    var formatClauses = clauses.filter(function (c) {
      return /(输出|给出|返回|整理成|做成|写成|以.{0,8}格式|output|return|format|deliver)/i.test(c) && !/^(不|无)/.test(c);
    });
    var pool = formatClauses.length ? formatClauses.join('，') : '';
    var fallbackPool = /(小红书|公众号|微博|抖音|短视频|json|markdown|表格|邮件|ppt|幻灯片|大纲|清单|摘要|剧本|行程|slogan|口号)/i.test(text) ? text : '';
    var searchPool = pool || fallbackPool;

    var pools = [];
    if (searchPool) pools.push(searchPool);
    if (fallbackPool && fallbackPool !== searchPool) pools.push(fallbackPool);
    for (var pi = 0; pi < pools.length && !form; pi++) {
      var activePool = pools[pi];
      var best = null, bestChannel = null;
      FORMAT_RULES.forEach(function (rule) {
        var m = activePool.match(rule.re);
        if (!m) return;
        if (rule.channel) { if (!bestChannel || rule.p > bestChannel.p) bestChannel = rule; }
        else if (!best || rule.p > best.p) best = rule;
      });
      if (bestChannel || best) {
        channel = bestChannel ? bestChannel[language] : null;
        base = best ? best[language] : null;
        form = combineForm(channel, base, language);
        if (language === 'zh' && form === '清单' && /建议|修复/.test(text)) form = '问题清单 + 修复建议';
        if (language === 'en' && form === 'checklist' && /fix|recommend/i.test(text)) form = 'issue list + fixes';
        explicit = true;
        evidence = (bestChannel ? bestChannel.re : best.re).exec(activePool);
        evidence = evidence ? evidence[0] : null;
      }
    }

    var length = null;
    var lm = text.match(/(\d+(?:\.\d+)?)\s*(?:[-~至到]\s*(\d+(?:\.\d+)?))?\s*(字|词|页|分钟|秒|条|行|字符|words?|characters?|pages?|minutes?)/i);
    if (lm) {
      var unit = lm[3].toLowerCase().replace(/s$/, '');
      var unitZh = { '字': '字', '词': '词', '页': '页', '分钟': '分钟', '秒': '秒', '条': '条', '行': '行', '字符': '字符', 'word': '词', 'character': '字符', 'page': '页', 'minute': '分钟' }[unit] || unit;
      var unitEn = { '字': 'characters', '词': 'words', '页': 'pages', '分钟': 'minutes', '秒': 'seconds', '条': 'items', '行': 'lines', '字符': 'characters', 'word': 'words', 'character': 'characters', 'page': 'pages', 'minute': 'minutes' }[unit] || unit;
      if (language === 'zh') {
        if (lm[2]) length = '约 ' + lm[1] + '–' + lm[2] + ' ' + unitZh;
        else if (/不超过|以内|以下|最多|no more than|at most|under/i.test(text)) length = '不超过 ' + lm[1] + ' ' + unitZh;
        else if (/至少|不少于|最少|at least/i.test(text)) length = '不少于 ' + lm[1] + ' ' + unitZh;
        else length = '约 ' + lm[1] + ' ' + unitZh;
      } else {
        if (lm[2]) length = 'about ' + lm[1] + '–' + lm[2] + ' ' + unitEn;
        else if (/不超过|以内|以下|最多|no more than|at most|under/i.test(text)) length = 'under ' + lm[1] + ' ' + unitEn;
        else if (/至少|不少于|最少|at least/i.test(text)) length = 'at least ' + lm[1] + ' ' + unitEn;
        else length = 'about ' + lm[1] + ' ' + unitEn;
      }
      explicit = true;
    } else {
      var lm2 = text.match(/(一句话|三句话|一段话|简短|详细|一页|半页|one sentence|three sentences|one page|brief|detailed)/i);
      if (lm2) {
        var map = { '一句话': '一句话（约 30 字）', '三句话': '三句话', '一段话': '一段话（约 100 字）', '简短': '简短（约 200 字）', '详细': '详细展开', '一页': '一页以内', '半页': '半页以内', 'one sentence': 'one sentence', 'three sentences': 'three sentences', 'one page': 'one page', 'brief': 'brief', 'detailed': 'detailed' };
        length = map[lm2[0].toLowerCase()] || lm2[0];
        explicit = true;
      }
    }

    var structure = null;
    if (/(分点|要点|bullet|列表|list)/i.test(text)) structure = language === 'zh' ? '分点列出，每点一句话' : 'bullet points, one sentence each';
    else if (/(表格|table)/i.test(text)) structure = language === 'zh' ? '表格呈现，含表头' : 'table with headers';
    else if (/(先.{0,10}后|先给.{0,10}再|结论先行|总分总|conclusion first)/i.test(text)) {
      var sm = text.match(/(先[^，,。；;]{0,12}后[^，,。；;]{0,12}|结论先行|总分总|conclusion first)/i);
      structure = sm ? sm[0] : null;
    } else if (/(标题|heading|title)/i.test(text)) structure = language === 'zh' ? '含标题与分段' : 'with headings and paragraphs';

    return {
      form: form,
      channel: channel,
      base: base,
      length: length,
      structure: structure,
      explicit: explicit,
      suggested: !form,
      confidence: form ? (explicit ? 0.9 : 0.6) : 0,
      evidence: evidence
    };
  }

  function combineForm(channel, base, language) {
    if (channel && base) {
      if (language === 'zh') {
        if (channel.indexOf(base) !== -1) return channel;
        if ((base === '推广文案' || base === '文案') && /文案$/.test(channel)) return channel;
        if (base === '推广文案' || base === '文案') return channel + '文案';
        return channel + base;
      }
      if (channel.toLowerCase().indexOf(base.toLowerCase()) !== -1) return channel;
      return channel + ' / ' + base;
    }
    if (channel) return channel + (language === 'zh' && !/(文案|脚本|图文|邮件|清单|大纲|摘要|报告)$/.test(channel) ? '文案' : '');
    if (base) return base;
    return null;
  }

  function extractRole(text, language) {
    var m = text.match(/(?:你是(?:一位|一个|一名)?|你作为一名|你作为一个|作为(?:一位|一个|一名)?|扮演|身份(?:是|：|:))\s*([^，,。；;\n]{2,40})/i);
    if (m) {
      var v = m[1].trim()
        .replace(/^(?:一位|一个|一名|位|名)\s*/, '')
        .replace(/[。.!！]$/, '');
      if (v.length >= 2) return { value: v, explicit: true, evidence: m[0].slice(0, 80), inferred: false };
    }
    var m2 = text.match(/\b(?:you are|act as|as an?)\s+([^,.!?\n]{2,60})/i);
    if (m2) {
      var v2 = m2[1].trim().replace(/^(?:a|an|the)\s+/i, '');
      return { value: v2, explicit: true, evidence: m2[0].slice(0, 80), inferred: false };
    }
    return { value: null, explicit: false, evidence: null, inferred: false };
  }

  function extractContext(text, language) {
    var m = text.match(/(?:背景|目前|当前|我们现在|我们公司|项目背景|产品是|应用场景|使用场景|因为|由于)[^。；;\n]{4,90}/);
    if (!m) return null;
    var v = m[0].trim();
    return v.length >= 6 ? v.slice(0, 120) : null;
  }

  function inferDomain(text, language) {
    var t = String(text || '');
    var domains = [
      { re: /(周报|日报|月报|汇报|述职|工作总结|会议纪要|weekly report|status update|standup)/i, zh: '高效沟通顾问', en: 'communication consultant' },
      { re: /(代码|编程|程序|接口|api|函数|重构|代码审查|报错|debug|code|software|deploy)/i, zh: '资深软件工程师', en: 'senior software engineer' },
      { re: /(文案|营销|广告|品牌|推广|种草|slogan|copywriting|marketing|campaign)/i, zh: '资深品牌文案策划', en: 'senior brand copywriter' },
      { re: /(小说|故事|剧本|角色|情节|章节|网文|fiction|novel|screenplay|story)/i, zh: '职业小说家与编剧', en: 'professional novelist and screenwriter' },
      { re: /(论文|学术|文献|研究|摘要|期刊|paper|academic|research|thesis)/i, zh: '学术写作与研究助理', en: 'academic writing and research assistant' },
      { re: /(数据|报表|指标|sql|分析|dashboard|data|metric|analytics)/i, zh: '数据分析师', en: 'data analyst' },
      { re: /(产品|需求|prd|用户故事|功能设计|product|roadmap|user story)/i, zh: '资深产品经理', en: 'senior product manager' },
      { re: /(翻译|translate|本地化|localization)/i, zh: '专业译者', en: 'professional translator' },
      { re: /(教学|课程|讲义|学生|培训|teaching|course|lesson)/i, zh: '经验丰富的教师', en: 'experienced educator' },
      { re: /(法律|合同|条款|合规|legal|contract|compliance)/i, zh: '法律顾问', en: 'legal counsel' },
      { re: /(财务|预算|投资|估值|finance|budget|investment)/i, zh: '财务分析师', en: 'financial analyst' },
      { re: /(设计|ui|ux|视觉|交互|design|figma)/i, zh: '资深设计师', en: 'senior designer' },
      { re: /(运营|增长|社群|活动|用户运营|growth|community|operations)/i, zh: '增长运营专家', en: 'growth operations specialist' },
      { re: /(简历|面试|求职|职业|resume|interview|career)/i, zh: '职业发展顾问', en: 'career coach' },
      { re: /(旅行|行程|攻略|酒店|travel|itinerary|trip)/i, zh: '旅行规划师', en: 'travel planner' },
      { re: /(健身|训练|饮食|减脂|fitness|workout|nutrition)/i, zh: '健身教练', en: 'fitness coach' },
      { re: /(邮件|email|沟通|汇报|周报|report|meeting)/i, zh: '高效沟通顾问', en: 'communication consultant' }
    ];
    for (var i = 0; i < domains.length; i++) if (domains[i].re.test(t)) return domains[i][language];
    return language === 'zh' ? '资深领域专家' : 'senior domain expert';
  }

  function taskType(goalText, keywords) {
    var g = String(goalText || '');
    if (/(周报|日报|月报|汇报|述职|工作总结|会议纪要|weekly|status update|standup)/i.test(g)) return 'summary';
    if (/(代码|编程|bug|接口|重构|审查|code|review|debug|refactor)/i.test(g)) return 'code';
    var kw = (keywords || []).join(' ');
    var t = g + ' ' + kw;
    // "bug" alone in the body is not enough: a weekly report that mentions a bug
    // is still a report. Require a strong code signal outside a report/copy goal.
    if (/(代码审查|代码|编程|接口|重构|报错|函数|debug|refactor|unit test|\bapi\b)/i.test(kw) && !/(周报|汇报|文案|推广|营销|report)/.test(g)) return 'code';
    if (/(文案|推广|营销|种草|小红书|广告|copy|marketing|post|launch)/i.test(t)) return 'copy';
    if (/(总结|摘要|纪要|概括|summary|summari|minutes)/i.test(t)) return 'summary';
    if (/(分析|报告|调研|评估|analys|report|research)/i.test(t)) return 'analysis';
    if (/(翻译|translate)/i.test(t)) return 'translation';
    if (/(计划|方案|行程|规划|plan|proposal|itinerary)/i.test(t)) return 'plan';
    return 'general';
  }

  function defaultFormat(a) {
    var lang = a.language;
    var type = taskType(a.goal.value, a.keywords);
    var zh = {
      code: '问题清单 + 修复建议（含代码块）',
      copy: '标题 + 正文 + 行动号召',
      summary: '摘要 + 关键要点 + 待办事项',
      analysis: '结论先行 + 依据 + 建议',
      translation: '译文（保留原文段落结构）',
      plan: '分阶段计划表（目标 / 动作 / 时间 / 负责人）',
      general: '结构化 Markdown（标题 + 分点）'
    };
    var en = {
      code: 'issue list + fixes with code blocks',
      copy: 'headline + body + call to action',
      summary: 'summary + key points + action items',
      analysis: 'conclusion first + evidence + recommendations',
      translation: 'translation preserving paragraph structure',
      plan: 'phased plan table (goal / action / timing / owner)',
      general: 'structured Markdown (headings + bullets)'
    };
    return (lang === 'zh' ? zh : en)[type] || (lang === 'zh' ? zh.general : en.general);
  }

  function defaultStructure(a) {
    var lang = a.language;
    var type = taskType(a.goal.value, a.keywords);
    if (lang === 'zh') {
      if (type === 'code') return '按严重程度排序：文件/位置 → 问题 → 影响 → 修复建议';
      if (type === 'copy') return '钩子开头 → 2–3 个卖点场景 → 结尾互动引导';
      if (type === 'summary') return '一句话结论 → 3–5 条要点 → 待办与负责人';
      if (type === 'analysis') return '结论 → 数据/依据 → 风险 → 建议';
      if (type === 'plan') return '目标 → 阶段拆分 → 时间表 → 风险预案';
      return '开头一句话结论 → 分点展开 → 结尾行动建议';
    }
    if (type === 'code') return 'ordered by severity: file/location → issue → impact → fix';
    if (type === 'copy') return 'hook → 2–3 benefit scenes → closing call to action';
    if (type === 'summary') return 'one-line takeaway → 3–5 key points → owners and next steps';
    if (type === 'analysis') return 'conclusion → evidence → risks → recommendations';
    if (type === 'plan') return 'goal → phases → timeline → risk plan';
    return 'one-line conclusion → supporting bullets → next action';
  }

  function defaultLength(a) {
    var lang = a.language;
    var type = taskType(a.goal.value, a.keywords);
    if (lang === 'zh') {
      if (type === 'summary') return '约 300–500 字';
      if (type === 'copy') return '约 300 字，标题不超过 20 字';
      if (type === 'code') return '按问题数量而定，不省略关键代码';
      return '约 500–800 字，按需增减';
    }
    if (type === 'summary') return 'about 200–300 words';
    if (type === 'copy') return 'about 150–200 words, headline under 12 words';
    if (type === 'code') return 'as long as needed; do not omit critical code';
    return 'about 400–600 words, adjust as needed';
  }

  function detectTone(text) {
    var formal = (String(text).match(TONE_FORMAL) || []).length;
    var casual = (String(text).match(TONE_CASUAL) || []).length;
    if (/语气\s*(?:要|偏|更)?\s*(?:轻松|口语|活泼|随性)|tone[^.]{0,20}(?:casual|friendly|conversational)/i.test(text)) casual += 2;
    if (/语气\s*(?:要|偏|更)?\s*(?:正式|严谨|专业|书面)|tone[^.]{0,20}(?:formal|professional)/i.test(text)) formal += 2;
    if (formal > casual + 1) return 'formal';
    if (casual > formal) return 'casual';
    return 'neutral';
  }

  /* ------------------------------------------------------------------ *
   * Structured prompt parsing (for re-optimization)
   * ------------------------------------------------------------------ */

  function parseSections(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var list = [], current = null;
    lines.forEach(function (line) {
      var m = line.match(/^\s{0,3}#{1,6}\s*(.+?)\s*$/);
      if (!m) m = line.match(/^\s{0,3}\*\*(.+?)\*\*\s*$/);
      if (m) {
        current = { title: m[1].trim(), lines: [] };
        list.push(current);
      } else if (current) {
        current.lines.push(line);
      }
    });
    return list;
  }

  function classifyHeading(title) {
    var t = String(title).toLowerCase().trim();
    if (/(受众|读者|目标用户|用户群体|audience|target audience)/.test(t)) return 'audience';
    if (/(范围|scope)/.test(t)) return 'scope';
    if (/(背景|上下文|context|background)/.test(t)) return 'context';
    if (/(任务目标|目标|任务|objective|task|goal)/.test(t) && !/(范围|scope|受众|读者|audience)/.test(t)) return 'goal';
    if (/(约束|要求|constraint|requirement)/.test(t)) return 'constraints';
    if (/(输出格式|输出要求|输出|格式|output|format|deliverable)/.test(t)) return 'output';
    if (/(质量|标准|自检|验收|quality|acceptance)/.test(t)) return 'quality';
    if (/(角色|身份|role|persona)/.test(t)) return 'role';
    if (/(步骤|流程|steps?|process)/.test(t)) return 'steps';
    if (/(示例|样例|example)/.test(t)) return 'examples';
    return null;
  }

  function sectionText(sec) {
    return sec.lines.join('\n').trim();
  }

  function bulletsOf(text) {
    return String(text || '').split('\n').map(function (l) {
      return l.replace(/^\s*(?:[-*•·]|\d+[.)、])\s*/, '').trim();
    }).filter(function (l) { return l && !PUNCT_ONLY.test(l); });
  }

  function parseStructured(text) {
    var secs = parseSections(text);
    var map = Object.create(null);
    secs.forEach(function (sec) {
      var key = classifyHeading(sec.title);
      if (key && !map[key]) map[key] = sec;
    });
    var core = ['goal', 'scope', 'audience', 'constraints', 'output', 'role'].filter(function (k) { return map[k]; });
    if (core.length < 2) return null;
    return map;
  }

  /* ------------------------------------------------------------------ *
   * Analysis
   * ------------------------------------------------------------------ */

  function extractKeywords(text, language) {
    var tokens = segmentWords(text, language);
    var counts = Object.create(null), order = Object.create(null), idx = 0;
    tokens.forEach(function (tok) {
      var t = String(tok).trim();
      if (!t) return;
      if (PUNCT_ONLY.test(t)) return;
      var key = t.toLowerCase();
      var min = language === 'zh' ? 2 : 3;
      if (charLen(t) < min) return;
      if ((language === 'zh' ? ZH_STOP : EN_STOP)[key]) return;
      if (/^\d+$/.test(t)) return;
      if (!counts[key]) { counts[key] = 0; order[key] = idx++; }
      counts[key] += 1;
    });
    return Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || order[a] - order[b];
    }).slice(0, 10);
  }

  function analyzePlain(source, language) {
    var sentences = splitSentences(source);
    var clauses = splitClauses(source);
    var goal = extractGoal(source, language);
    var role = extractRole(source, language);
    var audienceSource = role.evidence ? source.replace(role.evidence, ' ') : source;
    var audience = extractAudience(audienceSource, language);
    var scope = extractScope(source, goal, language, audience);
    var constraints = extractConstraints(clauses, goal, language);
    var output = extractOutput(source, goal, language);
    var context = extractContext(source, language);
    return {
      goal: goal,
      scope: scope,
      audience: audience,
      constraints: constraints,
      output: output,
      role: role,
      context: context
    };
  }

  function mergeStructured(text, language, map) {
    var goalText = map.goal ? sectionText(map.goal) : '';
    var base = analyzePlain(goalText || stripSections(text), language);

    var roleText = map.role ? sectionText(map.role) : '';
    if (roleText) {
      var roleVal = roleText.split('\n')[0]
        .replace(/^你\s*(?:是一位|是一个|是一名|是)\s*/, '')
        .replace(/^(?:一位|一个|一名)\s*/, '')
        .replace(/^you are (?:a|an|the)?\s*/i, '')
        .replace(/[。.!！]$/, '').trim();
      if (roleVal) base.role = { value: roleVal, explicit: true, evidence: roleText.slice(0, 80), inferred: false };
    }

    if (goalText) {
      base.goal = { value: goalText.replace(/\n+/g, ' ').trim(), confidence: 0.97, explicit: true, evidence: goalText.slice(0, 90), inferred: false };
    }

    if (map.audience) {
      var aud = sectionText(map.audience).replace(/\n+/g, ' ').trim();
      if (aud) base.audience = { value: aud, explicit: true, confidence: 0.95, evidence: aud.slice(0, 80), inferred: false };
    }

    if (map.scope) {
      var scopeLines = map.scope.lines.map(function (l) { return l.trim(); }).filter(Boolean);
      var value = null, includes = [], excludes = [], context = null;
      scopeLines.forEach(function (line) {
        var t = line.replace(/^\s*(?:[-*•·]|\d+[.)、])\s*/, '');
        var m = t.match(/^(主题|范围|topic|scope)\s*[:：]\s*(.+)$/i);
        if (m) { value = m[2].trim(); return; }
        m = t.match(/^(覆盖|包括|covers?|includes?)\s*[:：]\s*(.+)$/i);
        if (m) { includes = m[2].split(/[、，,]|以及|和|与/).map(function (x) { return x.trim(); }).filter(Boolean); return; }
        m = t.match(/^(不包含|不包括|排除|excludes?|out of scope)\s*[:：]\s*(.+)$/i);
        if (m) { excludes = m[2].split(/[、，,]|以及|和|与/).map(function (x) { return x.trim(); }).filter(Boolean); return; }
        m = t.match(/^(背景|background)\s*[:：]\s*(.+)$/i);
        if (m) { context = m[2].trim(); return; }
        if (!value) value = t;
      });
      if (value || includes.length) {
        base.scope = { value: value, includes: includes, excludes: excludes, explicit: true, confidence: 0.95, evidence: sectionText(map.scope).slice(0, 90), inferred: false };
      }
      if (context) base.context = context;
    }

    if (map.constraints) {
      var cs = bulletsOf(sectionText(map.constraints)).map(function (t) {
        return { text: t.replace(/^(?:偏好|Preference)\s*[:：]\s*/i, ''), kind: classifyConstraint(t), source: '结构化输入' };
      });
      if (cs.length) base.constraints = cs;
    }

    if (map.output) {
      var outLines = bulletsOf(sectionText(map.output));
      var form = null, length = null, structure = null;
      outLines.forEach(function (t) {
        var m = t.match(/^(形式|格式|form|format)\s*[:：]\s*(.+)$/i); if (m) { form = m[2].trim(); return; }
        m = t.match(/^(结构|structure)\s*[:：]\s*(.+)$/i); if (m) { structure = m[2].trim(); return; }
        m = t.match(/^(长度|篇幅|length)\s*[:：]\s*(.+)$/i); if (m) { length = m[2].trim(); return; }
      });
      if (form || length || structure) {
        base.output = {
          form: form, channel: null, base: null, length: length, structure: structure,
          explicit: true, suggested: !form, confidence: form ? 0.95 : 0.7, evidence: sectionText(map.output).slice(0, 90)
        };
      }
    }

    return base;
  }

  function stripSections(text) {
    var lines = String(text || '').split('\n');
    var out = [], skip = false;
    lines.forEach(function (line) {
      if (/^\s{0,3}#{1,6}\s+/.test(line) || /^\s{0,3}\*\*.+\*\*\s*$/.test(line)) { skip = true; return; }
      if (!skip && line.trim()) out.push(line);
    });
    return out.join('\n') || text;
  }

  function analyze(input) {
    var text = String(input == null ? '' : input);
    var language = detectLanguage(text);
    var structured = parseStructured(text);
    var base, cleaned, items = [], removedChars = 0, sourceText;

    if (structured) {
      base = mergeStructured(text, language, structured);
      sourceText = text;
      cleaned = { text: text, items: [], removedChars: 0, rawChars: charLen(text) };
    } else {
      cleaned = cleanText(text);
      sourceText = cleaned.text;
      base = analyzePlain(sourceText, language);
      items = cleaned.items;
      removedChars = cleaned.removedChars;
    }

    if (!base.goal.value) {
      // Last resort: use the first meaningful line so the UI still has an anchor.
      var firstLine = sourceText.split('\n').map(function (l) { return l.trim(); }).filter(Boolean)[0] || '';
      if (firstLine.length >= 2) base.goal = { value: firstLine.slice(0, 160), confidence: 0.35, explicit: false, evidence: firstLine.slice(0, 90), inferred: true };
    }

    var stats = buildStats(sourceText, language);
    var a = {
      version: VERSION,
      original: text,
      cleaned: cleaned.text,
      language: language,
      fromStructure: !!structured,
      goal: base.goal,
      scope: base.scope,
      audience: base.audience,
      constraints: base.constraints,
      output: base.output,
      role: base.role,
      context: base.context,
      tone: detectTone(text),
      keywords: extractKeywords(sourceText, language),
      stats: stats,
      redundancy: { items: items, removedChars: removedChars, rawChars: cleaned.rawChars || charLen(text) }
    };
    return refresh(a);
  }

  function refresh(a) {
    if (!a.output.form) {
      a.output.form = defaultFormat(a);
      a.output.suggested = true;
    }
    if (!a.output.structure && a.output.explicit) a.output.structure = null;
    a.stats = buildStats(a.original, a.language);
    var q = computeQuality(a);
    a.quality = q;
    a.issues = buildIssues(a);
    return a;
  }

  function buildStats(text, language) {
    var sentences = splitSentences(text);
    var lens = sentences.map(function (s) { return charLen(s.text.replace(/\s+$/, '')); });
    var total = lens.reduce(function (x, y) { return x + y; }, 0);
    var vague = (String(text).match(VAGUE_WORD) || []).length;
    return {
      chars: charLen(text),
      sentences: sentences.length,
      paragraphs: String(text).split(/\n\s*\n/).filter(function (x) { return x.trim(); }).length || 1,
      words: (String(text).match(/[A-Za-z0-9_']+/g) || []).length + (language === 'zh' ? 0 : 0),
      avgSentence: sentences.length ? Math.round(total / sentences.length) : 0,
      longSentences: lens.filter(function (n) { return n > 70; }).length,
      vagueWords: vague
    };
  }

  function computeQuality(a) {
    var g = a.goal.value ? 70 : 18;
    if (a.goal.explicit) g += 12;
    if (a.goal.value && charLen(a.goal.value) >= 10) g += 8;
    if (a.goal.value && ACTION_VERB.test(a.goal.value)) g += 10;
    g = clamp(g, 0, 100);

    var s = a.scope.value ? 52 : 22;
    if (a.scope.explicit) s += 22;
    if (a.scope.includes.length) s += 16;
    if (a.scope.excludes.length) s += 10;
    s = clamp(s, 0, 100);

    var au = a.audience.value ? (a.audience.explicit ? 95 : 70) : 22;
    var c = a.constraints.length ? 44 + Math.min(34, a.constraints.length * 8) : 24;
    if (a.constraints.some(function (x) { return x.kind === 'length'; })) c += 10;
    if (a.constraints.some(function (x) { return x.kind === 'avoid'; })) c += 5;
    c = clamp(c, 0, 100);

    var o = 28;
    if (a.output.form) o = a.output.explicit ? 78 : 60;
    if (a.output.length) o += 8;
    if (a.output.structure) o += 8;
    if (a.output.form && a.output.length && a.output.structure) o += 6;
    o = clamp(o, 0, 100);

    var cl = 100;
    cl -= Math.min(35, a.redundancy.items.length * 7);
    cl -= Math.min(25, a.stats.longSentences * 8);
    cl -= Math.min(15, a.stats.vagueWords * 4);
    cl = clamp(cl, 0, 100);

    var total = Math.round(g * 0.28 + s * 0.18 + au * 0.14 + c * 0.16 + o * 0.14 + cl * 0.10);
    return {
      score: total,
      dims: [
        { key: 'goal', label: '目标清晰', score: g },
        { key: 'scope', label: '范围明确', score: s },
        { key: 'audience', label: '受众具体', score: au },
        { key: 'constraints', label: '约束可执行', score: c },
        { key: 'output', label: '输出可控', score: o },
        { key: 'clarity', label: '表达精炼', score: cl }
      ]
    };
  }

  function buildIssues(a) {
    var out = [];
    if (!a.goal.value) out.push({ level: 'high', title: '缺少可执行的核心任务', fix: '用「动词 + 对象」写清要完成什么，例如「写一份面向新手的 API 接入指南」。' });
    else if (charLen(a.goal.value) < 8) out.push({ level: 'mid', title: '核心任务过短', fix: '补充交付物、用途或判断标准，避免模型自由发挥。' });
    if (!a.scope.explicit && !a.scope.includes.length) out.push({ level: 'mid', title: '任务边界没有说清', fix: '补一句覆盖什么、不包含什么，例如「只写国内场景，不涉及海外合规」。' });
    if (!a.audience.value) out.push({ level: 'mid', title: '目标受众缺失', fix: '说明读者是谁、他们的知识水平与关心点，模型才能选对信息密度。' });
    if (!a.constraints.length) out.push({ level: 'mid', title: '缺少可验证的约束', fix: '至少给出字数、格式、语气或禁用项中的两项。' });
    if (!a.output.explicit) out.push({ level: 'mid', title: '输出格式未指定', fix: '写明交付物形式（表格 / 清单 / 邮件 / Markdown）与结构。' });
    if (!a.output.length) out.push({ level: 'low', title: '篇幅未约束', fix: '给出字数或段落数，避免回答过长或过短。' });
    if (a.stats.longSentences) out.push({ level: 'low', title: '存在 ' + a.stats.longSentences + ' 个过长句子', fix: '把一句话拆成「背景 + 要求」两句，降低模型漏读风险。' });
    if (a.redundancy.items.length) out.push({ level: 'low', title: '发现 ' + a.redundancy.items.length + ' 处冗余表达', fix: '重复句、口头语和重复标点已在新版本中清理。' });
    if (a.stats.vagueWords) out.push({ level: 'low', title: '有 ' + a.stats.vagueWords + ' 处模糊表述', fix: '把「尽量 / 一些 / 合适」换成可检查的数字或标准。' });
    if (!a.role.value) out.push({ level: 'low', title: '未指定专家角色（已自动补充）', fix: '优化版会按任务领域补一个角色；可在「校正解析」里改成你自己的身份。' });

    var order = { high: 0, mid: 1, low: 2 };
    out.sort(function (x, y) { return order[x.level] - order[y.level]; });
    return out.slice(0, 8);
  }

  /* ------------------------------------------------------------------ *
   * Tokenization & diff
   * ------------------------------------------------------------------ */

  var segmenterCache = Object.create(null);
  function segmentWords(text, language) {
    var s = String(text == null ? '' : text);
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        var loc = language === 'zh' ? 'zh-CN' : 'en';
        var seg = segmenterCache[loc] || (segmenterCache[loc] = new Intl.Segmenter(loc, { granularity: 'word' }));
        var out = [];
        var it = seg.segment(s);
        for (var part of it) out.push(part.segment);
        return out;
      } catch (e) { /* fall through */ }
    }
    return s.match(/[\u3400-\u4dbf\u4e00-\u9fff]|[A-Za-z0-9_']+|\s+|[^\s]/g) || [];
  }

  function diffTokens(a, b) {
    var out = [];

    function walk(a0, a1, b0, b1, level) {
      var pre = 0;
      while (a0 + pre < a1 && b0 + pre < b1 && a[a0 + pre] === b[b0 + pre]) pre++;
      if (pre) { out.push({ type: 'equal', a0: a0, a1: a0 + pre, b0: b0, b1: b0 + pre }); a0 += pre; b0 += pre; }

      var suf = 0;
      while (a1 - suf > a0 && b1 - suf > b0 && a[a1 - 1 - suf] === b[b1 - 1 - suf]) suf++;
      var aEnd = a1 - suf, bEnd = b1 - suf;

      if (aEnd > a0 || bEnd > b0) {
        if (aEnd <= a0) {
          out.push({ type: 'insert', a0: a0, a1: a0, b0: b0, b1: bEnd });
        } else if (bEnd <= b0) {
          out.push({ type: 'delete', a0: a0, a1: aEnd, b0: b0, b1: b0 });
        } else if ((aEnd - a0) * (bEnd - b0) <= 16000) {
          lcsDiff(a, b, a0, aEnd, b0, bEnd, out);
        } else {
          var anchors = uniqueAnchors(a, b, a0, aEnd, b0, bEnd);
          if (!anchors.length) {
            out.push({ type: 'delete', a0: a0, a1: aEnd, b0: b0, b1: b0 });
            out.push({ type: 'insert', a0: aEnd, a1: aEnd, b0: b0, b1: bEnd });
          } else {
            var pa = a0, pb = b0;
            anchors.forEach(function (an) {
              if (an.ai > pa || an.bi > pb) walk(pa, an.ai, pb, an.bi, level + 1);
              out.push({ type: 'equal', a0: an.ai, a1: an.ai + 1, b0: an.bi, b1: an.bi + 1 });
              pa = an.ai + 1; pb = an.bi + 1;
            });
            if (pa < aEnd || pb < bEnd) walk(pa, aEnd, pb, bEnd, level + 1);
          }
        }
      }
      if (suf) out.push({ type: 'equal', a0: aEnd, a1: a1, b0: bEnd, b1: b1 });
    }

    walk(0, a.length, 0, b.length, 0);
    return mergeOps(out);
  }

  function mergeOps(ops) {
    var out = [];
    ops.forEach(function (op) {
      var last = out[out.length - 1];
      if (last && last.type === op.type && last.a1 === op.a0 && last.b1 === op.b0) {
        last.a1 = op.a1; last.b1 = op.b1;
      } else out.push({ type: op.type, a0: op.a0, a1: op.a1, b0: op.b0, b1: op.b1 });
    });
    return out;
  }

  function lcsDiff(a, b, a0, a1, b0, b1, out) {
    var n = a1 - a0, m = b1 - b0;
    if (!n) { if (m) out.push({ type: 'insert', a0: a0, a1: a0, b0: b0, b1: b1 }); return; }
    if (!m) { out.push({ type: 'delete', a0: a0, a1: a1, b0: b0, b1: b0 }); return; }
    var dp = new Int32Array((n + 1) * (m + 1));
    var i, j;
    for (i = n - 1; i >= 0; i--) {
      for (j = m - 1; j >= 0; j--) {
        dp[i * (m + 1) + j] = a[a0 + i] === b[b0 + j]
          ? dp[(i + 1) * (m + 1) + (j + 1)] + 1
          : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + (j + 1)]);
      }
    }
    i = 0; j = 0;
    var eqI = -1, eqJ = -1;
    while (i < n && j < m) {
      if (a[a0 + i] === b[b0 + j]) {
        if (eqI < 0) { eqI = i; eqJ = j; }
        i++; j++;
      } else {
        if (eqI >= 0) {
          out.push({ type: 'equal', a0: a0 + eqI, a1: a0 + i, b0: b0 + eqJ, b1: b0 + j });
          eqI = -1;
        }
        if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + (j + 1)]) {
          out.push({ type: 'delete', a0: a0 + i, a1: a0 + i + 1, b0: b0 + j, b1: b0 + j });
          i++;
        } else {
          out.push({ type: 'insert', a0: a0 + i, a1: a0 + i, b0: b0 + j, b1: b0 + j + 1 });
          j++;
        }
      }
    }
    if (eqI >= 0) out.push({ type: 'equal', a0: a0 + eqI, a1: a0 + i, b0: b0 + eqJ, b1: b0 + j });
    if (i < n) out.push({ type: 'delete', a0: a0 + i, a1: a1, b0: b0 + j, b1: b0 + j });
    if (j < m) out.push({ type: 'insert', a0: a0 + i, a1: a0 + i, b0: b0 + j, b1: b1 });
  }

  function uniqueAnchors(a, b, a0, a1, b0, b1) {
    var ca = new Map(), pa = new Map(), cb = new Map(), pb = new Map();
    var i, t;
    for (i = a0; i < a1; i++) {
      t = a[i];
      if (!t || !String(t).trim()) continue;
      ca.set(t, (ca.get(t) || 0) + 1);
      if (!pa.has(t)) pa.set(t, i);
    }
    for (i = b0; i < b1; i++) {
      t = b[i];
      if (!t || !String(t).trim()) continue;
      cb.set(t, (cb.get(t) || 0) + 1);
      if (!pb.has(t)) pb.set(t, i);
    }
    var cand = [];
    for (i = a0; i < a1; i++) {
      t = a[i];
      if (!t || !String(t).trim()) continue;
      if (ca.get(t) === 1 && cb.get(t) === 1) cand.push({ ai: i, bi: pb.get(t) });
    }
    if (cand.length < 2) return cand;
    return lisByB(cand);
  }

  function lisByB(items) {
    var tails = [], prev = new Array(items.length).fill(-1);
    for (var i = 0; i < items.length; i++) {
      var lo = 0, hi = tails.length - 1, pos = -1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (items[tails[mid]].bi < items[i].bi) { pos = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      if (pos >= 0) prev[i] = tails[pos];
      if (pos + 1 === tails.length) tails.push(i);
      else tails[pos + 1] = i;
    }
    var out = [], k = tails.length ? tails[tails.length - 1] : -1;
    while (k >= 0) { out.push(items[k]); k = prev[k]; }
    return out.reverse();
  }

  function buildChanges(tokens, ops, side) {
    var out = [];
    ops.forEach(function (op) {
      var changed = side === 'a' ? op.type === 'delete' : op.type === 'insert';
      if (!changed) return;
      var text = tokens.slice(side === 'a' ? op.a0 : op.b0, side === 'a' ? op.a1 : op.b1).join('').replace(/\s+/g, ' ').trim();
      if (!text || PUNCT_ONLY.test(text)) return;
      out.push(text.length > 90 ? text.slice(0, 88) + '…' : text);
    });
    var seen = Object.create(null), res = [];
    out.forEach(function (t) { var k = normKey(t); if (k && !seen[k]) { seen[k] = 1; res.push(t); } });
    return res.slice(0, 24);
  }

  function diff(aText, bText, options) {
    var opts = options || {};
    var langA = opts.langA || detectLanguage(aText);
    var langB = opts.langB || detectLanguage(bText);
    var ta = segmentWords(aText, langA);
    var tb = segmentWords(bText, langB);
    var ops = diffTokens(ta, tb);
    var equal = 0, addedTokens = 0, removedTokens = 0, addedChars = 0, removedChars = 0;
    ops.forEach(function (op) {
      if (op.type === 'equal') {
        equal += op.a1 - op.a0;
      } else if (op.type === 'insert') {
        addedTokens += op.b1 - op.b0;
        addedChars += charLen(tb.slice(op.b0, op.b1).join('').replace(/\s+/g, ''));
      } else if (op.type === 'delete') {
        removedTokens += op.a1 - op.a0;
        removedChars += charLen(ta.slice(op.a0, op.a1).join('').replace(/\s+/g, ''));
      }
    });
    var denom = ta.length + tb.length;
    return {
      ops: ops,
      tokensA: ta,
      tokensB: tb,
      stats: {
        addedTokens: addedTokens,
        removedTokens: removedTokens,
        addedChars: addedChars,
        removedChars: removedChars,
        equalTokens: equal,
        similarity: denom ? Math.round(equal * 2 / denom * 100) : 100
      },
      changes: {
        removed: buildChanges(ta, ops, 'a'),
        added: buildChanges(tb, ops, 'b')
      }
    };
  }

  function coverage(original, optimized) {
    var lang = detectLanguage(original);
    var toks = uniq(segmentWords(original, lang).map(function (t) { return String(t).trim(); }).filter(function (t) {
      if (!t || PUNCT_ONLY.test(t)) return false;
      var key = t.toLowerCase();
      if ((lang === 'zh' ? ZH_STOP : EN_STOP)[key]) return false;
      return charLen(t) >= (lang === 'zh' ? 2 : 3);
    }));
    if (!toks.length) return 100;
    var opt = String(optimized || '');
    var hit = toks.filter(function (t) { return opt.indexOf(t) !== -1; }).length;
    return Math.round(hit / toks.length * 100);
  }

  function sections(text) {
    return parseSections(text).map(function (s) {
      return { title: s.title, key: classifyHeading(s.title) };
    }).filter(function (s) { return !!s.key; });
  }

  /* ------------------------------------------------------------------ *
   * Optimization
   * ------------------------------------------------------------------ */

  function resolveDepth(options) {
    var o = options || {};
    var depth = Number(o.depth || 0);
    if (o.strength === 'deep') depth = Math.max(depth, 2);
    if (o.strength === 'conservative') depth = Math.min(depth, 0);
    return clamp(depth, 0, 2);
  }

  function pickTone(a, o) {
    if (o.tone === 'formal' || o.tone === 'casual' || o.tone === 'neutral') return o.tone;
    return a.tone || 'neutral';
  }

  function pickLang(a, o) {
    if (o.language === 'zh' || o.language === 'en') return o.language;
    return a.language || 'zh';
  }

  function extractMaterial(text) {
    var src = String(text || '');
    var blocks = [];
    var fence = /```[^\n]*\n[\s\S]*?```/g;
    var m;
    while ((m = fence.exec(src))) blocks.push(m[0].trim());

    var lines = src.split(/\r?\n/);
    var run = [];
    function flushRun() {
      if (run.length >= 2) blocks.push(run.join('\n').trim());
      run = [];
    }
    lines.forEach(function (line) {
      if ((line.match(/,/g) || []).length >= 2) run.push(line);
      else flushRun();
    });
    flushRun();
    return blocks.join('\n\n');
  }

  function fidelityLevel(c, zh) {
    if (!c) return zh ? '必须' : 'must';
    if (c.kind === 'avoid') return zh ? '不要' : 'avoid';
    if (c.kind === 'prefer') return zh ? '建议' : 'prefer';
    return zh ? '必须' : 'must';
  }

  function buildFidelityPlan(a, o, lang) {
    var zh = lang === 'zh';
    var goal = (a.goal && a.goal.value) || (zh ? '按原始要求执行任务' : 'Follow the original request');
    function usable(v, max) {
      var s = String(v == null ? '' : v).trim();
      if (!s || s.length > max) return '';
      if (/[：:]/.test(s) || /^(的|信息|供的信息)/.test(s)) return '';
      return s;
    }
    var scope = a.scope && a.scope.explicit ? usable(a.scope.value, 40) : '';
    var aud = a.audience && a.audience.explicit ? usable(a.audience.value, 30) : '';
    var out = a.output || {};
    var seenCons = {};
    var negRe = /^(不要|禁止|避免|不得|do not|don't|avoid|never|without)/i;
    var cons = (a.constraints || []).filter(function (c) { return c && c.text; }).map(function (c) {
      var t = String(c.text).trim();
      if (negRe.test(t) && /[：:]/.test(t) && t.length > 24) t = t.split(/[：:]/)[0].trim();
      return { text: t, kind: c.kind };
    }).filter(function (c) {
      if (!c.text || seenCons[c.text]) return false;
      seenCons[c.text] = true;
      return true;
    });
    var mustKeep = [];
    var ledger = [];
    var gaps = [];
    var acceptance = [];
    var form = o.outputForm || (out.explicit ? out.form : '') || (zh ? '与任务匹配的简洁文本' : 'Concise text that fits the task');
    var length = o.outputLength || out.length || (zh ? '不限；原文未规定，不新增长度约束' : 'Not specified; do not add a length constraint');

    mustKeep.push((zh ? '任务：' : 'Task: ') + goal);
    if (aud) mustKeep.push((zh ? '受众：' : 'Audience: ') + aud);
    if (scope && scope !== goal) mustKeep.push((zh ? '范围：' : 'Scope: ') + scope);
    cons.forEach(function (c) {
      if (c.kind === 'length') return;
      if (c.kind === 'avoid' && negRe.test(c.text)) {
        mustKeep.push(c.text);
        return;
      }
      mustKeep.push((zh ? (c.kind === 'avoid' ? '不要：' : c.kind === 'prefer' ? '偏好：' : '必须：') : (c.kind === 'avoid' ? 'Avoid: ' : c.kind === 'prefer' ? 'Prefer: ' : 'Must: ')) + c.text.replace(/^(最好|建议|希望)\s*/, ''));
    });
    mustKeep.push((zh ? '输出：' : 'Output: ') + form + (length ? (zh ? '；' : '; ') + length : ''));
    if (mustKeep.length > 9) {
      var outputLine = mustKeep.pop();
      mustKeep = mustKeep.slice(0, 8).concat(outputLine);
    }

    ledger.push({ requirement: goal, level: zh ? '必须' : 'must', target: (zh ? '交付：' : 'Deliver: ') + form });
    if (aud) ledger.push({ requirement: aud, level: zh ? '必须' : 'must', target: zh ? '称谓与语气' : 'Address and tone' });
    if (scope && scope !== goal) ledger.push({ requirement: scope, level: zh ? '必须' : 'must', target: zh ? '内容边界' : 'Scope boundary' });
    cons.slice(0, 6).forEach(function (c) {
      ledger.push({ requirement: c.text, level: fidelityLevel(c, zh), target: zh ? '约束条件' : 'Constraints' });
    });
    if (out.length && !cons.some(function (c) { return c.kind === 'length'; })) {
      ledger.push({ requirement: (zh ? '长度：' : 'Length: ') + out.length, level: zh ? '必须' : 'must', target: zh ? '输出' : 'Output' });
    }

    if (!scope) gaps.push({ gap: zh ? '任务范围未指定' : 'Scope is not specified', action: zh ? '按目标执行，不扩范围' : 'Follow the goal; do not expand scope' });
    if (!aud) gaps.push({ gap: zh ? '目标受众未指定' : 'Audience is not specified', action: zh ? '沿用原文称谓，不推断读者' : 'Keep the original address; do not invent an audience' });
    if (!out.explicit) gaps.push({ gap: zh ? '输出形式为推断' : 'Output form is inferred', action: zh ? '按“' + form + '”执行，不新增格式要求' : 'Use "' + form + '"; add no format requirements' });
    if (!out.length) gaps.push({ gap: zh ? '原文未规定字数' : 'No length was specified', action: zh ? '不新增长度约束，按事实需要写' : 'Do not add a length constraint; write what the facts require' });
    if (!cons.length) gaps.push({ gap: zh ? '原文未给出明确约束' : 'No explicit constraints', action: zh ? '不补偏好，只保留原意' : 'Do not add preferences; keep the original intent' });
    gaps = gaps.slice(0, 5);

    acceptance.push(zh ? '原文事实、数字、时间、限定词、专有名词全部保留' : 'All source facts, numbers, dates, qualifiers, and proper nouns are preserved');
    acceptance.push(zh ? '不出现原文没有的事实、原因、目的、范围、部门、联系方式、日期' : 'No facts, causes, purposes, scope, departments, contacts, or dates absent from the source');
    acceptance.push(zh ? '不使用任何占位符或未完成标记' : 'No placeholders or unfinished markers');
    if (out.length) acceptance.push((zh ? '长度符合：' : 'Length: ') + out.length);
    if (out.structure) acceptance.push((zh ? '结构符合：' : 'Structure: ') + out.structure);
    if (cons.length) acceptance.push((zh ? '原文 ' + cons.length + ' 条约束全部保留，强度不升不降' : 'All ' + cons.length + ' constraints preserved without changing strength'));
    acceptance.push(zh ? '只改写表达，不扩写、不补造' : 'Rewrite expression only; do not expand or invent');

    return {
      understanding: (zh ? '我理解你要的是：' : 'I understand you want: ') + goal +
        (aud ? (zh ? '，面向' : ', for ') + aud : '') +
        (scope && scope !== goal ? (zh ? '，范围是' : ', scope: ') + scope : '') +
        (zh ? '；保留原文全部事实与限定词，不补原文没有的信息。' : '; preserve all source facts and qualifiers; add nothing absent from the source.'),
      intentLedger: ledger,
      gaps: gaps,
      acceptance: acceptance,
      mustKeep: mustKeep
    };
  }

  function buildFidelity(a, o, lang) {
    var zh = lang === 'zh';
    var plan = buildFidelityPlan(a, o, lang);
    var goal = (a.goal && a.goal.value) || (zh ? '按原始要求执行任务' : 'Follow the original request');
    var out = a.output || {};
    var source = o.sourceText || a.original || '';
    var form = o.outputForm || (out.explicit ? out.form : '') || (zh ? '与任务匹配的简洁文本' : 'Concise text that fits the task');
    var length = o.outputLength || out.length || (zh ? '不限；原文未规定，不新增长度约束' : 'Not specified; do not add a length constraint');
    var structure = o.outputStructure || null;
    var mustKeep = o.mustKeep && o.mustKeep.length ? o.mustKeep : plan.mustKeep;
    var forbidden = o.forbidden && o.forbidden.length ? o.forbidden : [
      zh ? '新增原文没有的事实、原因、目的、范围、部门、联系方式或日期' : 'Add facts, causes, purposes, scope, departments, contacts, or dates not in the source',
      zh ? '编造数据、引文、检测结论或承诺' : 'Invent data, quotations, test results, or commitments',
      zh ? '原文没有的信息直接不写，不要用占位符' : 'Omit information the source does not contain; do not use placeholders',
      zh ? '把“建议/最好”写成“必须”，或把“必须”弱化为“建议”' : 'Upgrade a preference to a requirement, or weaken a requirement to a preference'
    ];
    var ledger = o.intentLedger && o.intentLedger.length ? o.intentLedger : plan.intentLedger;
    var gaps = o.gaps && o.gaps.length ? o.gaps : plan.gaps;
    var acceptance = o.acceptance && o.acceptance.length ? o.acceptance : plan.acceptance;
    var understanding = o.understanding || plan.understanding;
    var lines = [];
    lines.push(zh ? '# 任务' : '# Task');
    lines.push(goal);
    lines.push('');
    if (understanding) {
      lines.push(zh ? '# 我理解的目标' : '# My understanding');
      lines.push(understanding);
      lines.push('');
    }
    lines.push(zh ? '# 原始内容（逐字保留）' : '# Source (verbatim)');
    lines.push(source);
    lines.push('');
    if (ledger) {
      lines.push(zh ? '# 意图账本' : '# Intent ledger');
      lines.push(zh ? '| 原要求 | 强度 | 在新版中的落点 |' : '| Original requirement | Strength | Where it lands |');
      lines.push('|---|---|---|');
      ledger.forEach(function (x) {
        var lv = x.level || (zh ? '必须' : 'must');
        lines.push('| ' + (x.requirement || '') + ' | ' + lv + ' | ' + (x.target || (zh ? '保留原意' : 'preserve intent')) + ' |');
      });
      lines.push('');
    }
    if (gaps && gaps.length) {
      lines.push(zh ? '# 信息缺口与处理' : '# Gaps and handling');
      gaps.forEach(function (x) {
        var gap = typeof x === 'string' ? x : (x.gap || '');
        var action = typeof x === 'string' ? (zh ? '不补，保持原文' : 'Do not fill; keep the source') : (x.action || (zh ? '不补，保持原文' : 'Do not fill; keep the source'));
        lines.push('- ' + (zh ? '缺口：' : 'Gap: ') + gap + ' → ' + (zh ? '处理：' : 'Action: ') + action);
      });
      lines.push('');
    }
    lines.push(zh ? '# 必须保留' : '# Must keep');
    mustKeep.forEach(function (x) { lines.push('- ' + x); });
    lines.push('');
    lines.push(zh ? '# 硬性边界' : '# Hard boundaries');
    forbidden.forEach(function (x) { lines.push('- ' + (zh ? '禁止：' : 'Do not: ') + x); });
    lines.push('');
    if (acceptance) {
      lines.push(zh ? '# 验收' : '# Acceptance');
      acceptance.forEach(function (x) { lines.push('- [ ] ' + x); });
      lines.push('');
    }
    lines.push(zh ? '# 输出' : '# Output');
    lines.push('- ' + (zh ? '形式：' : 'Form: ') + form);
    lines.push('- ' + (zh ? '长度：' : 'Length: ') + length);
    if (structure) lines.push('- ' + (zh ? '结构：' : 'Structure: ') + structure);
    lines.push('- ' + (zh ? '直接给出最终结果，不解释规则，不重复题目。' : 'Return the final result directly; do not explain rules or restate the task.'));
    lines.push('');
    lines.push('---');
    lines.push(zh ? '严格按原文事实与边界执行：只改写表达，不扩写、不补造。' : 'Follow the source facts and boundaries: rewrite expression only; do not expand or invent.');
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function optimize(a, options) {
    var o = options || {};
    var lang = pickLang(a, o);
    var L = LABELS[lang];
    if (o.fidelity) return buildFidelity(a, o, lang);
    var tone = pickTone(a, o);
    var depth = resolveDepth(o);
    var addRole = o.addRole !== false;
    var addChecklist = o.addChecklist !== false;
    var addPlaceholders = false;
    var goal = (a.goal && a.goal.value) || (addPlaceholders ? L.placeholderGoal : L.goalFallback);
    var scope = a.scope || { value: null, includes: [], excludes: [], explicit: false };
    var aud = (a.audience && a.audience.value) || (addPlaceholders ? L.placeholderAudience : L.audienceFallback);
    var role = (a.role && a.role.value) || inferDomain(goal + ' ' + (a.keywords || []).join(' '), lang);
    var out = a.output || {};
    var form = out.form || defaultFormat(a);
    var structure = out.structure || defaultStructure(a);
    var length = out.length || defaultLength(a);
    var lines = [];
    var sep = lang === 'zh' ? '：' : ': ';
    var listSep = lang === 'zh' ? '、' : ', ';

    if (addRole) {
      lines.push('# ' + L.role);
      lines.push(L.roleLine.replace('{role}', role));
      if (tone !== 'neutral') lines.push(L.toneLead[tone]);
      lines.push('');
    }

    lines.push('# ' + L.objective);
    lines.push(goal);
    lines.push('');

    lines.push('# ' + L.context);
    var ctx = [];
    if (scope.value) ctx.push('- ' + L.scopeTopic + sep + scope.value);
    if (scope.includes && scope.includes.length) ctx.push('- ' + L.scopeCovers + sep + scope.includes.join(listSep));
    if (scope.excludes && scope.excludes.length) ctx.push('- ' + L.scopeExcludes + sep + scope.excludes.join(listSep));
    if (a.context) ctx.push('- ' + L.scopeBackground + sep + a.context);
    if (!scope.value && !(scope.includes && scope.includes.length)) {
      ctx.push('- ' + (addPlaceholders ? L.placeholderScope : (lang === 'zh' ? '主题：按原始需求执行。' : 'Topic: follow the original request.')));
    } else if (!scope.explicit && addPlaceholders) {
      ctx.push('- ' + (lang === 'zh' ? '[待补充：明确不需要覆盖的内容]' : '[TBD: clarify what is out of scope]'));
    }
    if (addPlaceholders && depth >= 1) ctx.push('- ' + (lang === 'zh' ? '可用资料' : 'Source material') + sep + L.placeholderInputs);
    lines = lines.concat(ctx);
    lines.push('');

    lines.push('# ' + L.audience);
    lines.push(aud);
    lines.push('');

    lines.push('# ' + L.constraints);
    var cons = (a.constraints || []).filter(function (c) { return c.kind !== 'length' && c.kind !== 'format'; });
    if (cons.length) {
      cons.forEach(function (c, idx) {
        var prefix = c.kind === 'prefer' ? (lang === 'zh' ? '偏好：' : 'Preference: ') : '';        lines.push((idx + 1) + '. ' + prefix + c.text);
      });
    } else {
      lines.push('- ' + (addPlaceholders ? L.placeholderConstraint : L.noConstraint));
    }
    lines.push('');

    var material = extractMaterial(a.original);
    if (material) {
      lines.push('# ' + L.material);
      lines.push(material);
      lines.push('');
    }

    lines.push('# ' + L.output);
    lines.push('- ' + L.outputForm + sep + form);
    lines.push('- ' + L.outputStructure + sep + structure);
    lines.push('- ' + L.outputLength + sep + length);
    lines.push('');

    lines.push('# ' + L.quality);
    var toneName = L.toneName[tone] || tone;
    L.qualityLines.forEach(function (q) {
      var line = q;
      if (!addPlaceholders) {
        line = line
          .replace('；不确定处标注 [待确认]', '；信息不足时按已有信息处理，不使用占位符')
          .replace('; mark unknowns as [TBD]', '; use available information when details are missing, without placeholders');
      }
      lines.push('- ' + line.replace('{tone}', toneName));
    });
    if (addChecklist && depth === 0) lines.push('- ' + L.qualityCheck);
    lines.push('');

    if (addChecklist && depth >= 1) {
      lines.push('# ' + L.steps);
      L.stepLines.forEach(function (s, i) { lines.push((i + 1) + '. ' + s); });
      lines.push('');
    }

    if (addChecklist && depth >= 2) {
      lines.push('# ' + L.selfcheck);
      L.checks.forEach(function (c) { lines.push('- [ ] ' + c); });
      lines.push('');
    }

    if (depth >= 2 && addPlaceholders) {
      lines.push('# ' + L.examples);
      lines.push(L.placeholderExample);
      lines.push('');
    }

    lines.push('---');
    lines.push(addPlaceholders ? L.instruction : L.instructionNoPlaceholder);

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function optimizeText(text, options) {
    var a = analyze(text);
    return optimize(a, options || {});
  }

  /* ------------------------------------------------------------------ *
   * Public API
   * ------------------------------------------------------------------ */

  return {
    version: VERSION,
    analyze: analyze,
    optimize: optimize,
    optimizeText: optimizeText,
    refresh: refresh,
    diff: diff,
    coverage: coverage,
    sections: sections,
    cleanText: cleanText,
    detectLanguage: detectLanguage,
    detectTone: detectTone,
    segmentWords: segmentWords,
    defaultFormat: defaultFormat,
    resolveDepth: resolveDepth,
    labels: LABELS
  };
}));
