from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

source = Path("docs/STARLAND-LIVING-WORLD.md")
output = Path("UREOELH-BIBLE.pdf")
text = source.read_text(encoding="utf-8")
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="BibleTitle", parent=styles["Title"], fontSize=24, leading=29, alignment=TA_CENTER, textColor=colors.HexColor("#17364A"), spaceAfter=10))
styles.add(ParagraphStyle(name="BibleH1", parent=styles["Heading1"], fontSize=16, leading=20, textColor=colors.HexColor("#17364A"), spaceBefore=9, spaceAfter=6))
styles.add(ParagraphStyle(name="BibleH2", parent=styles["Heading2"], fontSize=11, leading=14, textColor=colors.HexColor("#24566A"), spaceBefore=7, spaceAfter=4))
styles.add(ParagraphStyle(name="BibleBody", parent=styles["BodyText"], fontSize=8.5, leading=11.5, spaceAfter=4))
styles.add(ParagraphStyle(name="BibleSmall", parent=styles["BodyText"], fontSize=7.4, leading=9.5))
story = []

def inline(value):
    value = escape(value.strip())
    value = value.replace("&lt;br&gt;", "<br/>")
    while "**" in value:
        value = value.replace("**", "<b>", 1)
        value = value.replace("**", "</b>", 1)
    value = value.replace("`", "")
    return value

lines = text.splitlines()
i = 0
while i < len(lines):
    line = lines[i].strip()
    if not line:
        story.append(Spacer(1, 3))
        i += 1
        continue
    if line.startswith("|"):
        rows = []
        while i < len(lines) and lines[i].strip().startswith("|"):
            cells = [x.strip() for x in lines[i].strip().strip("|").split("|")]
            if not all(set(x) <= set("-: ") for x in cells):
                rows.append([Paragraph(inline(x), styles["BibleSmall"]) for x in cells])
            i += 1
        if rows:
            cols = max(len(r) for r in rows)
            for r in rows:
                r.extend([Paragraph("", styles["BibleSmall"])] * (cols-len(r)))
            widths = [6.55*inch/cols] * cols
            table = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
            table.setStyle(TableStyle([
                ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#DCE8ED")),
                ("GRID",(0,0),(-1,-1),0.35,colors.HexColor("#B8C9D2")),
                ("VALIGN",(0,0),(-1,-1),"TOP"),
                ("LEFTPADDING",(0,0),(-1,-1),5),("RIGHTPADDING",(0,0),(-1,-1),5),
                ("TOPPADDING",(0,0),(-1,-1),4),("BOTTOMPADDING",(0,0),(-1,-1),4),
            ]))
            story.extend([table, Spacer(1, 5)])
        continue
    if line.startswith("# "):
        story.extend([Spacer(1, 0.2*inch), Paragraph(inline(line[2:]), styles["BibleTitle"]), Spacer(1, 0.12*inch)])
    elif line.startswith("## "):
        story.append(Paragraph(inline(line[3:]), styles["BibleH1"]))
    elif line.startswith("### "):
        story.append(Paragraph(inline(line[4:]), styles["BibleH2"]))
    elif line.startswith("- "):
        story.append(Paragraph("• " + inline(line[2:]), styles["BibleBody"]))
    elif line.startswith("**") and line.endswith("**"):
        story.append(Paragraph("<b>" + inline(line.strip("*")) + "</b>", styles["BibleBody"]))
    else:
        story.append(Paragraph(inline(line), styles["BibleBody"]))
    i += 1

def footer(canvas, doc):
    canvas.saveState()
    width, _ = letter
    canvas.setStrokeColor(colors.HexColor("#C8D6DC"))
    canvas.line(0.62*inch, 0.48*inch, width-0.62*inch, 0.48*inch)
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(colors.HexColor("#617581"))
    canvas.drawString(0.62*inch, 0.31*inch, "UREOELH CONSOLE • STARLAND WUXIA • WUXIA-MIND")
    canvas.drawRightString(width-0.62*inch, 0.31*inch, f"Page {doc.page}")
    canvas.restoreState()

doc = SimpleDocTemplate(str(output), pagesize=letter, rightMargin=0.62*inch, leftMargin=0.62*inch, topMargin=0.65*inch, bottomMargin=0.62*inch)
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print(f"Generated {output}")
