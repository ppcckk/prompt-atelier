'use strict';
/**
 * Prompt Atelier engine tests — dependency-free.
 * Run: node tests/engine.test.js
 */
const assert = require('assert');
const E = require('../assets/engine.js');

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('  ok  ' + name);
  } catch (err) {
    failures.push({ name, err });
    console.log('FAIL  ' + name);
    console.log('      ' + err.message);
  }
}

const marketing = '帮我写一个关于智能手表的推广文案，300字左右。目标受众是25-35岁的年轻上班族，语气轻松一点，不要太夸张，最好能突出续航和健康监测功能。输出要适合小红书风格。';
const english = 'Write landing page copy for our new AI note-taking app. Audience: busy founders. Keep it under 150 words, friendly but professional, no hype. Output as three short sections with a headline.';
const code = '你是一个资深的后端工程师，帮我审查这段用户登录接口的代码。重点看安全问题和异常处理，不要改业务逻辑，输出问题清单和修复建议。';

console.log('\nPrompt Atelier · engine tests\n');

test('中文营销样例：五要素完整', () => {
  const a = E.analyze(marketing);
  assert.equal(a.language, 'zh');
  assert.ok(/推广文案/.test(a.goal.value), 'goal: ' + a.goal.value);
  assert.equal(a.scope.value, '智能手表');
  assert.ok(/25-35/.test(a.audience.value), 'audience: ' + a.audience.value);
  assert.ok(a.constraints.length >= 3, 'constraints: ' + JSON.stringify(a.constraints));
  assert.ok(/小红书/.test(a.output.form), 'output: ' + a.output.form);
  assert.ok(a.quality.score >= 85, 'score: ' + a.quality.score);
  assert.equal(a.quality.dims.length, 6);
  assert.ok(a.issues.length >= 1);
});

test('中文营销样例：优化结果结构正确', () => {
  const a = E.analyze(marketing);
  const p = E.optimize(a, { strength: 'standard', depth: 1 });
  assert.ok(p.includes('# 质量要求'), 'missing quality section');
  assert.ok(!p.split('\n').some(line => /^#\s*忠于/.test(line)), 'labels array leaked into heading');
  assert.ok(p.includes('# 任务目标'));
  assert.ok(p.includes('# 背景与范围'));
  assert.ok(p.includes('# 目标受众'));
  assert.ok(p.includes('# 约束条件'));
  assert.ok(p.includes('# 输出格式'));
  assert.ok(p.includes('300'), 'length missing');
  assert.ok(p.includes('小红书'), 'channel missing');
  assert.ok(E.coverage(marketing, p) >= 85, 'coverage: ' + E.coverage(marketing, p));
});

test('英文样例：句子切分与本地化输出', () => {
  const a = E.analyze(english);
  assert.equal(a.language, 'en');
  assert.ok(/^Write landing page copy/.test(a.goal.value), 'goal: ' + a.goal.value);
  assert.ok(!/Keep it under/.test(a.goal.value), 'goal swallowed constraints');
  assert.ok(a.constraints.some(c => /150|friendly|hype/i.test(c.text)), 'constraints: ' + JSON.stringify(a.constraints));
  assert.ok(/busy founders/i.test(a.audience.value), 'audience: ' + a.audience.value);
  const p = E.optimize(a, { strength: 'standard', depth: 1 });
  assert.ok(p.includes('under 150 words') || p.includes('150 words'), 'english length missing');
  assert.ok(!p.includes('：'), 'full-width colon in English output');
  assert.ok(p.includes(': '), 'english separator missing');
});

test('角色与受众不串位', () => {
  const a = E.analyze(code);
  assert.equal(a.role.value, '资深的后端工程师');
  assert.equal(a.audience.value, '开发团队');
  const p = E.optimize(a, {});
  assert.ok(!p.includes('一位一个'), 'duplicated role article');
  assert.ok(p.includes('资深的后端工程师'));
  assert.ok(/问题清单/.test(a.output.form), 'output: ' + a.output.form);
  assert.ok(a.quality.score >= 75, 'score: ' + a.quality.score);
});

test('约束分类：偏好不被当成硬性要求', () => {
  const a = E.analyze(marketing);
  const pref = a.constraints.find(c => /续航/.test(c.text));
  assert.ok(pref, 'missing battery constraint');
  assert.equal(pref.kind, 'prefer');
  const avoid = a.constraints.find(c => /夸张/.test(c.text));
  assert.equal(avoid.kind, 'avoid');
  const len = a.constraints.find(c => /300/.test(c.text));
  assert.equal(len.kind, 'length');
});

test('口语清理：问候、致谢与重复句', () => {
  const raw = '你好，帮我写个周报。\n\n帮我写个周报。\n\n谢谢！';
  const a = E.analyze(raw);
  assert.ok(!a.cleaned.includes('你好'), 'greeting left: ' + a.cleaned);
  assert.ok(!a.cleaned.includes('谢谢'), 'thanks left: ' + a.cleaned);
  assert.ok(a.redundancy.items.length >= 1, 'no redundancy found');
  assert.ok(/周报/.test(a.goal.value), 'goal: ' + a.goal.value);
});

test('结构化提示词可再次解析并优化', () => {
  const a = E.analyze(marketing);
  const p1 = E.optimize(a, { strength: 'deep', depth: 2 });
  const a2 = E.analyze(p1);
  assert.equal(a2.fromStructure, true, 'not recognized as structured');
  assert.ok(/推广文案/.test(a2.goal.value), 'goal: ' + a2.goal.value);
  assert.ok(/25-35/.test((a2.audience && a2.audience.value) || ''), 'audience lost: ' + JSON.stringify(a2.audience));
  assert.equal(a2.scope.value, '智能手表', 'scope lost: ' + JSON.stringify(a2.scope));
  assert.equal(a2.role.value, '资深品牌文案策划', 'role duplicated prefix: ' + a2.role.value);
  assert.ok(E.sections(p1).length >= 5);
  const p2 = E.optimize(a2, { strength: 'standard', depth: 1 });
  assert.ok(!p2.includes('一位一位'), 'duplicated role prefix in prompt');
  assert.ok(p2.includes('# 质量要求'));
  assert.ok(E.coverage(p1, p2) >= 70, 'coverage: ' + E.coverage(p1, p2));
});

test('周报样例：领导受众优先，内容清单进入范围', () => {
  const w = E.analyze('帮我写个周报，就是这周做了用户增长活动、修了几个bug，还有下周计划。给领导看，简洁一点。');
  assert.equal(w.audience.value, '领导');
  assert.equal(w.audience.explicit, true);
  assert.ok(w.scope.includes.includes('用户增长活动'));
  assert.ok(w.scope.includes.includes('下周计划'));
  assert.ok(/摘要|要点/.test(w.output.form), '周报不应被当成代码审查');
  const p = E.optimize(w, {});
  assert.ok(p.includes('高效沟通顾问'));
  assert.ok(p.includes('覆盖：用户增长活动、修了几个bug、下周计划'));
});

test('diff：相同文本与改动文本', () => {
  const same = E.diff('abc 中文', 'abc 中文');
  assert.equal(same.stats.similarity, 100);
  assert.equal(same.changes.added.length, 0);
  assert.equal(same.changes.removed.length, 0);

  const d = E.diff('帮我写周报，简洁一点', '帮我写一份周报，控制在 300 字内，语气正式');
  assert.ok(d.stats.addedChars > 0);
  assert.ok(d.stats.removedChars >= 0);
  assert.ok(d.ops.some(op => op.type === 'insert'));

  // Regression: delete ops must not own B tokens, and ops must reconstruct both sides.
  const prompt = E.optimize(E.analyze(marketing), { depth: 1 });
  const dd = E.diff(marketing, prompt);
  dd.ops.forEach(op => {
    if (op.type === 'delete') assert.equal(op.b0, op.b1, 'delete op owns B tokens');
    if (op.type === 'insert') assert.equal(op.a0, op.a1, 'insert op owns A tokens');
  });
  assert.equal(dd.ops.map(op => dd.tokensA.slice(op.a0, op.a1).join('')).join(''), marketing);
  assert.equal(dd.ops.map(op => dd.tokensB.slice(op.b0, op.b1).join('')).join(''), prompt);
  assert.ok(dd.changes.added.some(t => /背景与范围/.test(t)), 'diff lost inserted section');
});

test('空输入不崩溃，返回可执行结构', () => {
  const a = E.analyze('');
  assert.equal(a.goal.value, null);
  assert.ok(a.quality.score < 50);
  const p = E.optimize(a, { addPlaceholders: true });
  assert.ok(p.length > 80);
  assert.ok(!/\[(?:待补充|待确认|TBD)/.test(p), 'empty input should not emit pending markers');
});

test('选项开关生效', () => {
  const a = E.analyze(marketing);
  const p = E.optimize(a, { addRole: false, addChecklist: false, addPlaceholders: false, strength: 'conservative' });
  assert.ok(!p.includes('# 角色设定'), 'role section should be off');
  assert.ok(!p.includes('# 执行步骤'), 'steps should be off');
  assert.ok(!p.includes('待补充'), 'placeholders should be off');
});

test('默认不写占位符或待确认标记', () => {
  const p = E.optimize(E.analyze('写个周报'), {});
  assert.ok(!/\[(?:待补充|待确认|TBD)/.test(p), 'default output should be placeholder-free');
  assert.ok(p.includes('写个周报'), 'goal should be preserved');
  assert.ok(!p.includes('信息不足时先标注'), 'instruction should not ask for pending markers');
});

test('fidelity 模式：保留原文、禁止新增与占位', () => {
  const src = '本周五下午三点到五点服务器升级，系统可能会中断，请大家提前保存工作。';
  const a = E.analyze('把下面这段话改写成全员通知，只保留事实，不要添加未提供的信息：' + src);
  const p = E.optimize(a, {
    fidelity: true,
    sourceText: src,
    outputForm: '全员通知（标题 + 正文）',
    outputLength: '100–200 字',
    understanding: '把升级事实改写成可发送的全员通知，不补充动机与范围。',
    intentLedger: [
      { requirement: '周五 15:00–17:00 升级', level: '必须', target: '正文时间' },
      { requirement: '系统可能中断', level: '必须', target: '影响说明' },
      { requirement: '提前保存工作', level: '必须', target: '行动要求' }
    ],
    gaps: [{ gap: '升级目的、责任部门', action: '原文没有，不补' }],
    acceptance: ['不出现原文没有的时间、部门、联系方式', '不出现占位符'],
    mustKeep: ['时间：周五 15:00–17:00', '影响：系统可能中断', '行动：提前保存工作']
  });
  assert.ok(p.includes(src), 'source missing');
  assert.ok(p.includes('禁止：新增原文没有的事实'), 'boundary missing');
  assert.ok(p.includes('时间：周五 15:00–17:00'), 'must-keep missing');
  assert.ok(p.includes('# 意图账本'), 'intent ledger missing');
  assert.ok(p.includes('# 信息缺口与处理'), 'gaps missing');
  assert.ok(p.includes('# 验收'), 'acceptance missing');
  assert.ok(!p.includes('# 角色'), 'fidelity should not add a role');
  assert.ok(!p.includes('# 质量要求'), 'fidelity should not add quality boilerplate');
  assert.ok(!p.includes('[待确认]'), 'fidelity should not suggest placeholders');
});

test('fidelity 自动计划：无手写账本也能生成缺口与验收', () => {
  const src = '本周五下午三点到五点服务器升级，系统可能会中断，请大家提前保存工作。';
  const a = E.analyze('把下面这段话改写成全员通知，只保留事实，不要添加未提供的信息：' + src);
  const p = E.optimize(a, { fidelity: true, sourceText: src });
  assert.ok(p.includes(src), 'source missing');
  assert.ok(p.includes('# 我理解的目标'), 'auto understanding missing');
  assert.ok(p.includes('# 意图账本'), 'auto ledger missing');
  assert.ok(p.includes('# 信息缺口与处理'), 'auto gaps missing');
  assert.ok(p.includes('# 验收'), 'auto acceptance missing');
  assert.ok(p.includes('不限；原文未规定，不新增长度约束'), 'must not invent a length');
  assert.ok(p.includes('任务范围未指定') || p.includes('目标受众未指定'), 'expected an inferred gap');
  assert.ok(!p.includes('[待确认]'), 'auto plan should not suggest placeholders');
  assert.ok(!p.includes('不要添加未提供的信息：'), 'constraint should not swallow the source after a colon');
  assert.ok(!p.includes('不要：不要'), 'avoid constraint should not double the negative prefix');
});

test('语言覆盖：英文长度与中文长度各自成句', () => {
  const zh = E.analyze(marketing);
  assert.ok(/300\s*字/.test(JSON.stringify(zh.output)), 'zh length: ' + JSON.stringify(zh.output));
  const en = E.analyze(english);
  assert.ok(/150\s*words?/.test(JSON.stringify(en.output)), 'en length: ' + JSON.stringify(en.output));
});

console.log('\n' + passed + ' passed, ' + failures.length + ' failed\n');
if (failures.length) {
  failures.forEach(f => {
    console.error('--- ' + f.name + ' ---');
    console.error(f.err.stack);
  });
  process.exit(1);
}
