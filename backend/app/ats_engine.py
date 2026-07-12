import json
import re
from app.parser_engine import TECH_SKILLS


STOP_WORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "aren't", "as", "at", "be",
    "because", "been", "before", "being", "below", "between", "both", "but", "by", "can't", "cannot", "could", "couldn't",
    "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down", "during", "each", "few", "for", "from", "further",
    "had", "hadn't", "has", "hasn't", "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her", "here", "here's",
    "hers", "herself", "him", "himself", "his", "how", "how's", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is",
    "isn't", "it", "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my", "myself", "no", "nor", "not",
    "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own", "same",
    "shan't", "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such", "than", "that", "that's",
    "the", "their", "theirs", "them", "themselves", "then", "there", "there's", "these", "they", "they'd", "they'll",
    "they're", "they've", "this", "those", "through", "to", "too", "under", "until", "up", "very", "was", "wasn't",
    "we", "we'd", "we'll", "we're", "we've", "were", "weren't", "what", "what's", "when", "when's", "where", "where's",
    "which", "while", "who", "who's", "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you", "you'd",
    "you'll", "you're", "you've", "your", "yours", "yourself", "yourselves"
}

def clean_tokens(text):
    """
    Tokenizes text, filters out stop words and special characters, returning lowercase tokens.
    """
    words = re.findall(r'\b[a-zA-Z]{2,}\b', text.lower())
    return [w for w in words if w not in STOP_WORDS]

def calculate_ats_score(resume_info, job_description):
    """
    Compares extracted resume information with a job description and calculates
    detailed, dynamic ATS matching scores.
    """
    # 1. Parse job description vectors
    try:
        jd_req_skills = json.loads(job_description.required_skills)
        if not isinstance(jd_req_skills, list):
            jd_req_skills = [jd_req_skills]
    except Exception:
        jd_req_skills = [s.strip().lower() for s in job_description.required_skills.split(',')]
    jd_req_skills = [str(s).lower() for s in jd_req_skills]

    try:
        jd_pref_skills = json.loads(job_description.preferred_skills) if job_description.preferred_skills else []
        if not isinstance(jd_pref_skills, list):
            jd_pref_skills = [jd_pref_skills]
    except Exception:
        jd_pref_skills = [s.strip().lower() for s in job_description.preferred_skills.split(',')] if job_description.preferred_skills else []
    jd_pref_skills = [str(s).lower() for s in jd_pref_skills]

    # Normalize candidate skills
    candidate_skills = [s.lower() for s in resume_info.get('skills', [])]

    # A. Skill Match Score calculation
    matched_req = [s for s in jd_req_skills if s in candidate_skills]
    matched_pref = [s for s in jd_pref_skills if s in candidate_skills]
    missing_req = [s for s in jd_req_skills if s not in candidate_skills]
    recommended_pref = [s for s in jd_pref_skills if s not in candidate_skills]

    # Required weight is 80%, preferred is 20%
    req_ratio = len(matched_req) / len(jd_req_skills) if jd_req_skills else 1.0
    pref_ratio = len(matched_pref) / len(jd_pref_skills) if jd_pref_skills else 1.0
    
    skill_match_score = (req_ratio * 80.0) + (pref_ratio * 20.0)
    skill_match_score = min(100.0, max(10.0, float(skill_match_score)))

    # B. Keyword Match Score (Cosine-like word token overlap)
    jd_tokens = set(clean_tokens(job_description.description_text + " " + " ".join(jd_req_skills)))
    resume_tokens = set(clean_tokens(" ".join(candidate_skills) + " " + " ".join(resume_info.get('projects', [])) + " " + " ".join(resume_info.get('experience', []))))
    
    overlap = jd_tokens.intersection(resume_tokens)
    keyword_match_score = (len(overlap) / len(jd_tokens)) * 100.0 if jd_tokens else 50.0
    keyword_match_score = min(100.0, max(15.0, float(keyword_match_score)))

    # C. Experience Match Score
    required_years = job_description.experience_years
    extracted_years = resume_info.get('experience_years', 0)
    
    if extracted_years >= required_years:
        experience_match_score = 100.0
    else:
        experience_match_score = (extracted_years / max(1, required_years)) * 100.0
    experience_match_score = min(100.0, max(20.0, float(experience_match_score)))

    # D. Education Match Score
    # Simple heuristic: scan resume details for degree matching
    edu_text = " ".join([str(e) for e in resume_info.get('education', [])]).lower()
    education_match_score = 60.0 # baseline
    if "phd" in edu_text or "doctorate" in edu_text:
        education_match_score = 100.0
    elif "master" in edu_text or "m.tech" in edu_text or "m.s." in edu_text or "mba" in edu_text:
        education_match_score = 95.0
    elif "bachelor" in edu_text or "b.tech" in edu_text or "b.e." in edu_text or "b.s." in edu_text or "degree" in edu_text:
        education_match_score = 85.0
    elif "computer science" in edu_text or "engineering" in edu_text:
        education_match_score = 75.0

    # E. Project Relevance Score
    # Scan projects text against required skills
    proj_text = " ".join(resume_info.get('projects', [])).lower()
    project_overlap = [s for s in jd_req_skills if s in proj_text]
    project_relevance_score = (len(project_overlap) / len(jd_req_skills)) * 100.0 if jd_req_skills else 50.0
    project_relevance_score = min(100.0, max(20.0, float(project_relevance_score)))

    # F. Certification Match Score
    cert_text = " ".join(resume_info.get('certifications', [])).lower()
    certification_match_score = 40.0 # baseline
    if cert_text:
        certification_match_score = 80.0
        # If any preferred skill or role name is in certification
        if any(w in cert_text for w in [job_description.title.lower()] + jd_pref_skills):
            certification_match_score = 100.0

    # G. Calculate Overall ATS Score (Weighted Combination)
    # Weights: Skill Match 35%, Experience Match 25%, Keyword Match 15%, Project Relevance 15%, Education 5%, Certifications 5%
    overall_ats_score = (
        (skill_match_score * 0.35) +
        (experience_match_score * 0.25) +
        (keyword_match_score * 0.15) +
        (project_relevance_score * 0.15) +
        (education_match_score * 0.05) +
        (certification_match_score * 0.05)
    )
    overall_ats_score = round(overall_ats_score, 1)

    # H. Calculate Job Match Score (Weighted ATS + Resume Quality)
    resume_quality = resume_info.get('resume_quality_score', 50.0)
    job_match_score = round((overall_ats_score * 0.70) + (resume_quality * 0.30), 1)

    # I. Project Quality Score
    # High score if project descriptions are detailed and mention tools
    projects_list = resume_info.get('projects', [])
    project_quality_score = 40.0
    if projects_list:
        project_quality_score += min(30.0, len(projects_list) * 6.0) # Quantity
        total_len = sum(len(p) for p in projects_list)
        if total_len > 300: project_quality_score += 15.0
        elif total_len > 100: project_quality_score += 8.0
        # Check density of tech keywords
        tech_words_count = sum(1 for w in clean_tokens(" ".join(projects_list)) if w in TECH_SKILLS)
        project_quality_score += min(15.0, tech_words_count * 2.0)
    project_quality_score = min(100.0, float(project_quality_score))

    # 3. Categorize Skill Gaps (Weak vs Strong Areas)
    # Categorize skills into buckets to identify weak/strong sections
    category_map = {
        "backend": ["python", "java", "c++", "c#", "ruby", "go", "rust", "php", "sql", "flask", "django", "fastapi", "spring boot", "laravel", "rails", "postgresql", "mysql", "sqlite"],
        "frontend": ["html", "css", "react", "javascript", "typescript", "angular", "vue", "next.js", "tailwind", "bootstrap", "webpack", "vite"],
        "devops": ["docker", "kubernetes", "aws", "gcp", "azure", "terraform", "ansible", "jenkins", "git", "ci/cd", "linux", "bash", "powershell"],
        "data_ml": ["pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "keras", "spacy", "nltk", "tableau", "powerbi", "bigquery", "snowflake", "spark", "kafka"]
    }
    
    strong_areas = []
    weak_areas = []
    
    for cat, skills in category_map.items():
        cat_req = [s for s in jd_req_skills if s in skills]
        if cat_req:
            cat_matched = [s for s in matched_req if s in skills]
            ratio = len(cat_matched) / len(cat_req)
            if ratio >= 0.6:
                strong_areas.append(cat.replace('_', ' ').title())
            elif ratio < 0.4:
                weak_areas.append(cat.replace('_', ' ').title())

    if not strong_areas: strong_areas.append("Core Technologies")
    if not weak_areas and len(missing_req) > 0: weak_areas.append("Advanced Cloud Tools")

    # 4. Generate AI summaries, strengths, weaknesses, and suggestions
    candidate_name = resume_info.get('candidate_name', 'The candidate')
    summary = (
        f"{candidate_name} exhibits an overall suitability match of {job_match_score}% for the "
        f"{job_description.title} position. With an estimated {extracted_years} years of professional experience, "
        f"their profile covers key required competencies including {', '.join(matched_req[:4]) if matched_req else 'fundamental software engineering'}. "
        f"However, addressing gaps in {', '.join(missing_req[:3]) if missing_req else 'role-specific preferred tools'} would further enhance eligibility."
    )

    strengths = []
    if skill_match_score >= 80:
        strengths.append("Demonstrates an excellent alignment with required technical skills.")
    elif skill_match_score >= 50:
        strengths.append("Covers basic required skills for core functionalities.")
        
    if extracted_years >= required_years:
        strengths.append(f"Exceeds/meets the required professional experience threshold of {required_years} years.")
    else:
        strengths.append(f"Brings {extracted_years} year(s) of practical experience.")

    if resume_quality >= 75:
        strengths.append("Resume layout exhibits solid structural completeness and project descriptions.")

    weaknesses = []
    if missing_req:
        weaknesses.append(f"Missing key required skills: {', '.join(missing_req[:3])}.")
    if extracted_years < required_years:
        weaknesses.append(f"Lacks the preferred {required_years} years of experience (has {extracted_years} years).")
    if len(matched_pref) == 0 and jd_pref_skills:
        weaknesses.append("Has limited experience with preferred advanced deployment toolkits.")

    suggestions = []
    if missing_req:
        suggestions.append(f"Incorporate missing core skills: {', '.join(missing_req[:4])} explicitly in your resume.")
    if recommended_pref:
        suggestions.append(f"Acquire certifications or build sample projects in: {', '.join(recommended_pref[:3])}.")
    if len(projects_list) < 3:
        suggestions.append("Expand the projects section by adding detailed technical case studies outlining tools used.")
    if not cert_text:
        suggestions.append("Obtain relevant cloud or domain-specific certifications to build professional credibility.")

    decision = 'Qualified' if overall_ats_score >= 50.0 else 'Not Qualified'

    return {
        'keyword_match_score': round(keyword_match_score, 1),
        'skill_match_score': round(skill_match_score, 1),
        'experience_match_score': round(experience_match_score, 1),
        'education_match_score': round(education_match_score, 1),
        'project_relevance_score': round(project_relevance_score, 1),
        'certification_match_score': round(certification_match_score, 1),
        'overall_ats_score': overall_ats_score,
        'job_match_score': job_match_score,
        'project_quality_score': round(project_quality_score, 1),
        'summary': summary,
        'strengths': strengths,
        'weaknesses': weaknesses,
        'suggestions': suggestions,
        'decision': decision,
        'skill_gap': {
            'matched_skills': [s.title() for s in matched_req + matched_pref],
            'missing_skills': [s.title() for s in missing_req],
            'recommended_skills': [s.title() for s in recommended_pref],
            'weak_areas': weak_areas,
            'strong_areas': strong_areas
        }
    }
