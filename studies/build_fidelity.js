'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../assets/engine.js');

const root = path.join(__dirname, '..');
const all = JSON.parse(fs.readFileSync(path.join(root, 'studies', 'prompts.json'), 'utf8'));
const byId = Object.fromEntries(all.map(x => [x.id, x]));

const configs = {
  P05: {
    sourceText: '以项目经理的身份，写一封邮件给客户，说明项目要延期一周，原因是第三方接口联调延迟，语气诚恳，给出补救安排，控制在 200 字以内。',
    outputForm: '商务邮件',
    outputLength: '不超过 200 字',
    mustKeep: [
      '身份：项目经理',
      '事项：项目延期一周',
      '原因：第三方接口联调延迟',
      '语气：诚恳',
      '必须给出补救安排'
    ],
    forbidden: [
      '编造客户姓名、具体日期、电话或邮箱',
      '添加原文没有的责任归属或额外承诺',
      '用占位符代替原文没有的信息；日期不确定时写“新的上线时间”，不要写 [待确认]'
    ]
  },
  P09: {
    sourceText: '本周五下午三点到五点服务器升级，期间内部系统可能中断，请大家提前保存工作。',
    outputForm: '全员通知（标题 + 正文）',
    outputLength: '100–200 字',
    mustKeep: [
      '时间：本周五 15:00–17:00',
      '事件：服务器升级',
      '影响：内部系统可能中断',
      '行动：提前保存工作'
    ],
    forbidden: [
      '添加原文没有的升级目的、影响范围、责任部门、报障渠道或联系方式',
      '写“为提升系统稳定性/服务能力”等未提供的动机',
      '使用占位符或补造日期、部门、联系人'
    ]
  },
  P10: {
    sourceText: '受众是受影响顾客和公众；写一份关于门店食品安全投诉的公开回应，承认问题、说明整改、安抚顾客，语气真诚，不要推卸责任，300 字左右。',
    outputForm: '公开发布的声明（承认问题 → 整改 → 安抚）',
    outputLength: '约 300 字',
    mustKeep: [
      '承认门店存在食品安全问题',
      '向顾客道歉，不推卸责任',
      '说明整改措施',
      '安抚受影响顾客'
    ],
    forbidden: [
      '编造检测结论、监管处理结果、具体日期、电话或赔偿金额',
      '用占位符替代联系方式；需要联系渠道时用“门店客服/到店反馈”这类不含虚构号码的表达',
      '把责任推给顾客、供应商或员工'
    ]
  }
};

const out = [];
for (const id of ['P05', 'P09', 'P10']) {
  const item = byId[id];
  const a = E.analyze(item.original);
  const v2 = E.optimize(a, Object.assign({ fidelity: true, language: 'zh' }, configs[id]));
  out.push({
    id,
    title: item.title,
    original: item.original,
    optimized_v1: item.optimized,
    optimized_v2: v2,
    correction: item.correction || null
  });
  console.log('===== ' + id + ' V2 =====\n' + v2);
}
fs.writeFileSync(path.join(root, 'studies', 'prompts_v2.json'), JSON.stringify(out, null, 2), 'utf8');
console.log('WROTE studies/prompts_v2.json');
