import json
import re
from pathlib import Path

root = Path(r"C:\Users\22714\Desktop\SSS\prompt-optimizer")
prompts = {x["id"]: x for x in json.loads((root / "studies" / "prompts.json").read_text(encoding="utf-8"))}
results = {x["id"]: x for x in json.loads((root / "studies" / "results.json").read_text(encoding="utf-8"))}

checks = {
    "P01": ["续航", "健康", "久坐", "睡眠", "充电"],
    "P02": ["CAP", "一致性", "可用性", "分区", "建议"],
    "P03": ["GET", "md5", "明文", "异常", "SQL 注入", "限流"],
    "P04": ["退款率", "客单价", "订单", "表格", "建议"],
    "P05": ["延期", "第三方", "补救", "抱歉", "200"],
    "P06": ["第 1 周", "第 2 周", "第 3 周", "第 4 周", "查询", "优化"],
    "P07": ["PostgreSQL", "MySQL", "运维", "半结构化", "理由"],
    "P08": ["5000", "300", "预算", "会员", "活动"],
    "P09": ["15:00", "17:00", "保存", "中断", "通知"],
    "P10": ["致歉", "整改", "责任", "顾客", "赔付"],
}

def cn_len(s):
    return len(re.sub(r"\s+", "", s or ""))

def tables(s):
    lines = (s or "").splitlines()
    return sum(1 for line in lines if line.strip().startswith("|") and "---" in line)

def code(s):
    return (s or "").count("```") // 2

def numbered(s):
    return len(re.findall(r"(?m)^\s*(?:\d+[.、)]|\*\*\d+[.、｜|])", s or ""))

print(f"{'id':14} {'chars':>6} {'tables':>6} {'code':>4} {'items':>5}  checks")
for pid in [f"P{i:02d}" for i in range(1, 11)]:
    for side in ("original", "optimized"):
        key = f"{pid}-{side}"
        text = results[key].get("output") or ""
        hit = "".join("1" if k in text else "0" for k in checks[pid])
        print(f"{key:14} {cn_len(text):6} {tables(text):6} {code(text):4} {numbered(text):5}  {hit}")
