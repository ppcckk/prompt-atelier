# -*- coding: utf-8 -*-
r"""Generate software-copyright DOCX files.

Run:
  "C:\Users\22714\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe" release-kit/tools/make_docs.py
"""
from pathlib import Path
import re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.section import WD_SECTION

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "release-kit" / "china-stores" / "soft-copyright"
MANUAL_MD = KIT / "软件说明书.md"
INFO_MD = KIT / "登记信息表.md"
AUTH_MD = KIT / "授权书模板.md"


def set_cn_font(run, name="宋体", size=10.5, bold=False):
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)


def add_page_number(paragraph):
    run = paragraph.add_run()
    fldChar1 = OxmlElement("w:fldChar")
    fldChar1.set(qn("w:fldCharType"), "begin")
    instrText = OxmlElement("w:instrText")
    instrText.set(qn("xml:space"), "preserve")
    instrText.text = "PAGE"
    fldChar2 = OxmlElement("w:fldChar")
    fldChar2.set(qn("w:fldCharType"), "end")
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)


def header_footer(doc, header_text, footer_prefix="第 "):
    sec = doc.sections[0]
    sec.top_margin = Cm(2.2)
    sec.bottom_margin = Cm(2.0)
    sec.left_margin = Cm(2.4)
    sec.right_margin = Cm(2.2)
    hp = sec.header.paragraphs[0]
    hp.text = header_text
    hp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for r in hp.runs:
        set_cn_font(r, "宋体", 9)
        r.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = fp.add_run(footer_prefix)
    set_cn_font(r, "宋体", 9)
    add_page_number(fp)
    r2 = fp.add_run(" 页")
    set_cn_font(r2, "宋体", 9)


def add_cover(doc, title, subtitle=""):
    for _ in range(5):
        doc.add_paragraph("")
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(title)
    set_cn_font(r, "黑体", 26, True)
    if subtitle:
        p2 = doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r2 = p2.add_run(subtitle)
        set_cn_font(r2, "宋体", 13)
    for _ in range(4):
        doc.add_paragraph("")
    for line in ("版本：V1.2.1", "编制日期：2026-11-25", "著作权人：Prompt Atelier 项目组"):
        p3 = doc.add_paragraph()
        p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r3 = p3.add_run(line)
        set_cn_font(r3, "宋体", 11)
    doc.add_page_break()


def parse_md_table(lines, i):
    rows = []
    while i < len(lines) and lines[i].strip().startswith("|"):
        rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
        i += 1
    if len(rows) >= 2 and re.match(r"^:?-{2,}:?$", rows[1][0] or ""):
        rows.pop(1)
    return rows, i


def add_table(doc, rows):
    if not rows:
        return
    cols = max(len(r) for r in rows)
    table = doc.add_table(rows=len(rows), cols=cols)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for ri, row in enumerate(rows):
        for ci in range(cols):
            cell = table.cell(ri, ci)
            cell.text = ""
            p = cell.paragraphs[0]
            r = p.add_run(row[ci] if ci < len(row) else "")
            set_cn_font(r, "宋体", 9, bold=(ri == 0))
            p.paragraph_format.space_after = Pt(0)
    doc.add_paragraph("")


def md_to_docx(md_path: Path, out_path: Path, title: str, header: str, cover=True):
    lines = md_path.read_text(encoding="utf-8").splitlines()
    doc = Document()
    header_footer(doc, header)
    if cover:
        add_cover(doc, title, "软件著作权申请材料")
    i = 0
    first_h2 = True
    while i < len(lines):
        line = lines[i].rstrip()
        if not line:
            i += 1
            continue
        if line.startswith("|"):
            rows, i = parse_md_table(lines, i)
            add_table(doc, rows)
            continue
        if line.startswith("# "):
            p = doc.add_paragraph()
            r = p.add_run(line[2:].strip())
            set_cn_font(r, "黑体", 18, True)
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(10)
            i += 1
            continue
        if line.startswith("## "):
            if not first_h2:
                doc.add_page_break()
            first_h2 = False
            p = doc.add_paragraph()
            r = p.add_run(line[3:].strip())
            set_cn_font(r, "黑体", 14, True)
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.space_after = Pt(6)
            i += 1
            continue
        if line.startswith("### "):
            p = doc.add_paragraph()
            r = p.add_run(line[4:].strip())
            set_cn_font(r, "黑体", 12, True)
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(4)
            i += 1
            continue
        if re.match(r"^\s*[-*]\s+", line):
            text = re.sub(r"^\s*[-*]\s+", "", line)
            p = doc.add_paragraph(style="List Bullet")
            r = p.add_run(clean_inline(text))
            set_cn_font(r, "宋体", 10.5)
            p.paragraph_format.space_after = Pt(2)
            i += 1
            continue
        if re.match(r"^\s*\d+\.\s+", line):
            text = re.sub(r"^\s*\d+\.\s+", "", line)
            p = doc.add_paragraph(style="List Number")
            r = p.add_run(clean_inline(text))
            set_cn_font(r, "宋体", 10.5)
            p.paragraph_format.space_after = Pt(2)
            i += 1
            continue
        p = doc.add_paragraph()
        p.paragraph_format.first_line_indent = Cm(0.74)
        p.paragraph_format.space_after = Pt(4)
        p.paragraph_format.line_spacing = 1.35
        r = p.add_run(clean_inline(line))
        set_cn_font(r, "宋体", 10.5)
        i += 1
    doc.save(out_path)
    print("WROTE", out_path)


def clean_inline(text: str) -> str:
    text = re.sub(r"`([^`]*)`", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    return text


def source_docx():
    files = [
        "index.html", "assets/engine.js", "assets/app.js", "assets/styles.css",
        "electron/main.js", "electron/preload.js", "server.js",
        "tests/engine.test.js", "package.json",
    ]
    all_lines = []
    for rel in files:
        p = ROOT / rel
        if not p.exists():
            continue
        all_lines.append(f"/* ===== FILE: {rel} ===== */")
        all_lines.extend(p.read_text(encoding="utf-8", errors="replace").splitlines())
    if len(all_lines) < 3000:
        all_lines += [""] * (3000 - len(all_lines))
    first = all_lines[:1500]
    last = all_lines[-1500:]
    selected = first + ["/* ===== 中间部分省略（按登记要求提交前 30 页与后 30 页） ===== */"] + last
    # Ensure exactly 3000 lines
    selected = selected[:3000]
    while len(selected) < 3000:
        selected.append("")

    doc = Document()
    header_footer(doc, "提示词工坊软件 V1.2.1 源程序")
    for page in range(60):
        chunk = selected[page * 50:(page + 1) * 50]
        for idx, line in enumerate(chunk):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = Pt(10.2)
            if idx == 0 and page > 0:
                p.paragraph_format.page_break_before = True
            r = p.add_run(line if line else " ")
            set_cn_font(r, "Consolas", 8.5)
    out = KIT / "源代码-60页.docx"
    doc.save(out)
    print("WROTE", out)
    (KIT / "源代码-60页.txt").write_text("\n".join(selected), encoding="utf-8")
    print("WROTE", KIT / "源代码-60页.txt")


if __name__ == "__main__":
    md_to_docx(MANUAL_MD, KIT / "软件说明书.docx", "提示词工坊软件说明书", "提示词工坊软件 V1.2.1 说明书")
    md_to_docx(INFO_MD, KIT / "登记信息表.docx", "软件著作权登记信息表", "提示词工坊软件 V1.2.1 登记信息")
    md_to_docx(AUTH_MD, KIT / "授权书模板.docx", "软件著作权登记授权书", "提示词工坊软件 V1.2.1 授权书", cover=False)
    source_docx()
