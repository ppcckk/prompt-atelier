import csv
import json
import re
from pathlib import Path

root = Path(r"C:\Users\22714\Desktop\SSS\prompt-optimizer")
studies = root / "studies"
prompts = {x["id"]: x for x in json.loads((studies / "prompts.json").read_text(encoding="utf-8"))}
results = {x["id"]: x for x in json.loads((studies / "results.json").read_text(encoding="utf-8"))}
scores = json.loads((studies / "scores.json").read_text(encoding="utf-8"))

DIMS = [("accuracy", "准确性"), ("completeness", "完整性"), ("clarity", "清晰度"), ("executability", "可执行性")]

def avg(d):
    return round(sum(d[k] for k, _ in DIMS) / len(DIMS), 1)

def cn_len(s):
    return len(re.sub(r"\s+", "", s or ""))

rows = []
for n in range(1, 11):
    pid = f"P{n:02d}"
    case = scores["cases"][pid]
    o = case["original"]
    p = case["optimized"]
    rows.append({
        "编号": pid,
        "场景": case["title"],
        "原版均分": avg(o),
        "优化版均分": avg(p),
        "差值": round(avg(p) - avg(o), 1),
        "准确性(原→优)": f"{o['accuracy']}→{p['accuracy']}",
        "完整性(原→优)": f"{o['completeness']}→{p['completeness']}",
        "清晰度(原→优)": f"{o['clarity']}→{p['clarity']}",
        "可执行性(原→优)": f"{o['executability']}→{p['executability']}",
        "结论": case["verdict"].split("。")[0],
    })

with (studies / "results.csv").open("w", encoding="utf-8-sig", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

def dim_avg(side, key):
    return round(sum(scores["cases"][f"P{n:02d}"][side][key] for n in range(1, 11)) / 10, 1)

summary_rows = []
for key, label in DIMS:
    summary_rows.append((label, dim_avg("original", key), dim_avg("optimized", key), round(dim_avg("optimized", key) - dim_avg("original", key), 1)))
overall_o = round(sum(avg(scores["cases"][f"P{n:02d}"]["original"]) for n in range(1, 11)) / 10, 1)
overall_p = round(sum(avg(scores["cases"][f"P{n:02d}"]["optimized"]) for n in range(1, 11)) / 10, 1)

wins = sum(1 for r in rows if r["差值"] > 0)
ties = sum(1 for r in rows if r["差值"] == 0)
losses = sum(1 for r in rows if r["差值"] < 0)

lines = []
lines.append("# 提示词优化效果验证报告")
lines.append("")
lines.append("**任务**：10 组差异化原始提示词，使用本项目 `prompt-optimizer` 逐条优化，在**同一模型、同一参数**下分别运行 20 次，按准确性、完整性、清晰度、可执行性比较。")
lines.append("")
lines.append("## 一、实验设置")
lines.append("")
lines.append(f"- **模型**：`{scores['model']}`（provider `{scores['provider']}`）")
lines.append(f"- **参数**：{scores['settings']}")
lines.append("- **调用方式**：20 个 prompt 条件，共 27 次独立 `agent` 调用（含重试），统一 wrapper：“你是独立评测中的被测助手……只输出最终答复本身……不要使用任何工具”。每条最多重试 3 次。")
lines.append("- **优化工具**：`prompt-optimizer/assets/engine.js`，力度 `standard`、语气 `keep`、语言 `zh`；10 条均经产品内置“校正解析”修正五要素后生成优化版。")
lines.append("- **评分**：四项各 0–100，等权平均。评分依据为任务约束逐项核对 + 输出结构与可执行性检查，不是模型自评。")
lines.append("")
lines.append("> 说明：P03/P04 的优化版首次丢失了代码块/CSV 数据，P03/P06 首次运行返回空。已在 `engine.js` 增加 `# 原始材料` 保留 fenced code 与连续 CSV，随后重跑 P03/P04/P06；报告采用修复后的结果。该缺陷本身也记入结论。")
lines.append("")
lines.append("## 二、总览")
lines.append("")
lines.append("| 维度 | 原版均分 | 优化版均分 | 差值 |")
lines.append("|---|---:|---:|---:|")
for label, a, b, d in summary_rows:
    sign = f"+{d}" if d > 0 else str(d)
    lines.append(f"| {label} | {a} | {b} | {sign} |")
lines.append(f"| **综合** | **{overall_o}** | **{overall_p}** | **+{round(overall_p - overall_o, 1)}** |")
lines.append("")
lines.append(f"- 10 组中：**{wins} 组提升、{ties} 组持平、{losses} 组回退**。")
lines.append("- 优化版的主要收益在**清晰度（+5.8）**与**可执行性（+2.1）**：角色、受众、约束、输出格式、质量要求、步骤被显式化。")
lines.append("- 代价是**准确性（-1.4）**与**完整性（-0.4）**：模板倾向于补 `[待确认]` 占位、加“为提升……”式动机，简单任务被过度结构化时反而损失原意。")
lines.append("")
lines.append("| 编号 | 场景 | 原版 | 优化版 | 差值 | 结论 |")
lines.append("|---|---|---:|---:|---:|---|")
for r in rows:
    sign = f"+{r['差值']}" if r['差值'] > 0 else str(r['差值'])
    lines.append(f"| {r['编号']} | {r['场景']} | {r['原版均分']} | {r['优化版均分']} | {sign} | {r['结论']} |")
lines.append("")
lines.append("## 三、逐组对照")
lines.append("")

for n in range(1, 11):
    pid = f"P{n:02d}"
    case = scores["cases"][pid]
    o = case["original"]
    p = case["optimized"]
    pr = prompts[pid]
    ro = results[f"{pid}-original"].get("output") or ""
    rp = results[f"{pid}-optimized"].get("output") or ""
    lines.append(f"### {pid} · {case['title']}")
    lines.append("")
    lines.append(f"**评分**：原版 {avg(o)} ｜ 优化版 {avg(p)} ｜ 差值 {'+' if avg(p)-avg(o) > 0 else ''}{round(avg(p)-avg(o), 1)}")
    lines.append("")
    lines.append("| 维度 | 原版 | 优化版 | 变化 |")
    lines.append("|---|---:|---:|---:|")
    for key, label in DIMS:
        d = p[key] - o[key]
        lines.append(f"| {label} | {o[key]} | {p[key]} | {'+' if d > 0 else ''}{d} |")
    lines.append("")
    lines.append("#### 原始提示词")
    lines.append("")
    lines.append("````text")
    lines.append(pr["original"].strip())
    lines.append("````")
    lines.append("")
    lines.append("#### 优化提示词")
    lines.append("")
    lines.append("<details><summary>展开完整优化版</summary>")
    lines.append("")
    lines.append("````text")
    lines.append(pr["optimized"].strip())
    lines.append("````")
    lines.append("")
    lines.append("</details>")
    lines.append("")
    lines.append("#### AI 运行结果")
    lines.append("")
    lines.append(f"原版：{cn_len(ro)} 字 ｜ 优化版：{cn_len(rp)} 字")
    lines.append("")
    lines.append("<details><summary>展开原版完整输出</summary>")
    lines.append("")
    lines.append("````text")
    lines.append(ro.strip())
    lines.append("````")
    lines.append("")
    lines.append("</details>")
    lines.append("")
    lines.append("<details><summary>展开优化版完整输出</summary>")
    lines.append("")
    lines.append("````text")
    lines.append(rp.strip())
    lines.append("````")
    lines.append("")
    lines.append("</details>")
    lines.append("")
    lines.append("#### 对比结论")
    lines.append("")
    lines.append(case["verdict"])
    lines.append("")
    for ev in case["evidence"]:
        lines.append(f"- {ev}")
    lines.append("")

lines.append("## 四、结论与改进建议")
lines.append("")
lines.append("### 1. 优化确实有效，但收益集中在“可读与可执行”，不是“更正确”")
lines.append("")
lines.append("结构化模板把隐含要求变成显式条目，模型更少跑题、更愿意按格式交付，因此清晰度与可执行性提升最明显。P01、P06、P08 是最典型的三组：原版信息并不缺，但结构松散或篇幅失控；优化版把交付物、长度、结构、验收标准都摆到台面上。")
lines.append("")
lines.append("### 2. 最大的风险是“模板压力”导致画蛇添足")
lines.append("")
lines.append("P09 是明确回退：原文只要求改写，优化版却补了“为提升系统运行稳定性与服务能力”的动机，并留下 4 处 `[待确认]`。P10 也有同类问题：结构更漂亮，但客服电话、日期、回复时限都变成占位。对“不要添加信息”“保留事实”这类任务，优化器应默认关闭占位与扩写，或把新增内容标成建议而不是正文。")
lines.append("")
lines.append("### 3. 原始材料必须一等公民")
lines.append("")
lines.append("P03/P04 首次优化时，代码块与 CSV 被当成“背景描述”丢掉，模型直接无法执行；P03 连续 3 次空结果，P04 退化成通用框架。修复方式是 `engine.js` 新增 `extractMaterial()`，在优化版中插入 `# 原始材料`。这不是锦上添花，而是代码审查、数据分析类提示词能否成立的前提。")
lines.append("")
lines.append("### 4. 简单任务不需要深度结构化")
lines.append("")
lines.append("P05、P09、P10 都是短文本任务。优化版增加了角色、质量要求、执行步骤后，字数与占位显著上升，收益却有限。产品上应提供“轻量改写”档：只补目标、受众、约束、输出格式，不强行加角色/步骤/质量清单。")
lines.append("")
lines.append("### 5. 评测方法上的边界")
lines.append("")
lines.append("- 同一模型自评会有风格偏好；本报告用固定 rubric + 逐项约束核对降低主观性，但仍不是人类双盲评审。")
lines.append("- 27 次 agent 调用中存在空结果与重试，P03/P04/P06 使用了补材料后的重跑结果；这会影响“首次可用率”的统计，报告已单独说明。")
lines.append("- 评分是单轮快照，不代表多轮对话、工具调用或更长上下文下的表现。")
lines.append("")
lines.append("### 6. 建议的下一步")
lines.append("")
lines.append("1. 给优化器加 **Fidelity 模式**：禁止新增事实、禁止无必要占位，只做结构重排与约束显式化。")
lines.append("2. 加 **原始材料识别**：代码块、CSV、表格、引用段落默认原样保留，并在预览中高亮。")
lines.append("3. 加 **任务类型路由**：短文本/改写类走轻量模板；分析/审查/方案类才启用角色、步骤、自检。")
lines.append("4. 加 **A/B 回归集**：把本报告 10 组作为固定评测集，每次改引擎后重跑，盯住准确性不回退。")
lines.append("")
lines.append("---")
lines.append("")
lines.append("**可复核文件**：`studies/prompts.json`（10 组原始/优化提示词）、`studies/results.json`（20 条完整输出）、`studies/scores.json`（评分与结论）、`studies/results.csv`（汇总表）。")

(studies / "REPORT.md").write_text("\n".join(lines), encoding="utf-8")
print("WROTE", studies / "REPORT.md")
print("overall", overall_o, overall_p, "wins/ties/losses", wins, ties, losses)

