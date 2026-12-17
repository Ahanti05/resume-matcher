"""Generate a realistic fictional student resume PDF for demos and tests."""

from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def build_sample_resume(output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=letter,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
    )

    styles = getSampleStyleSheet()
    name_style = ParagraphStyle(
        "NameStyle", parent=styles["Heading1"], fontSize=18, spaceAfter=4
    )
    contact_style = ParagraphStyle(
        "ContactStyle", parent=styles["Normal"], fontSize=9.5, spaceAfter=10
    )
    section_style = ParagraphStyle(
        "SectionStyle", parent=styles["Heading2"], fontSize=11.5, spaceBefore=8, spaceAfter=4
    )
    body_style = ParagraphStyle(
        "BodyStyle", parent=styles["Normal"], fontSize=10, leading=13.5, spaceAfter=4
    )

    story = [
        Paragraph("Jordan Rivera (Fictional Sample Resume)", name_style),
        Paragraph(
            "Austin, TX | jordan.rivera.example@university.edu | github.com/jordan-rivera-sample",
            contact_style,
        ),
        Paragraph("EDUCATION", section_style),
        Paragraph(
            "<b>Lakeside State University</b> - B.S. in Computer Science (Expected May 2027) | GPA: 3.7/4.0<br/>"
            "Relevant Coursework: Data Structures &amp; Algorithms, Object-Oriented Programming, Database Systems, Computer Networks",
            body_style,
        ),
        Paragraph("TECHNICAL SKILLS", section_style),
        Paragraph(
            "<b>Languages:</b> Python, JavaScript (ES6), TypeScript, SQL, HTML5, CSS3, Java<br/>"
            "<b>Frameworks &amp; Libraries:</b> React, FastAPI, Node.js, Tailwind CSS<br/>"
            "<b>Databases &amp; Tools:</b> PostgreSQL, SQLite, Git, GitHub, Docker, Linux, pytest, Jest, REST APIs",
            body_style,
        ),
        Paragraph("PROJECTS", section_style),
        Paragraph(
            "<b>Campus Study Room Finder</b> | React, TypeScript, FastAPI, PostgreSQL, Tailwind CSS<br/>"
            "- Built a responsive web app helping 400+ students check real-time library room availability via REST APIs.<br/>"
            "- Implemented backend filtering endpoints in Python and wrote 28 unit tests with pytest and Jest.<br/>"
            "- Containerized the local development environment using Docker and collaborated via GitHub pull requests.",
            body_style,
        ),
        Paragraph(
            "<b>Course Schedule Conflict Checker</b> | Python, SQLite, HTML, CSS<br/>"
            "- Designed a graph-based backtracking algorithm to detect time conflicts across 120+ university courses.<br/>"
            "- Structured relational tables in SQLite and led weekly Agile sprint demos with a 3-person student team.",
            body_style,
        ),
        Paragraph("EXPERIENCE", section_style),
        Paragraph(
            "<b>Undergraduate Teaching Assistant - Intro to Programming</b> | Lakeside State University (Sep 2025 - Present)<br/>"
            "- Hold weekly office hours debugging Python and Java assignments and explaining core data structures.<br/>"
            "- Conduct code reviews for 35 students, emphasizing readable naming, edge-case handling, and clear communication.",
            body_style,
        ),
    ]

    doc.build(story)


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    build_sample_resume(root / "samples" / "sample_resume.pdf")
    build_sample_resume(root / "frontend" / "public" / "samples" / "sample_resume.pdf")
    print("Generated sample_resume.pdf in samples/ and frontend/public/samples/")
