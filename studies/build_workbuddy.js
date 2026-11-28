'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../assets/engine.js');

const root = path.join(__dirname, '..');
const all = JSON.parse(fs.readFileSync(path.join(root, 'studies', 'prompts.json'), 'utf8'));
const byId = Object.fromEntries(all.map(x => [x.id, x]));

// WorkBuddy 对齐版：只补“可判定契约”，不新增原文没有的意图、强度、范围与长度。
const configs = {
  P05: {
    understanding: '把“项目延期一周、原因是第三方联调延迟”写成一封可直接发给客户的邮件；保留项目经理身份、延期事实、诚恳语气和补救安排，不补客户名、日期、电话或额外承诺。',
    sourceText: '以项目经理的身份，写一封邮件给客户，说明项目要延期一周，原因是第三方接口联调延迟，语气诚恳，给出补救安排，控制在 200 字以内。',
    outputForm: '商务邮件（主题 + 称呼 + 正文 + 结尾）',
    outputLength: '不超过 200 字（原文要求）',
    intentLedger: [
      { requirement: '身份：项目经理', level: '必须', target: '发件人身份/署名' },
      { requirement: '事项：项目延期一周', level: '必须', target: '正文第一段' },
      { requirement: '原因：第三方接口联调延迟', level: '必须', target: '原因说明' },
      { requirement: '语气：诚恳', level: '必须', target: '致歉与措辞' },
      { requirement: '给出补救安排', level: '必须', target: '正文行动段' },
      { requirement: '控制在 200 字以内', level: '必须', target: '全文长度' }
    ],
    gaps: [
      { gap: '客户称呼、项目名称、原上线日期、新上线日期', action: '原文没有，不补；用“尊敬的客户”“本项目”等通称，不写具体日期' },
      { gap: '补救安排的具体内容', action: '原文要求“给出补救安排”，可写通用可执行动作；不承诺原文没有的补偿、折扣或日期' }
    ],
    mustKeep: [
      '项目经理身份与署名',
      '项目延期一周',
      '第三方接口联调延迟',
      '诚恳致歉',
      '通用、可执行的补救安排'
    ],
    forbidden: [
      '编造客户姓名、项目名、具体日期、电话、邮箱或补偿金额',
      '把“补救安排”写成已经完成的既成事实；未确定的动作使用“将/计划”表述',
      '添加原文没有的责任归属、额外承诺或因果解释',
      '使用占位符；日期不确定就不写日期'
    ],
    acceptance: [
      '六项意图账本要求全部有落点',
      '全文不超过 200 字',
      '无虚构姓名、日期、电话、金额',
      '无占位符，无“已安排/已完成”等未授权完成态'
    ]
  },
  P09: {
    understanding: '把已给出的升级事实改写成一份可直接发布的内部通知；只保留时间、事件、影响、行动四类事实，语气正式但不生硬，不解释升级原因，不扩影响范围。',
    sourceText: '本周五下午三点到五点服务器升级，期间内部系统可能中断，请大家提前保存工作。',
    outputForm: '全员通知（标题 + 正文）',
    outputLength: '不限；按事实需要写，不扩写、不注水',
    intentLedger: [
      { requirement: '受众：全公司员工', level: '必须', target: '通知对象/称谓' },
      { requirement: '改写为全员通知', level: '必须', target: '通知体裁' },
      { requirement: '保留事实', level: '必须', target: '时间、事件、影响、行动' },
      { requirement: '语气正式但不生硬', level: '必须', target: '通知体、无口语感叹、无网络用语' },
      { requirement: '不添加未提供的信息', level: '必须', target: '全文边界' }
    ],
    gaps: [
      { gap: '升级目的、受影响系统清单、责任部门、报障渠道、联系方式、发布日期', action: '原文没有，不补，不写占位符，不扩范围' },
      { gap: '原文没有规定字数', action: '不新增长度约束；写清四项事实即可' }
    ],
    mustKeep: [
      '时间：本周五 15:00–17:00',
      '事件：服务器升级',
      '影响：内部系统可能中断',
      '行动：提前保存工作'
    ],
    forbidden: [
      '添加升级目的、影响范围、责任部门、报障渠道、联系方式或日期',
      '写“为提升系统稳定性/服务能力”等未提供的动机',
      '补写原文没有的后果（如数据丢失、业务损失）',
      '使用占位符，或为了凑字数重复事实'
    ],
    acceptance: [
      '四项事实齐全且无新增事实',
      '正式通知体，无口语感叹与网络用语',
      '无占位符、无动机、无范围扩展',
      '长度由事实决定，不因字数注水'
    ]
  },
  P10: {
    understanding: '以门店名义写一份公开回应：承认顾客反映的问题，向受影响顾客道歉，说明将采取的整改，安抚公众；语气真诚、不推责，约 300 字。原文没有的检测结论、日期、电话、赔偿金额一律不补。',
    sourceText: '受众是受影响顾客和公众；写一份关于门店食品安全投诉的公开回应，承认问题、说明整改、安抚顾客，语气真诚，不要推卸责任，300 字左右。',
    outputForm: '公开发布的声明（标题 + 正文）',
    outputLength: '约 300 字（原文要求）',
    intentLedger: [
      { requirement: '受众：受影响顾客与公众', level: '必须', target: '称谓与公开语气' },
      { requirement: '承认问题', level: '必须', target: '开头明确承认' },
      { requirement: '说明整改', level: '必须', target: '整改段' },
      { requirement: '安抚顾客', level: '必须', target: '结尾安抚' },
      { requirement: '语气真诚、不推卸责任', level: '必须', target: '不找借口、不指责他方' },
      { requirement: '300 字左右', level: '必须', target: '全文长度' }
    ],
    gaps: [
      { gap: '门店名、涉事批次、检测结论、监管处理结果、具体日期、客服电话、赔偿金额', action: '原文没有，全部不补；需要指代时用“本门店”“该批次”等通称' },
      { gap: '整改措施的具体项目与完成状态', action: '可写“将采取”的通用整改方向；不得声称已经完成或已经得出检测结论' }
    ],
    mustKeep: [
      '承认门店存在顾客反映的食品安全问题',
      '向受影响顾客道歉',
      '不推卸责任，不指责顾客/供应商/员工',
      '说明将采取的整改方向',
      '对公众的安抚与后续监督承诺（不编造渠道与时限）'
    ],
    forbidden: [
      '编造检测结论、监管处理结果、具体日期、电话、赔偿金额或门店名',
      '把“将采取”的整改写成“已完成/已查清”',
      '添加原文没有的因果判断（如“管理不到位”“供应商问题”）',
      '把责任推给顾客、供应商或员工',
      '使用占位符替代联系方式或日期'
    ],
    acceptance: [
      '承认、道歉、整改、安抚四项齐全',
      '全文约 300 字（270–330 字）',
      '无虚构检测结论、日期、电话、金额、门店名',
      '整改使用“将/立即”等未完成表述，不冒称已完成',
      '无占位符，无责任转嫁'
    ]
  }
};

const out = [];
for (const id of ['P05', 'P09', 'P10']) {
  const item = byId[id];
  const a = E.analyze(item.original);
  const v3 = E.optimize(a, Object.assign({ fidelity: true, language: 'zh' }, configs[id]));
  out.push({
    id,
    title: item.title,
    original: item.original,
    optimized_v1: item.optimized,
    optimized_v2: JSON.parse(fs.readFileSync(path.join(root, 'studies', 'prompts_v2.json'), 'utf8')).find(x => x.id === id).optimized_v2,
    optimized_v3: v3,
    workbuddy: {
      understanding: configs[id].understanding,
      intentLedger: configs[id].intentLedger,
      gaps: configs[id].gaps,
      acceptance: configs[id].acceptance
    }
  });
  console.log('===== ' + id + ' V3 =====\n' + v3);
}
fs.writeFileSync(path.join(root, 'studies', 'prompts_v3.json'), JSON.stringify(out, null, 2), 'utf8');
console.log('WROTE studies/prompts_v3.json');
