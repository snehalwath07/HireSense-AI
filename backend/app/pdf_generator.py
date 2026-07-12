from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

def generate_pdf_report(report_data, candidate_name, role_name):
    """
    Generates a professional PDF report containing the comprehensive HireSense AI
    recruitment evaluation metrics, charts summary, and strengths lists.
    """
    buffer = BytesIO()
    # Margins setup
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=45,
        bottomMargin=40
    )
    story = []
    
    styles = getSampleStyleSheet()
    
    # Custom colors
    primary_color = colors.HexColor('#6366f1') # Indigo
    secondary_color = colors.HexColor('#4f46e5') # Deeper Indigo
    slate_gray = colors.HexColor('#374151')
    light_bg = colors.HexColor('#f9fafb')
    navy_text = colors.HexColor('#1e1b4b')
    border_color = colors.HexColor('#e5e7eb')

    # Typography styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=20,
        textColor=primary_color,
        spaceAfter=12,
        fontName='Helvetica-Bold'
    )
    
    section_style = ParagraphStyle(
        'DocSection',
        parent=styles['Heading2'],
        fontSize=12,
        textColor=navy_text,
        spaceBefore=14,
        spaceAfter=6,
        fontName='Helvetica-Bold'
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontSize=9,
        textColor=slate_gray,
        spaceAfter=4,
        leading=13,
        fontName='Helvetica'
    )

    body_bold = ParagraphStyle(
        'DocBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )

    white_body_bold = ParagraphStyle(
        'DocBodyBoldWhite',
        parent=body_style,
        textColor=colors.white,
        fontName='Helvetica-Bold'
    )

    # 1. Header Title & Brand Info
    story.append(Paragraph("HireSense AI &mdash; Candidate Evaluation Dossier", title_style))
    story.append(Spacer(1, 5))
    
    # 2. Candidate Metadata Card
    created_date = report_data.get('created_at', '')
    if created_date and 'T' in created_date:
        created_date = created_date.split('T')[0]
        
    meta_data = [
        [
            Paragraph("Candidate Name:", body_bold), Paragraph(candidate_name, body_style),
            Paragraph("Target Role:", body_bold), Paragraph(role_name, body_style)
        ],
        [
            Paragraph("Report Code:", body_bold), Paragraph(f"HSI-EVAL-{report_data.get('id', 100)}", body_style),
            Paragraph("Date generated:", body_bold), Paragraph(created_date, body_style)
        ],
        [
            Paragraph("Hiring Status:", body_bold), Paragraph(f"<b>{report_data.get('final_decision', 'Review')}</b>", body_bold),
            Paragraph("", body_bold), Paragraph("", body_style)
        ]
    ]
    
    t_meta = Table(meta_data, colWidths=[90, 170, 90, 170])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), light_bg),
        ('PADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, border_color),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 15))
    
    # 3. Assessment Metrics Table
    story.append(Paragraph("Comprehensive Round Metrics", section_style))
    metrics_data = [
        [Paragraph("Evaluation Category", white_body_bold), Paragraph("Calculated Score", white_body_bold)],
        [Paragraph("Resume Keyword Index", body_style), Paragraph(f"{report_data.get('resume_match', 0)}%", body_style)],
        [Paragraph("Applicant Tracking System Match", body_style), Paragraph(f"{report_data.get('ats_score', 0)}%", body_style)],
        [Paragraph("AI Aptitude Assessment Score", body_style), Paragraph(f"{report_data.get('aptitude_score', 0)}%", body_style)],
        [Paragraph("Technical Interview Performance", body_style), Paragraph(f"{report_data.get('technical_rating', 0)}%", body_style)],
        [Paragraph("Algorithmic Coding Correctness", body_style), Paragraph(f"{report_data.get('coding_score', 0)}%", body_style)],
        [Paragraph("Behavioral & Situational Fit", body_style), Paragraph(f"{report_data.get('behavioral_rating', 0)}%", body_style)],
        [Paragraph("Communication Skills Index", body_style), Paragraph(f"{report_data.get('communication_score', 0)}%", body_style)],
        [Paragraph("Professional Conduct & Tone", body_style), Paragraph(f"{report_data.get('professionalism_score', 0)}%", body_style)],
        [Paragraph("Confidence Rating", body_style), Paragraph(f"{report_data.get('confidence_score', 0)}%", body_style)],
        [Paragraph("Eye Contact Consistency", body_style), Paragraph(f"{report_data.get('eye_contact_score', 0)}%", body_style)],
        [Paragraph("Proctoring Integrity Audit", body_style), Paragraph(f"{report_data.get('integrity_score', 0)}%", body_style)],
        [Paragraph("Overall Evaluation Score", body_bold), Paragraph(f"<b>{report_data.get('overall_score', 0)}%</b>", body_bold)],
    ]
    
    t_metrics = Table(metrics_data, colWidths=[280, 240])
    t_metrics.setStyle(TableStyle([
        ('PADDING', (0,0), (-1,-1), 6),
        ('GRID', (0,0), (-1,-1), 0.5, border_color),
        ('BACKGROUND', (0,0), (-1,0), primary_color),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#e0e7ff')),
    ]))
    story.append(t_metrics)
    story.append(Spacer(1, 15))
    
    # 4. Qualitative Insights Section
    story.append(Paragraph("Qualitative Strengths & Recommendations", section_style))
    
    # Summary Paragraph
    story.append(Paragraph("<b>Recruitment Team Summary:</b>", body_bold))
    story.append(Paragraph(report_data.get('summary', 'No summary details registered.'), body_style))
    story.append(Spacer(1, 8))
    
    # Strengths lists
    story.append(Paragraph("<b>Key Strengths Identified:</b>", body_bold))
    for str_item in report_data.get('strengths', []):
        story.append(Paragraph(f"&bull; {str_item}", body_style))
    story.append(Spacer(1, 8))
    
    # Weaknesses lists
    story.append(Paragraph("<b>Areas of Concern / Improvement:</b>", body_bold))
    for weak_item in report_data.get('weaknesses', []):
        story.append(Paragraph(f"&bull; {weak_item}", body_style))
    story.append(Spacer(1, 8))
    
    # Gaps & learning paths
    story.append(Paragraph("<b>Missing Skills Gaps:</b>", body_bold))
    for gap in report_data.get('missing_skills', []):
        story.append(Paragraph(f"&bull; {gap}", body_style))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("<b>Recommended Learning Pathways:</b>", body_bold))
    for path in report_data.get('recommended_learning', []):
        story.append(Paragraph(f"&bull; {path}", body_style))
        
    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
