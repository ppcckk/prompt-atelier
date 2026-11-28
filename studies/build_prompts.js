const fs = require('fs');
const path = require('path');
const Engine = require('../assets/engine.js');

const prompts = [
  {
    id: 'P01',
    scene: '品牌文案',
    title: '智能手表朋友圈文案',
    original: '帮我想 3 条智能手表的朋友圈文案，目标受众是 25-35 岁的上班族，突出续航和健康监测，语气轻松，不要夸张。'
  },
  {
    id: 'P02',
    scene: '技术科普',
    title: '向新人解释 CAP 定理',
    original: '用通俗的话解释 CAP 定理，写给刚入行的后端新人，300 字以内，最后给一个选型建议。'
  },
  {
    id: 'P03',
    scene: '代码审查',
    title: '审查 Python 登录接口',
    original: `帮我审查这段 Python 登录接口代码，重点看安全和异常处理，不要改业务逻辑，输出问题清单和修复建议：\n\n\`\`\`python\ndef login(request):\n    username = request.GET['username']\n    password = request.GET['password']\n    user = User.objects.get(username=username)\n    if user.password == password:\n        token = md5(user.id)\n        return {'token': token}\n    return {'error': 'bad password'}\n\`\`\``
  },
  {
    id: 'P04',
    scene: '数据分析',
    title: '定位月度销售下滑',
    original: `受众是运营团队；根据下面这份月度销售数据，找出销售额下降的主要原因，给出最多 5 条行动建议，用表格呈现：\n\n月份,销售额,订单数,客单价,退款率\n7月,120000,800,150,3%\n8月,126000,820,154,3.1%\n9月,98000,700,140,6.8%`
  },
  {
    id: 'P05',
    scene: '商务邮件',
    title: '项目延期通知客户',
    original: '以项目经理的身份，写一封邮件给客户，说明项目要延期一周，原因是第三方接口联调延迟，语气诚恳，给出补救安排，控制在 200 字以内。'
  },
  {
    id: 'P06',
    scene: '学习计划',
    title: '30 天 SQL 入门计划',
    original: '受众是零基础职场人；帮我制定一个 30 天 SQL 入门学习计划，限制是每天 1 小时，目标是能独立写查询和做简单优化，输出按周安排的表格。'
  },
  {
    id: 'P07',
    scene: '技术选型',
    title: 'PostgreSQL 与 MySQL 选型',
    original: '以架构师身份，给一个小团队选 SaaS 后台数据库，在 PostgreSQL 和 MySQL 之间二选一，受众是技术负责人，主要考虑运维成本和对半结构化字段的支持，输出结论和 3 条理由。'
  },
  {
    id: 'P08',
    scene: '运营策划',
    title: '社区咖啡店开业活动',
    original: '给一家社区咖啡店做开业活动方案，受众是社区居民和周边上班族，限制是预算 5000 元，目标是一个月内积累 300 个会员，输出可执行的活动清单和预算表。'
  },
  {
    id: 'P09',
    scene: '公文改写',
    title: '服务器升级全员通知',
    original: '受众是全公司员工；把下面这段话改写成全员通知，保留事实，语气正式但不生硬，不要添加未提供的信息：本周五下午三点到五点服务器升级，期间内部系统可能中断，请大家提前保存工作。'
  },
  {
    id: 'P10',
    scene: '危机公关',
    title: '门店食品安全投诉回应',
    original: '受众是受影响顾客和公众；写一份关于门店食品安全投诉的公开回应，承认问题、说明整改、安抚顾客，语气真诚，不要推卸责任，300 字左右。'
  }
];

// The analyzer is rule-based. For this benchmark we use the product's
// "校正解析" workflow where a field is misread; the correction is recorded
// explicitly so the report never pretends the raw parse was perfect.
const corrections = {
  P01: {
    goal: '写 3 条智能手表的朋友圈文案',
    scope: '智能手表',
    output: { form: '朋友圈文案（3 条）', length: '每条 80–120 字', structure: '钩子开头 → 卖点场景 → 互动结尾', channel: '朋友圈' },
    role: '资深品牌文案策划'
  },
  P02: {
    goal: '用通俗的话解释 CAP 定理',
    scope: 'CAP 定理',
    output: { form: '科普说明（Markdown）', length: '不超过 300 字', structure: '定义 → 三者取舍 → 选型建议', channel: null },
    role: '资深后端架构师',
    constraints: [
      { kind: 'length', text: '全文不超过 300 字' },
      { kind: 'must', text: '最后给出一个可执行的选型建议' }
    ]
  },
  P03: {
    goal: '审查 Python 登录接口代码',
    scope: 'Python 登录接口',
    audience: '开发团队',
    output: { form: '问题清单 + 修复建议', length: '按需展开，不省略关键代码', structure: '按严重级别排序，修复建议含代码块', channel: null },
    role: '资深后端工程师'
  },
  P04: {
    goal: '找出销售额下降的主要原因',
    scope: '月度销售数据',
    output: { form: '分析结论 + 行动建议表', length: '行动建议不超过 5 条', structure: '原因分析 → 数据证据 → 行动建议（表格）', channel: null },
    role: '资深数据分析师',
    constraints: [
      { kind: 'must', text: '用表格呈现结论与行动建议' },
      { kind: 'prefer', text: '行动建议不超过 5 条' }
    ]
  },
  P05: {
    goal: '写一封项目延期通知邮件',
    scope: '项目延期一周（第三方接口联调延迟）',
    output: { form: '商务邮件', length: '不超过 200 字', structure: '致歉 → 原因 → 新时间 → 补救安排', channel: '邮件' },
    role: '项目经理',
    constraints: [
      { kind: 'style', text: '语气诚恳' },
      { kind: 'must', text: '给出明确的补救安排' },
      { kind: 'length', text: '全文不超过 200 字' }
    ]
  },
  P06: {
    goal: '制定一个 30 天 SQL 入门学习计划',
    scope: '零基础职场人 30 天 SQL 入门',
    output: { form: '按周学习计划表', length: '30 天', structure: '周次 / 主题 / 练习 / 验收标准', channel: null },
    role: 'SQL 培训讲师',
    constraints: [
      { kind: 'must', text: '每天学习 1 小时' },
      { kind: 'must', text: '能独立写查询并做简单优化' },
      { kind: 'must', text: '按周安排，用表格呈现' }
    ]
  },
  P07: {
    goal: '为小团队选择 SaaS 后台数据库（PostgreSQL 与 MySQL 二选一）',
    scope: 'SaaS 后台数据库选型',
    output: { form: '选型结论 + 3 条理由', length: '结论 1 段 + 理由 3 条', structure: '结论先行 → 对比维度 → 理由 → 风险提示', channel: null },
    role: '资深架构师',
    constraints: [
      { kind: 'must', text: '在 PostgreSQL 与 MySQL 之间二选一' },
      { kind: 'must', text: '重点考虑运维成本' },
      { kind: 'must', text: '重点考虑半结构化字段支持' }
    ]
  },
  P08: {
    goal: '策划社区咖啡店开业活动',
    scope: '社区咖啡店开业（预算 5000 元，目标 300 名会员）',
    output: { form: '活动清单 + 预算表', length: '一个月执行周期', structure: '活动排期 → 物料与预算 → 拉新路径', channel: null },
    role: '活动运营策划',
    constraints: [
      { kind: 'must', text: '总预算不超过 5000 元' },
      { kind: 'must', text: '一个月内积累 300 名会员' },
      { kind: 'must', text: '活动可落地执行' }
    ]
  },
  P09: {
    goal: '把下面这段话改写成全员通知',
    scope: '服务器升级通知',
    output: { form: '全员通知', length: '不限（信息完整即可）', structure: '标题 → 影响范围 → 时间 → 注意事项', channel: null },
    role: 'IT 沟通负责人',
    constraints: [
      { kind: 'style', text: '语气正式但不生硬' },
      { kind: 'must', text: '保留事实，不添加未提供的信息' },
      { kind: 'must', text: '说明周五 15:00–17:00 系统可能中断' },
      { kind: 'must', text: '提醒员工提前保存工作' }
    ]
  },
  P10: {
    goal: '写一份门店食品安全投诉的公开回应',
    scope: '门店食品安全投诉',
    output: { form: '公开回应（声明）', length: '约 300 字', structure: '承认问题 → 整改措施 → 安抚与联系方式', channel: null },
    role: '品牌公关负责人'
  }
};

function applyCorrection(analysis, fix) {
  if (fix.goal) analysis.goal = { ...analysis.goal, value: fix.goal, confidence: 0.98, explicit: true, inferred: false, evidence: '工具校正' };
  if (fix.scope) analysis.scope = { ...analysis.scope, value: fix.scope, confidence: 0.98, explicit: true, inferred: false, evidence: '工具校正', includes: analysis.scope.includes || [], excludes: analysis.scope.excludes || [] };
  if (fix.audience) analysis.audience = { ...analysis.audience, value: fix.audience, confidence: 0.95, explicit: true, inferred: false, evidence: '工具校正' };
  if (fix.output) analysis.output = { ...analysis.output, ...fix.output, explicit: true };
  if (fix.role) analysis.role = { ...analysis.role, value: fix.role, confidence: 0.95, explicit: true, inferred: false, evidence: '工具校正' };
  if (fix.constraints) analysis.constraints = fix.constraints.map((c) => ({ ...c, explicit: true }));
  return Engine.refresh(analysis);
}

const results = prompts.map((item) => {
  let analysis = Engine.analyze(item.original);
  const auto = {
    goal: analysis.goal.value,
    scope: analysis.scope.value,
    audience: analysis.audience.value,
    output: { ...analysis.output },
    score: analysis.quality.score
  };
  const fix = corrections[item.id];
  if (fix) analysis = applyCorrection(analysis, fix);
  const prompt = Engine.optimize(analysis, { strength: 'standard', tone: 'keep', language: 'zh' });
  return {
    ...item,
    auto,
    corrected: fix ? Object.keys(fix) : [],
    analysis: {
      score: analysis.quality.score,
      language: analysis.language,
      role: analysis.role.value,
      goal: analysis.goal.value,
      scope: analysis.scope.value,
      audience: analysis.audience.value,
      constraints: analysis.constraints.map((c) => `${c.kind}:${c.text}`),
      output: {
        form: analysis.output.form,
        length: analysis.output.length,
        structure: analysis.output.structure,
        channel: analysis.output.channel
      },
      issues: analysis.issues.map((i) => i.title)
    },
    optimized: prompt.trim()
  };
});

const outDir = __dirname;
fs.writeFileSync(path.join(outDir, 'prompts.json'), JSON.stringify(results, null, 2), 'utf8');
for (const r of results) {
  console.log(`\n===== ${r.id} ${r.scene} / ${r.title} =====`);
  console.log(`score=${r.analysis.score} goal=${r.analysis.goal}`);
  console.log(`audience=${r.analysis.audience || '(空)'} | scope=${r.analysis.scope || '(空)'}`);
  console.log(`constraints=${r.analysis.constraints.join(' / ') || '(空)'}`);
  console.log(`output=${JSON.stringify(r.analysis.output)}`);
}
