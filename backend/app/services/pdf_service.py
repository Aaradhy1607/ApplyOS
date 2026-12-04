from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer

from app.models import UserProfile

PRIMARY_BLUE = colors.HexColor("#1D4ED8")
SLATE_DARK = colors.HexColor("#0F172A")
SLATE_MUTED = colors.HexColor("#475569")
BORDER_LIGHT = colors.HexColor("#CBD5E1")


def _safe(text: Any) -> str:
    return escape(str(text or ""))


def _build_styles() -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "name": ParagraphStyle(
            "ResumeName",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=20,
            leading=24,
            textColor=SLATE_DARK,
            spaceAfter=2,
        ),
        "headline": ParagraphStyle(
            "ResumeHeadline",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=14,
            textColor=PRIMARY_BLUE,
            spaceAfter=4,
        ),
        "contact": ParagraphStyle(
            "ResumeContact",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            textColor=SLATE_MUTED,
            spaceAfter=8,
        ),
        "section": ParagraphStyle(
            "SectionHeader",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=14,
            textColor=PRIMARY_BLUE,
            spaceBefore=10,
            spaceAfter=4,
        ),
        "body": ParagraphStyle(
            "BodyTextClean",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=13.5,
            textColor=SLATE_DARK,
            spaceAfter=4,
        ),
        "role_header": ParagraphStyle(
            "RoleHeader",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=13,
            textColor=SLATE_DARK,
            spaceBefore=4,
            spaceAfter=1,
        ),
        "role_meta": ParagraphStyle(
            "RoleMeta",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=9,
            leading=12,
            textColor=SLATE_MUTED,
            spaceAfter=3,
        ),
        "bullet": ParagraphStyle(
            "BulletItem",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9.3,
            leading=13,
            leftIndent=12,
            firstLineIndent=-8,
            textColor=SLATE_DARK,
            spaceAfter=2,
        ),
    }


def generate_resume_pdf(profile: UserProfile, tailored_resume: dict[str, Any] | None = None) -> bytes:
    """Render an ATS-friendly white/blue PDF resume from profile and optional tailored overrides."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
    )
    styles = _build_styles()
    story: list[Any] = []

    full_name = profile.full_name or f"{profile.first_name} {profile.last_name}".strip() or "Candidate"
    headline = (tailored_resume or {}).get("tailored_headline") or profile.headline
    summary = (tailored_resume or {}).get("tailored_summary") or profile.summary
    skills = (tailored_resume or {}).get("highlighted_skills") or profile.skills or []
    experiences = (tailored_resume or {}).get("tailored_experiences") or profile.experiences or []

    story.append(Paragraph(_safe(full_name), styles["name"]))
    if headline:
        story.append(Paragraph(_safe(headline), styles["headline"]))

    contact_parts = [
        p
        for p in [
            profile.email,
            profile.phone,
            profile.location,
            profile.linkedin_url,
            profile.github_url,
            profile.portfolio_url,
        ]
        if p
    ]
    if contact_parts:
        story.append(Paragraph(_safe("  |  ".join(contact_parts)), styles["contact"]))

    story.append(HRFlowable(width="100%", thickness=1, color=PRIMARY_BLUE, spaceAfter=6))

    if summary:
        story.append(Paragraph("PROFESSIONAL SUMMARY", styles["section"]))
        story.append(Paragraph(_safe(summary), styles["body"]))

    if skills:
        story.append(Paragraph("CORE SKILLS", styles["section"]))
        story.append(Paragraph(_safe(" • ".join(skills)), styles["body"]))

    if experiences:
        story.append(Paragraph("EXPERIENCE", styles["section"]))
        for exp in experiences:
            title = exp.get("title", "")
            company = exp.get("company", "")
            header_line = f"{title} — {company}" if title and company else (title or company)
            story.append(Paragraph(_safe(header_line), styles["role_header"]))
            meta_parts = [p for p in [exp.get("location", ""), f"{exp.get('start_date', '')} – {exp.get('end_date', '')}".strip(" –")] if p]
            if meta_parts:
                story.append(Paragraph(_safe(" | ".join(meta_parts)), styles["role_meta"]))
            for bullet in exp.get("bullets", []):
                story.append(Paragraph(f"•  {_safe(bullet)}", styles["bullet"]))
            story.append(Spacer(1, 4))

    if profile.projects:
        story.append(Paragraph("PROJECTS", styles["section"]))
        for proj in profile.projects:
            name = proj.get("name", "")
            techs = ", ".join(proj.get("technologies", []))
            title_line = f"{name} ({techs})" if techs else name
            story.append(Paragraph(_safe(title_line), styles["role_header"]))
            if proj.get("description"):
                story.append(Paragraph(_safe(proj["description"]), styles["body"]))

    if profile.education:
        story.append(Paragraph("EDUCATION", styles["section"]))
        for edu in profile.education:
            degree_line = f"{edu.get('degree', '')} — {edu.get('institution', '')}".strip(" —")
            story.append(Paragraph(_safe(degree_line), styles["role_header"]))
            edu_meta = [
                p
                for p in [
                    f"{edu.get('start_date', '')} – {edu.get('end_date', '')}".strip(" –"),
                    f"GPA: {edu['gpa']}" if edu.get("gpa") else "",
                ]
                if p
            ]
            if edu_meta:
                story.append(Paragraph(_safe(" | ".join(edu_meta)), styles["role_meta"]))

    doc.build(story)
    return buffer.getvalue()


def generate_cover_letter_pdf(
    profile: UserProfile,
    company: str,
    role_title: str,
    cover_letter_text: str,
) -> bytes:
    """Render a clean white/blue PDF cover letter."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=0.8 * inch,
        rightMargin=0.8 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )
    styles = _build_styles()
    story: list[Any] = []

    full_name = profile.full_name or f"{profile.first_name} {profile.last_name}".strip() or "Candidate"
    story.append(Paragraph(_safe(full_name), styles["name"]))
    contact_parts = [p for p in [profile.email, profile.phone, profile.location, profile.linkedin_url] if p]
    if contact_parts:
        story.append(Paragraph(_safe("  |  ".join(contact_parts)), styles["contact"]))

    story.append(HRFlowable(width="100%", thickness=1.2, color=PRIMARY_BLUE, spaceAfter=12))

    if company or role_title:
        heading = f"Application: {role_title or 'Open Position'}" + (f" at {company}" if company else "")
        story.append(Paragraph(_safe(heading), styles["headline"]))
        story.append(Spacer(1, 10))

    body_style = ParagraphStyle(
        "CoverBody",
        parent=styles["body"],
        fontSize=10.5,
        leading=15.5,
        spaceAfter=10,
    )
    for paragraph in cover_letter_text.split("\n\n"):
        cleaned = _safe(paragraph.strip()).replace("\n", "<br/>")
        if cleaned:
            story.append(Paragraph(cleaned, body_style))

    doc.build(story)
    return buffer.getvalue()
