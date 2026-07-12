import re
import os
import json
import pdfplumber
import PyPDF2
from docx import Document

# Try loading spaCy, support robust fallback if models are not preloaded
try:
    import spacy
    nlp = spacy.load("en_core_web_sm")
except (ImportError, OSError):
    nlp = None
    print("[WARNING] spaCy or 'en_core_web_sm' model not loaded. Using regex and rule-based parser fallback.")

# Predefined Vocabulary vectors for Skills matching
TECH_SKILLS = [
    "python", "javascript", "typescript", "java", "c++", "c#", "ruby", "go", "rust", "php", "swift", "kotlin", "sql", "nosql",
    "html", "css", "react", "angular", "vue", "next.js", "nuxt", "tailwind", "bootstrap", "sass", "webpack", "vite",
    "flask", "django", "fastapi", "node.js", "express", "spring boot", "laravel", "rails", "asp.net", "graphql", "grpc",
    "postgresql", "mysql", "sqlite", "mongodb", "redis", "elasticsearch", "cassandra", "dynamodb", "mariadb", "firebase",
    "docker", "kubernetes", "aws", "gcp", "azure", "terraform", "ansible", "jenkins", "git", "github", "gitlab", "ci/cd",
    "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "keras", "spacy", "nltk", "opencv", "matplotlib", "seaborn", "nlp", "machine learning", "deep learning", "computer vision", "artificial intelligence", "data science",
    "tableau", "powerbi", "excel", "bigquery", "snowflake", "hadoop", "spark", "hive", "kafka", "rabbitmq",
    "network security", "cryptography", "penetration testing", "wireshark", "firewalls", "linux", "unix", "bash", "powershell",
    "figma", "sketch", "adobe xd", "wireframing", "prototyping", "user research", "agile", "scrum", "jira", "confluence"
]

SOFT_SKILLS = [
    "communication", "teamwork", "leadership", "problem solving", "critical thinking", "creativity", "adaptability",
    "work ethic", "interpersonal", "time management", "conflict resolution", "collaboration", "emotional intelligence",
    "mentoring", "negotiation", "presentation", "decision making"
]

def extract_text_from_pdf(filepath):
    text = ""
    # Try pdfplumber
    try:
        with pdfplumber.open(filepath) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        print(f"[PDFPLUMBER ERROR] {e}. Falling back to PyPDF2.")
        # Fallback to PyPDF2
        try:
            with open(filepath, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
        except Exception as e2:
            print(f"[PYPDF2 ERROR] {e2}")
    return text

def extract_text_from_docx(filepath):
    text = ""
    try:
        doc = Document(filepath)
        for para in doc.paragraphs:
            text += para.text + "\n"
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    text += cell.text + " "
                text += "\n"
    except Exception as e:
        print(f"[DOCX PARSE ERROR] {e}")
    return text

def parse_resume(filepath):
    """
    Parses a resume file and extracts structured information.
    """
    _, ext = os.path.splitext(filepath)
    ext = ext.lower()

    if ext == '.pdf':
        raw_text = extract_text_from_pdf(filepath)
    elif ext in ['.docx', '.doc']:
        raw_text = extract_text_from_docx(filepath)
    else:
        raise ValueError("Unsupported file format. Only PDF and DOCX files are supported.")

    if not raw_text.strip():
        return {}

    # 1. Clean and normalize text
    normalized_text = re.sub(r'\s+', ' ', raw_text)
    lower_text = raw_text.lower()

    # 2. Extract Email
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', raw_text)
    email = email_match.group(0) if email_match else None

    # 3. Extract Phone
    phone_match = re.search(
        r'(?:(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+?\d{10,12})', 
        raw_text
    )
    phone = phone_match.group(0) if phone_match else None

    # 4. Extract Candidate Name
    name = None
    if nlp:
        # Use spaCy NER
        doc = nlp(normalized_text[:1000]) # Scan beginning of text
        for ent in doc.ents:
            if ent.label_ == "PERSON":
                name = ent.text
                break
    
    if not name:
        # Regex fallback for Name: Assume name is on the first non-empty lines
        lines = [line.strip() for line in raw_text.split('\n') if line.strip()]
        for line in lines[:3]:
            # Simple check: No numbers, no email symbols, length between 3 and 25
            if not re.search(r'\d|@|\b(http|resume|cv)\b', line.lower()) and 3 < len(line) < 30:
                name = line
                break
        if not name:
            name = "Candidate Profile"

    # 5. Extract Skills
    skills_extracted = []
    soft_skills_extracted = []
    
    # Simple token overlap matching for skills
    for skill in TECH_SKILLS:
        # Use word boundaries to avoid matching substrings (e.g. 'git' in 'digital')
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, lower_text):
            skills_extracted.append(skill)
            
    for skill in SOFT_SKILLS:
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, lower_text):
            soft_skills_extracted.append(skill)

    # 6. Extract Programming Languages vs Tools
    PROG_LANGUAGES = ["python", "javascript", "typescript", "java", "c++", "c#", "ruby", "go", "rust", "php", "sql", "kotlin", "swift"]
    languages_extracted = [s for s in skills_extracted if s in PROG_LANGUAGES]
    tools_extracted = [s for s in skills_extracted if s not in PROG_LANGUAGES and s not in ["html", "css"]]

    # 7. Extract Education
    education_keywords = ["bachelor", "master", "phd", "b.tech", "b.e.", "m.tech", "bs", "ms", "computer science", "university", "college", "degree"]
    education_sentences = []
    for line in raw_text.split('\n'):
        if any(keyword in line.lower() for keyword in education_keywords):
            education_sentences.append(line.strip())
            
    education = education_sentences[:3] if education_sentences else ["Degree in related field"]

    # 8. Extract Projects
    # Look for bullet points or project headers
    projects = []
    project_headers = ["projects", "key projects", "academic projects", "personal projects"]
    lines = raw_text.split('\n')
    in_project_section = False
    project_count = 0
    
    for line in lines:
        cleaned_line = line.strip()
        if not cleaned_line:
            continue
        if any(header in cleaned_line.lower() for header in project_headers) and len(cleaned_line) < 30:
            in_project_section = True
            continue
        # Stop project section if we hit experience or education
        if in_project_section and any(h in cleaned_line.lower() for h in ["experience", "work history", "education", "certifications"]) and len(cleaned_line) < 30:
            in_project_section = False
            
        if in_project_section and (cleaned_line.startswith('•') or cleaned_line.startswith('-') or cleaned_line.startswith('*') or len(cleaned_line) > 30):
            projects.append(cleaned_line)
            project_count += 1
            if project_count > 8: # Limit to top 8 items
                break

    # 9. Extract Certifications
    cert_keywords = ["certified", "certification", "certifications", "aws certified", "scrum master", "cisco", "comptia"]
    certs = []
    for line in lines:
        cleaned = line.strip()
        if any(kw in cleaned.lower() for kw in cert_keywords) and len(cleaned) < 80:
            certs.append(cleaned)
    certs = list(set(certs))[:4]

    # 10. Extract Experience and Estimate Years of Experience
    exp_sentences = []
    experience_headers = ["experience", "work history", "employment", "professional history"]
    in_exp_section = False
    
    for line in lines:
        cleaned = line.strip()
        if not cleaned:
            continue
        if any(h in cleaned.lower() for h in experience_headers) and len(cleaned) < 30:
            in_exp_section = True
            continue
        if in_exp_section and any(h in cleaned.lower() for h in ["education", "skills", "projects", "certifications"]) and len(cleaned) < 30:
            in_exp_section = False
            
        if in_exp_section and len(cleaned) > 20:
            exp_sentences.append(cleaned)
            if len(exp_sentences) > 10:
                break

    # Estimate experience years by scanning year ranges (e.g. 2018 - 2021)
    years = re.findall(r'\b(20\d{2})\b', raw_text)
    experience_years = 0
    if years:
        # Convert to integers
        years = sorted([int(y) for y in years])
        # Look for gaps
        if len(years) >= 2:
            experience_years = min(15, max(1, years[-1] - years[0]))
        else:
            experience_years = 1 # default if single year mentioned
    
    # Verify if phrases like "X years of experience" is explicitly stated
    exp_match = re.search(r'(\d+)\+?\s*years?\s+of\s+(?:work\s+)?experience', lower_text)
    if exp_match:
        experience_years = max(experience_years, int(exp_match.group(1)))

    if experience_years == 0:
        experience_years = 1 # Fallback to 1 year

    # 11. Calculate Resume Completeness (Dynamic check of standard sections)
    completeness = 0
    if name and name != "Candidate Profile": completeness += 10
    if email: completeness += 10
    if phone: completeness += 10
    if skills_extracted: completeness += 20
    if education_sentences: completeness += 15
    if projects: completeness += 15
    if exp_sentences: completeness += 20
    
    # 12. Calculate Resume Quality Score (Structure, vocabulary, completeness)
    quality_score = 40 # Base score
    if len(skills_extracted) >= 8: quality_score += 15
    elif len(skills_extracted) >= 4: quality_score += 10
    
    if len(projects) >= 3: quality_score += 15
    elif len(projects) >= 1: quality_score += 8
    
    if experience_years >= 3: quality_score += 15
    elif experience_years >= 1: quality_score += 8
    
    if len(certs) >= 1: quality_score += 10
    
    # Normalize scores
    quality_score = min(100.0, max(20.0, float(quality_score)))
    completeness = min(100.0, max(10.0, float(completeness)))

    parsed_info = {
        'candidate_name': name,
        'email': email,
        'phone': phone,
        'skills': skills_extracted,
        'education': education,
        'projects': projects[:5], # Keep top 5 projects
        'experience': exp_sentences[:5],
        'certifications': certs,
        'languages': languages_extracted,
        'tools': tools_extracted,
        'soft_skills': soft_skills_extracted,
        'resume_quality_score': quality_score,
        'resume_completeness': completeness,
        'experience_years': experience_years,
        'raw_text_length': len(raw_text)
    }

    return parsed_info
