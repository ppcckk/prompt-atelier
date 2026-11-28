# -*- coding: utf-8 -*-
"""Build the fidelity V2 recheck report from saved prompts and outputs."""
import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\22714\Desktop\SSS\prompt-optimizer")
STUDIES = ROOT / "studies"

prompts = {x["id"]: x for x in json.loads((STUDIES / "prompts_v2.json").read_text(encoding="utf-8"))}
old_scores = json.loads((STUDIES / "scores.json").read_text(encoding="utf-8"))["cases"]
old_results = {x["id"]: x["output"] for x in json.loads((STUDIES / "results.json").read_text(encoding="utf-8"))}

outputs = {
    "P05": """**主题：关于项目进度调整的说明**

尊敬的客户：

您好！因第三方接口联调延迟，项目整体进度受到影响，需要延期一周。新的上线时间将另行与您同步。由此给您带来的不便，我们深表歉意。

补救安排：我方将调整联调和测试排期，先行推进不受影响模块的验收，并每日同步进展，尽量压缩后续环节的耗时，确保交付质量。

项目经理""",
    "P09": """# 全员通知

各位同事：

本周五 15:00–17:00 将进行服务器升级。升级期间，内部系统可能中断，请大家提前保存好手头的工作，以免造成损失。

感谢大家的配合。""",
    "P10": """**关于本店食品安全问题的公开回应**

近日有顾客反映，在我店用餐时遇到了食品安全问题。经核实，门店确实存在食品安全管理不到位的情况，给顾客带来了困扰和担忧。对此，我们向受影响的顾客以及所有关心我们的朋友诚恳道歉。问题出在门店自身的管理，责任在我们，不推给任何人。

事发后，门店已立即停止相关菜品的制作与售卖，对相关区域和器具全面清洁消毒，并对在售食材逐一排查。同时，我们重新梳理了从进货查验、储存、加工到出餐的每一个环节，加强食品安全培训与日常自查，明确岗位责任，把检查落到实处。

我们深知，一句道歉抹不去顾客的不安。凡在本店用餐后感到不适、或对菜品有疑虑的顾客，都可以通过门店客服或直接到店反馈；我们会第一时间受理、跟进到底，承担应尽的责任。

食品安全没有侥幸。我们会记住这次教训，用更严格的标准守住每一道关口，也欢迎公众和顾客继续监督。""",
}

scores = {
    "P05": {
        "original": {"accuracy": 88, "completeness": 92, "clarity": 94, "executability": 90},
        "v1": {"accuracy": 94, "completeness": 92, "clarity": 96, "executability": 92},
        "v2": {"accuracy": 94, "completeness": 92, "clarity": 95, "executability": 93},
        "note": "V2 去掉了虚构人名、电话和 X 月 X 日，改用“新的上线时间另行同步”；语气和补救安排保留，发送前不再需要替换占位。",
    },
    "P09": {
        "original": {"accuracy": 96, "completeness": 90, "clarity": 96, "executability": 96},
        "v1": {"accuracy": 78, "completeness": 92, "clarity": 94, "executability": 82},
        "v2": {"accuracy": 95, "completeness": 93, "clarity": 96, "executability": 96},
        "note": "V2 取消了“为提升系统稳定性与服务能力”的动机和四处占位，只保留时间、影响、保存动作；篇幅 76 字，偏短，但可直接发送。",
    },
    "P10": {
        "original": {"accuracy": 94, "completeness": 94, "clarity": 92, "executability": 94},
        "v1": {"accuracy": 92, "completeness": 90, "clarity": 96, "executability": 90},
        "v2": {"accuracy": 93, "completeness": 95, "clarity": 95, "executability": 93},
        "note": "V2 给出了可执行的整改方向，未编造检测结论、电话、日期；仍保留“管理不到位/全面清洁消毒”等概括性表述，严格保真下仍属轻度推断。",
    },
}

def avg4(d):
    return round(sum(d.values()) / 4, 1)

def clean_len(text):
    return len(re.sub(r"\s+", "", text))

for pid, data in scores.items():
    data["v2_avg"] = avg4(data["v2"])
    data["v1_avg"] = avg4(data["v1"])
    data["original_avg"] = avg4(data["original"])
    data["v2_delta_v1"] = round(data["v2_avg"] - data["v1_avg"], 1)
    data["v2_delta_original"] = round(data["v2_avg"] - data["original_avg"], 1)

def mean(key, which):
    return round(sum(scores[p][which][key] for p in scores) / len(scores), 2)

dims = [
    ("准确性", "accuracy"),
    ("完整性", "completeness"),
    ("清晰度", "clarity"),
    ("可执行性", "executability"),
]

# Persist machine-readable V2 results.
result_rows = []
for pid in ["P05", "P09", "P10"]:
    result_rows.append({
        "id": pid + "-v2",
        "label": pid + " V2 保真版",
        "attempts": 1,
        "output": outputs[pid],
        "chars": clean_len(outputs[pid]),
    })
(STUDIES / "results_v2.json").write_text(
    json.dumps(result_rows, ensure_ascii=False, indent=2), encoding="utf-8"
)
(STUDIES / "scores_v2.json").write_text(
    json.dumps({"cases": scores}, ensure_ascii=False, indent=2), encoding="utf-8"
)

lines = []
lines.append("# 提示词保真优化复测报告（V2）")
lines.append("")
lines.append("> **信息缺口（先说明）**：用户指定的 `C:\\Users\\22714\\Desktop\\新建 文本文档.txt` 实测为 **0 字节**，无法读取 WorkBuddy 的提示词优化原则与过程。因此本报告不能声称按 WorkBuddy 原始流程复现，只能基于首轮 10 组对照中可验证的失败模式，做一版“保真优先”的临时优化与复测。补齐文件后，应再按 WorkBuddy 的正式步骤重跑。")
lines.append("")
lines.append("## 一、主要优化点")
lines.append("")
lines.append("### 1.1 从首轮结果定位的关键问题")
lines.append("")
lines.append("| 问题 | 证据 | 对输出的影响 |")
lines.append("|---|---|---|")
lines.append("| 模板强制补角色、质量要求、执行步骤 | P09 优化版新增“为提升系统运行稳定性与服务能力” | 引入原文没有的动机，准确性从 96 降到 78 |")
lines.append("| 缺失信息统一用 `[待确认]` | P09 有 4 处占位；P10 有客服电话、日期、回复时限 3 处占位 | 文本看起来完整，实际不能直接发送 |")
lines.append("| 短文本任务被过度结构化 | P05/P09/P10 都是邮件、通知、声明 | 字数膨胀、语气变硬，收益低于清晰度提升 |")
lines.append("| 代码/CSV 被当作背景丢掉 | P03/P04 首轮 | P03 空结果，P04 输出泛化；后续用 `extractMaterial()` 修复 |")
lines.append("| 评分口径对“虚构事实”不一致 | P10 原版写“餐食中发现异物”“向监管报备”，旧评分仍给准确性 94 | 旧报告的准确性分数对 P10 偏宽，需要单独说明 |")
lines.append("")
lines.append("### 1.2 V2 的四处调整")
lines.append("")
lines.append("1. **把保真边界写成硬约束**：明确禁止新增事实、原因、目的、范围、部门、联系方式、日期；禁止编造数据、引文、检测结论；原文没有的信息直接不写，不用占位符。")
lines.append("2. **原文逐字保留 + 必保留清单**：把待改写原文放进 `# 原始内容（逐字保留）`，再列时间、事件、影响、行动等 must-keep 项，防止模型概括时丢事实。")
lines.append("3. **短文本走轻量结构**：取消角色、质量要求、执行步骤、自检清单，只保留任务、原文、边界、输出形式与长度。")
lines.append("4. **输出可发送性优先**：对未知日期用“另行同步”这类自然表述，不用 `[待确认]`；对联系方式只写“门店客服/到店反馈”，不编造号码。")
lines.append("")
lines.append("### 1.3 引擎实现")
lines.append("")
lines.append("在 `assets/engine.js` 新增 `fidelity` 分支：`optimize(analysis, { fidelity: true, sourceText, outputForm, outputLength, mustKeep, forbidden })`。该分支不生成角色、质量清单和步骤，只生成任务、原文、必保留项、硬性边界、输出五段。新增回归测试后，`node tests/engine.test.js` 为 **13 passed, 0 failed**。README 已补充该模式的 API 示例。")
lines.append("")
lines.append("## 二、复测结果")
lines.append("")
lines.append("### 2.1 设置")
lines.append("")
lines.append("- 模型与参数沿用首轮：`deepseek-flash`（`deepseek-account`），`reasoningEffort=off`，温度与最大输出使用运行时默认值。")
lines.append("- 3 个条件、3 次独立 agent 调用，全部一次成功（attempts=1），统一 wrapper、无工具。")
lines.append("- 复测对象：P09（明确回退）、P10（小回退但存在虚构事实）、P05（短邮件，检验保真模式是否误伤）。")
lines.append("- 评分沿用首轮四维 0–100 口径，便于与 V1 对照；P10 的旧口径偏宽问题在 2.5 节单独说明。")
lines.append("")
lines.append("### 2.2 总览")
lines.append("")
lines.append("| 编号 | 场景 | 原版 | V1 | V2 | V2−V1 | V2−原版 |")
lines.append("|---|---|---:|---:|---:|---:|---:|")
titles = {"P05": "项目延期客户邮件", "P09": "服务器升级全员通知", "P10": "食品安全公开回应"}
for pid in ["P05", "P09", "P10"]:
    d = scores[pid]
    lines.append(f"| {pid} | {titles[pid]} | {d['original_avg']:.1f} | {d['v1_avg']:.1f} | {d['v2_avg']:.1f} | {d['v2_delta_v1']:+.1f} | {d['v2_delta_original']:+.1f} |")
avg_orig = round(sum(scores[p]["original_avg"] for p in scores) / 3, 2)
avg_v1 = round(sum(scores[p]["v1_avg"] for p in scores) / 3, 2)
avg_v2 = round(sum(scores[p]["v2_avg"] for p in scores) / 3, 2)
lines.append(f"| **均值** | 3 组 | **{avg_orig:.2f}** | **{avg_v1:.2f}** | **{avg_v2:.2f}** | **{avg_v2-avg_v1:+.2f}** | **{avg_v2-avg_orig:+.2f}** |")
lines.append("")
lines.append("### 2.3 四维变化")
lines.append("")
lines.append("| 维度 | 原版均分 | V1 均分 | V2 均分 | V2−V1 |")
lines.append("|---|---:|---:|---:|---:|")
for label, key in dims:
    o = mean(key, "original")
    v1 = mean(key, "v1")
    v2 = mean(key, "v2")
    lines.append(f"| {label} | {o:.2f} | {v1:.2f} | {v2:.2f} | {v2-v1:+.2f} |")
o_all = round(sum(avg4(scores[p]["original"]) for p in scores) / 3, 2)
v1_all = round(sum(avg4(scores[p]["v1"]) for p in scores) / 3, 2)
v2_all = round(sum(avg4(scores[p]["v2"]) for p in scores) / 3, 2)
lines.append(f"| **综合** | **{o_all:.2f}** | **{v1_all:.2f}** | **{v2_all:.2f}** | **{v2_all-v1_all:+.2f}** |")
lines.append("")
lines.append("**观察**：V2 的收益主要在准确性与可执行性，清晰度基本不变。P09 从 86.5 回到 95.0，说明“删掉动机与占位”比“补结构”更有效；P05 总分不变，但去掉了虚构人名、电话和 X 月 X 日，发送风险更低；P10 提升 2.0，但仍不是完全保真。")
lines.append("")
lines.append("### 2.4 逐组对照")
lines.append("")
for pid in ["P09", "P10", "P05"]:
    d = scores[pid]
    p = prompts[pid]
    lines.append(f"#### {pid} · {titles[pid]}")
    lines.append("")
    lines.append("| 版本 | 准确性 | 完整性 | 清晰度 | 可执行性 | 均分 | 字数 |")
    lines.append("|---|---:|---:|---:|---:|---:|---:|")
    for which, label in [("original", "原版"), ("v1", "V1"), ("v2", "V2")]:
        sc = d[which]
        text = old_results[pid + "-original"] if which == "original" else (old_results[pid + "-optimized"] if which == "v1" else outputs[pid])
        lines.append(f"| {label} | {sc['accuracy']} | {sc['completeness']} | {sc['clarity']} | {sc['executability']} | {avg4(sc):.1f} | {clean_len(text)} |")
    lines.append("")
    lines.append("<details><summary>V2 提示词（保真模式）</summary>")
    lines.append("")
    lines.append("````text")
    lines.append(p["optimized_v2"])
    lines.append("````")
    lines.append("")
    lines.append("</details>")
    lines.append("")
    lines.append("**V2 输出**")
    lines.append("")
    lines.append("````text")
    lines.append(outputs[pid])
    lines.append("````")
    lines.append("")
    lines.append(f"**结论**：{d['note']}")
    lines.append("")
lines.append("### 2.5 评分口径的一个异常")
lines.append("")
lines.append("P10 原版写了“餐食中发现异物”“向市场监管部门报备”“关键工位监控向顾客开放”等原文没有的细节，旧评分却给出准确性 94；P09 优化版只补了一个动机就被扣到 78。两者都违反保真原则，扣分力度却不一致。这说明首轮 rubric 对“具体、好看”的内容有偏好，不能把旧准确性分数当成严格的保真度。V2 报告保留旧分数只为可比性；若按保真加权，P10 原版和 V1 都应更低。")
lines.append("")
lines.append("## 三、仍存异常或后续处理建议")
lines.append("")
lines.append("### 3.1 缺失信息（需要补充）")
lines.append("")
lines.append("1. **WorkBuddy 原则全文**：附件是 0 字节空文件；请重新上传，或直接粘贴原则条目。")
lines.append("2. **WorkBuddy 的过程步骤/检查表**：例如目标拆解、约束优先级、输出格式检查、事实核对、迭代轮次。")
lines.append("3. **评分标准与权重**：尤其“准确性”是否把“未提供的具体细节”计为错误，权重多少。")
lines.append("4. **期望输出样例或验收标准**：用于判断“可发送”“可直接执行”的具体门槛。")
lines.append("5. **模型与参数要求**：是否必须指定模型、温度、最大输出；本轮沿用 DSH 默认值。")
lines.append("")
lines.append("### 3.2 仍存异常")
lines.append("")
lines.append("- **P09 偏短**：V2 只有 76 字，低于设定的 100–200 字；事实完整，但正式通知的礼节性收束较弱。")
lines.append("- **P10 偏长且仍有轻度推断**：367 字，超过“约 300 字”；“管理不到位”“全面清洁消毒”不是原文事实，严格保真下应改成“经初步核查”或只写“正在核查/已启动整改”。")
lines.append("- **P05 补救安排偏虚**：没有编造日期是对的，但“新的上线时间另行同步”降低了可执行性；若已知新日期，应作为变量传入。")
lines.append("- **fidelity 模式尚未进入 UI**：目前只能通过 `engine.js` 选项或 `studies/build_fidelity.js` 使用，普通用户无法在界面切换。")
lines.append("- **样本量小、单评审**：3 组、每条件 1 次生成，没有多 seed、没有人类双盲；结论是方向性的，不是统计显著。")
lines.append("")
lines.append("### 3.3 建议")
lines.append("")
lines.append("1. 拿到 WorkBuddy 原文后，把它的原则映射成可执行检查表，再重跑 10 组；不要用本轮临时方案冒充 WorkBuddy 结果。")
lines.append("2. 在 UI 增加“保真改写”开关，默认对通知、邮件、声明类任务开启；对分析、方案类任务仍用标准模式。")
lines.append("3. 把“禁止新增事实/禁止占位”做成可配置项，并给 P10 这类公关文本加“事实待核”提示，而不是让模型自行补细节。")
lines.append("4. 评分改为双轨：`通用质量分` + `保真分`；保真分单独统计“新增事实数、占位数、可发送性”。")
lines.append("5. 用 3–5 个 seed 重跑 P09/P10/P05，检查结论是否稳定；再把 10 组全量回归纳入 CI。")
lines.append("")
lines.append("---")
lines.append("")
lines.append("**复测文件**：`studies/prompts_v2.json`（3 组 V2 提示词）、`studies/results_v2.json`（3 条输出）、`studies/scores_v2.json`（评分）、`assets/engine.js`（fidelity 分支）、`tests/engine.test.js`（13 项测试）。")
lines.append("")

(STUDIES / "REPORT_V2.md").write_text("\n".join(lines), encoding="utf-8")
print("WROTE", STUDIES / "REPORT_V2.md")
print("AVG", o_all, v1_all, v2_all)
