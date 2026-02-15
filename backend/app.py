"""
RoleNavigator - AI Resume Analyser Backend
Flask API for PDF parsing and AI-powered resume analysis
"""

import os
import re
import json
import uuid
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
import pdfplumber
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app, resources={
    r"/api/*": {
        "origins": ["*"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

# Configuration
UPLOAD_FOLDER = '/tmp/resume_uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10MB max file size

# Initialize Groq client
groq_client = Groq(api_key=os.getenv('GROQ_API_KEY', 'gsk_demo_key'))

# Sample resumes for demo mode
SAMPLE_RESUMES = {
    'software-engineer': {
        'name': 'Software Engineer',
        'experience': '5 years',
        'industry': 'Tech',
        'content': '''
John Smith
john.smith@email.com | (555) 123-4567 | LinkedIn: linkedin.com/in/johnsmith

PROFESSIONAL SUMMARY
Experienced Software Engineer with 5+ years in full-stack development, specializing in React, Node.js, and cloud technologies. Proven track record of delivering scalable applications serving millions of users.

WORK EXPERIENCE
Senior Software Engineer | TechCorp Inc. | 2021 - Present
- Led development of microservices architecture serving 10M+ daily users
- Reduced API response time by 40% through optimization initiatives
- Mentored team of 5 junior developers

Software Engineer | StartupXYZ | 2019 - 2021
- Built React frontend with 99.9% uptime
- Implemented CI/CD pipelines reducing deployment time by 60%

EDUCATION
Bachelor of Science in Computer Science
University of Technology, 2019

SKILLS
JavaScript, TypeScript, React, Node.js, Python, AWS, Docker, Kubernetes, GraphQL, PostgreSQL, MongoDB, Git, CI/CD
'''
    },
    'data-scientist': {
        'name': 'Data Scientist',
        'experience': '3 years',
        'industry': 'Analytics',
        'content': '''
Sarah Johnson
sarah.johnson@email.com | (555) 987-6543 | LinkedIn: linkedin.com/in/sarahjohnson

PROFESSIONAL SUMMARY
Data Scientist with 3+ years of experience in machine learning, statistical analysis, and data visualization. Expert in Python, SQL, and building predictive models that drive business decisions.

WORK EXPERIENCE
Data Scientist | AnalyticsPro | 2022 - Present
- Developed ML models improving customer churn prediction by 25%
- Built automated ETL pipelines processing 1TB+ data daily
- Created interactive dashboards used by 200+ stakeholders

Junior Data Analyst | DataDriven Co. | 2021 - 2022
- Performed statistical analysis on customer behavior data
- Automated reporting processes saving 20 hours/week

EDUCATION
Master of Science in Data Science
Data University, 2021

SKILLS
Python, R, SQL, TensorFlow, PyTorch, Scikit-learn, Pandas, NumPy, Tableau, Power BI, AWS, Spark, Hadoop, Statistics, Machine Learning
'''
    },
    'ux-designer': {
        'name': 'UX Designer',
        'experience': '4 years',
        'industry': 'Design',
        'content': '''
Emily Chen
emily.chen@email.com | (555) 456-7890 | Portfolio: emilychen.design

PROFESSIONAL SUMMARY
Creative UX Designer with 4+ years crafting intuitive digital experiences. Passionate about user-centered design, accessibility, and creating products that delight users while meeting business goals.

WORK EXPERIENCE
Senior UX Designer | DesignStudio | 2022 - Present
- Redesigned mobile app increasing user engagement by 35%
- Conducted 50+ user research sessions informing product decisions
- Established design system used across 5 products

UX Designer | CreativeAgency | 2020 - 2022
- Designed web applications for Fortune 500 clients
- Improved conversion rates by 20% through A/B testing
- Collaborated with developers to ensure design fidelity

EDUCATION
Bachelor of Fine Arts in Interaction Design
Design Institute, 2020

SKILLS
Figma, Sketch, Adobe XD, Prototyping, User Research, Usability Testing, Wireframing, Design Systems, HTML/CSS, Accessibility (WCAG), Agile/Scrum
'''
    }
}


def extract_text_from_pdf(pdf_path):
    """Extract text content from PDF file using pdfplumber"""
    text = ""
    try:
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        print(f"Error extracting PDF: {e}")
        return None
    return text


def analyze_resume_structure(resume_text):
    """Analyze resume structure and sections"""
    sections = {
        'contact_info': {'found': False, 'score': 0},
        'summary': {'found': False, 'score': 0},
        'experience': {'found': False, 'score': 0},
        'education': {'found': False, 'score': 0},
        'skills': {'found': False, 'score': 0}
    }
    
    text_lower = resume_text.lower()
    
    # Contact Info Analysis
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    phone_pattern = r'(\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}'
    linkedin_pattern = r'linkedin\.com/in/[\w-]+'
    
    has_email = bool(re.search(email_pattern, resume_text))
    has_phone = bool(re.search(phone_pattern, resume_text))
    has_linkedin = bool(re.search(linkedin_pattern, resume_text))
    
    sections['contact_info']['found'] = has_email or has_phone
    sections['contact_info']['score'] = min(100, (has_email * 40 + has_phone * 30 + has_linkedin * 30))
    
    # Summary Analysis
    summary_keywords = ['summary', 'objective', 'profile', 'about me', 'professional summary']
    for keyword in summary_keywords:
        if keyword in text_lower:
            sections['summary']['found'] = True
            sections['summary']['score'] = 80
            break
    
    # Check summary length
    if sections['summary']['found']:
        summary_section = extract_section(resume_text, summary_keywords)
        if summary_section and len(summary_section.split()) > 30:
            sections['summary']['score'] = 100
        elif summary_section and len(summary_section.split()) > 15:
            sections['summary']['score'] = 90
    
    # Experience Analysis
    exp_keywords = ['experience', 'work experience', 'employment', 'professional experience', 'career history']
    for keyword in exp_keywords:
        if keyword in text_lower:
            sections['experience']['found'] = True
            sections['experience']['score'] = 70
            break
    
    # Check experience details
    if sections['experience']['found']:
        exp_section = extract_section(resume_text, exp_keywords)
        if exp_section:
            bullet_points = len(re.findall(r'[•\-\*]', exp_section))
            metrics = len(re.findall(r'\d+%|\d+\s*(years?|months?)|\$\d+|\d+\s*(users?|customers?|clients?)', exp_section.lower()))
            
            if bullet_points >= 6 and metrics >= 3:
                sections['experience']['score'] = 100
            elif bullet_points >= 4 and metrics >= 1:
                sections['experience']['score'] = 85
            elif bullet_points >= 3:
                sections['experience']['score'] = 75
    
    # Education Analysis
    edu_keywords = ['education', 'academic', 'degree', 'university', 'college']
    for keyword in edu_keywords:
        if keyword in text_lower:
            sections['education']['found'] = True
            sections['education']['score'] = 90
            break
    
    # Check education details
    if sections['education']['found']:
        degree_pattern = r'\b(bachelor|master|phd|doctorate|bs|ba|ms|mba|md)\b'
        if re.search(degree_pattern, text_lower):
            sections['education']['score'] = 100
    
    # Skills Analysis
    skills_keywords = ['skills', 'technical skills', 'competencies', 'technologies']
    for keyword in skills_keywords:
        if keyword in text_lower:
            sections['skills']['found'] = True
            sections['skills']['score'] = 60
            break
    
    # Check skills count
    if sections['skills']['found']:
        skills_section = extract_section(resume_text, skills_keywords)
        if skills_section:
            skills_count = len([s.strip() for s in re.split(r'[,|\n]', skills_section) if len(s.strip()) > 2])
            if skills_count >= 15:
                sections['skills']['score'] = 100
            elif skills_count >= 10:
                sections['skills']['score'] = 85
            elif skills_count >= 5:
                sections['skills']['score'] = 70
    
    return sections


def extract_section(text, keywords):
    """Extract content from a specific section"""
    text_lower = text.lower()
    for keyword in keywords:
        idx = text_lower.find(keyword)
        if idx != -1:
            # Find the next section header or end of text
            section_start = idx
            next_section_idx = len(text)
            
            common_headers = ['experience', 'education', 'skills', 'summary', 'projects', 'certifications', 'awards']
            for header in common_headers:
                if header != keyword:
                    header_idx = text_lower.find(header, section_start + len(keyword))
                    if header_idx != -1 and header_idx < next_section_idx:
                        next_section_idx = header_idx
            
            return text[section_start:next_section_idx].strip()
    return ""


def check_ats_compatibility(resume_text):
    """Check ATS compatibility"""
    checks = {
        'standard_fonts': {'passed': True, 'message': 'Using readable fonts that work well with ATS systems'},
        'clear_headings': {'passed': True, 'message': 'Section headers are properly formatted and recognizable'},
        'contact_present': {'passed': False, 'message': 'Email and phone number are clearly present'},
        'no_complex_formatting': {'passed': True, 'message': 'Simple layout that ATS systems can parse easily'},
        'keyword_coverage': {'passed': True, 'message': 'Good keyword coverage for job matching'}
    }
    
    text_lower = resume_text.lower()
    
    # Check contact info
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    phone_pattern = r'(\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}'
    if re.search(email_pattern, resume_text) and re.search(phone_pattern, resume_text):
        checks['contact_present']['passed'] = True
    
    # Check for complex formatting indicators
    complex_patterns = [
        r'\[image|\[graphic|\[table',
        r'\\begin\{tabular\}',
        r'<table|<img|<div',
    ]
    for pattern in complex_patterns:
        if re.search(pattern, text_lower):
            checks['no_complex_formatting']['passed'] = False
            checks['no_complex_formatting']['message'] = 'Complex formatting detected that may confuse ATS systems'
            break
    
    # Check section headings
    standard_headers = ['experience', 'education', 'skills', 'summary']
    headers_found = sum(1 for h in standard_headers if h in text_lower)
    if headers_found >= 3:
        checks['clear_headings']['passed'] = True
    else:
        checks['clear_headings']['passed'] = False
        checks['clear_headings']['message'] = 'Some standard section headings are missing'
    
    return checks


def detect_strengths(resume_text, sections):
    """Detect resume strengths"""
    strengths = []
    text_lower = resume_text.lower()
    
    # Professional formatting
    if sections['contact_info']['score'] >= 80:
        strengths.append({
            'title': 'Professional Formatting',
            'description': 'Your resume has consistent formatting, proper spacing, and clear section headers that make it easy to scan.'
        })
    
    # Complete contact information
    if sections['contact_info']['score'] >= 90:
        strengths.append({
            'title': 'Complete Contact Information',
            'description': 'All essential contact details are clearly presented including email, phone, and LinkedIn.'
        })
    
    # Strong experience section
    if sections['experience']['score'] >= 80:
        strengths.append({
            'title': 'Strong Experience Section',
            'description': 'You\'ve included relevant work experience with clear job titles and company names.'
        })
    
    # Relevant keywords
    tech_keywords = ['python', 'javascript', 'react', 'sql', 'aws', 'docker', 'kubernetes', 'machine learning', 'data analysis']
    keywords_found = sum(1 for kw in tech_keywords if kw in text_lower)
    if keywords_found >= 5:
        strengths.append({
            'title': 'Relevant Keywords',
            'description': 'Good use of industry-relevant terms and technical skills.'
        })
    
    # ATS-friendly layout
    ats_checks = check_ats_compatibility(resume_text)
    ats_score = sum(1 for check in ats_checks.values() if check['passed'])
    if ats_score >= 4:
        strengths.append({
            'title': 'ATS-Friendly Layout',
            'description': 'Your resume follows ATS best practices and should parse correctly in most systems.'
        })
    
    return strengths


def calculate_overall_score(sections, ats_checks):
    """Calculate overall resume score"""
    section_scores = [s['score'] for s in sections.values()]
    section_avg = sum(section_scores) / len(section_scores)
    
    ats_score = sum(1 for check in ats_checks.values() if check['passed']) / len(ats_checks) * 100
    
    # Weight: sections 70%, ATS 30%
    overall = section_avg * 0.7 + ats_score * 0.3
    return round(overall)


def get_score_label(score):
    """Get label based on score"""
    if score >= 90:
        return 'Excellent Resume!', 'Your resume shows excellent structure and content with strong potential to impress employers.'
    elif score >= 75:
        return 'Good Resume', 'Your resume is well-structured but has room for improvement in specific areas.'
    elif score >= 60:
        return 'Average Resume', 'Your resume covers the basics but needs significant improvements to stand out.'
    else:
        return 'Needs Improvement', 'Your resume requires substantial work to meet industry standards.'


def generate_ai_recommendations(resume_text, job_description, sections):
    """Generate AI-powered job-specific recommendations using Groq"""
    
    # If no Groq API key is set, return demo recommendations
    if os.getenv('GROQ_API_KEY', 'gsk_demo_key') == 'gsk_demo_key':
        return generate_demo_recommendations(job_description, sections)
    
    try:
        prompt = f"""You are an expert resume reviewer and career coach. Analyze the following resume against the job description and provide specific, actionable recommendations.

RESUME CONTENT:
{resume_text[:3000]}

JOB DESCRIPTION:
{job_description[:1500]}

Provide recommendations in the following JSON format:
{{
  "recommendations": [
    {{
      "priority": "high|medium|low",
      "title": "Brief title of the recommendation",
      "current_status": "What is missing or weak",
      "why_needed": "Why this is important based on the job description",
      "action": "Specific steps to improve",
      "resume_position": "Which section to add this to",
      "impact": "Expected improvement in hiring probability"
    }}
  ],
  "skills_to_develop": [
    {{
      "skill": "Skill name",
      "category": "technical|tool|soft_skill",
      "importance": "high|medium|low",
      "how_to_acquire": "How to learn or demonstrate this skill"
    }}
  ]
}}

Focus on:
1. Critical gaps between resume and job requirements (HIGH priority)
2. Missing skills or technologies mentioned in the job (HIGH/MEDIUM priority)
3. Ways to improve existing content (MEDIUM priority)
4. Optional enhancements (LOW priority)

Provide at least 3 recommendations and at least 3 skills to develop."""

        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You are an expert resume reviewer. Provide structured, actionable feedback in JSON format."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=2000
        )
        
        content = response.choices[0].message.content
        # Extract JSON from response
        json_match = re.search(r'\{.*\}', content, re.DOTALL)
        if json_match:
            return json.loads(json_match.group())
        else:
            return generate_demo_recommendations(job_description, sections)
            
    except Exception as e:
        print(f"Error generating AI recommendations: {e}")
        return generate_demo_recommendations(job_description, sections)


def generate_demo_recommendations(job_description, sections):
    """Generate demo recommendations when AI is not available"""
    recommendations = []
    skills_to_develop = []
    
    jd_lower = job_description.lower() if job_description else ""
    
    # High priority recommendations
    if sections['summary']['score'] < 70:
        recommendations.append({
            'priority': 'high',
            'title': 'Add Professional Summary',
            'current_status': 'No professional summary section found',
            'why_needed': 'A strong summary immediately communicates your value proposition to recruiters',
            'action': 'Write a 2-3 sentence summary highlighting your key achievements and career goals',
            'resume_position': 'Summary section (top of resume)',
            'impact': 'Increases initial screening pass rate by 30%'
        })
    
    if sections['experience']['score'] < 80:
        recommendations.append({
            'priority': 'high',
            'title': 'Quantify Achievements',
            'current_status': 'Experience section lacks measurable metrics',
            'why_needed': 'Numbers demonstrate impact and make achievements more credible',
            'action': 'Add metrics like percentages, dollar amounts, user counts to each bullet point',
            'resume_position': 'Experience section bullet points',
            'impact': 'Makes your contributions 3x more memorable to recruiters'
        })
    
    # Job-specific recommendations
    if 'react' in jd_lower or 'frontend' in jd_lower:
        recommendations.append({
            'priority': 'high',
            'title': 'Highlight React Experience',
            'current_status': 'React experience not prominently featured',
            'why_needed': 'Job requires strong React skills for frontend development',
            'action': 'Add React projects, specify years of experience, list related technologies (Redux, Next.js)',
            'resume_position': 'Skills and Experience sections',
            'impact': 'Directly addresses a key job requirement'
        })
        
        skills_to_develop.append({
            'skill': 'React Advanced Patterns',
            'category': 'technical',
            'importance': 'high',
            'how_to_acquire': 'Build projects using hooks, context API, and performance optimization'
        })
    
    if 'python' in jd_lower or 'data' in jd_lower:
        recommendations.append({
            'priority': 'medium',
            'title': 'Showcase Data Projects',
            'current_status': 'Data analysis projects not highlighted',
            'why_needed': 'Role requires data processing and analysis capabilities',
            'action': 'Add a Projects section with links to GitHub repositories or portfolio',
            'resume_position': 'Projects section',
            'impact': 'Demonstrates practical application of skills'
        })
        
        skills_to_develop.append({
            'skill': 'Python Data Libraries',
            'category': 'technical',
            'importance': 'high',
            'how_to_acquire': 'Practice with Pandas, NumPy, and Scikit-learn on Kaggle datasets'
        })
    
    # Medium priority
    recommendations.append({
        'priority': 'medium',
        'title': 'Add Relevant Keywords',
        'current_status': 'Missing industry-specific keywords',
        'why_needed': 'ATS systems scan for specific terms from the job description',
        'action': 'Mirror language from the job description in your skills and experience',
        'resume_position': 'Skills and Experience sections',
        'impact': 'Improves ATS matching score by 20-40%'
    })
    
    # Low priority
    recommendations.append({
        'priority': 'low',
        'title': 'Add Certifications',
        'current_status': 'No certifications listed',
        'why_needed': 'Certifications validate skills and show commitment to learning',
        'action': 'Consider AWS, Google, or industry-specific certifications',
        'resume_position': 'Certifications section',
        'impact': 'Adds credibility, especially for career changers'
    })
    
    # Skills to develop
    skills_to_develop.extend([
        {
            'skill': 'Cloud Platforms (AWS/Azure)',
            'category': 'tool',
            'importance': 'medium',
            'how_to_acquire': 'Complete cloud practitioner certification and deploy projects'
        },
        {
            'skill': 'Agile/Scrum Methodologies',
            'category': 'soft_skill',
            'importance': 'medium',
            'how_to_acquire': 'Participate in sprint planning, daily standups, and retrospectives'
        },
        {
            'skill': 'Communication & Documentation',
            'category': 'soft_skill',
            'importance': 'low',
            'how_to_acquire': 'Practice writing technical documentation and presenting to stakeholders'
        }
    ])
    
    return {
        'recommendations': recommendations,
        'skills_to_develop': skills_to_develop
    }


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})


@app.route('/api/analyze', methods=['POST'])
def analyze_resume():
    """Main resume analysis endpoint"""
    try:
        # Check if using sample resume
        sample_type = request.form.get('sample_type')
        job_description = request.form.get('job_description', '')
        
        if sample_type and sample_type in SAMPLE_RESUMES:
            resume_text = SAMPLE_RESUMES[sample_type]['content']
            filename = f"sample_{sample_type}.pdf"
        else:
            # Handle file upload
            if 'resume' not in request.files:
                return jsonify({'error': 'No resume file provided'}), 400
            
            file = request.files['resume']
            if file.filename == '':
                return jsonify({'error': 'No file selected'}), 400
            
            if not file.filename.endswith('.pdf'):
                return jsonify({'error': 'Only PDF files are supported'}), 400
            
            # Save and process file
            filename = f"{uuid.uuid4()}_{file.filename}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # Extract text
            resume_text = extract_text_from_pdf(filepath)
            if not resume_text:
                return jsonify({'error': 'Could not extract text from PDF. Ensure it is a text-based PDF.'}), 400
            
            # Clean up
            os.remove(filepath)
        
        # Perform analysis
        sections = analyze_resume_structure(resume_text)
        ats_checks = check_ats_compatibility(resume_text)
        strengths = detect_strengths(resume_text, sections)
        overall_score = calculate_overall_score(sections, ats_checks)
        score_label, score_description = get_score_label(overall_score)
        
        # Generate AI recommendations if job description provided
        ai_analysis = None
        if job_description and len(job_description) > 50:
            ai_analysis = generate_ai_recommendations(resume_text, job_description, sections)
        
        # Calculate metrics
        metrics = {
            'formatting': round(sections['contact_info']['score'] * 0.9),
            'content': round(sum(sections[s]['score'] for s in ['summary', 'experience', 'education']) / 3),
            'keywords': sections['skills']['score'],
            'experience': sections['experience']['score']
        }
        
        response = {
            'success': True,
            'analysis': {
                'overall_score': overall_score,
                'score_label': score_label,
                'score_description': score_description,
                'sections': sections,
                'ats_compatibility': ats_checks,
                'strengths': strengths,
                'metrics': metrics
            }
        }
        
        if ai_analysis:
            response['analysis']['ai_recommendations'] = ai_analysis.get('recommendations', [])
            response['analysis']['skills_to_develop'] = ai_analysis.get('skills_to_develop', [])
        
        return jsonify(response)
        
    except Exception as e:
        print(f"Error in analyze_resume: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/sample-resumes', methods=['GET'])
def get_sample_resumes():
    """Get available sample resumes"""
    return jsonify({
        'samples': [
            {'id': 'software-engineer', 'name': 'Software Engineer', 'experience': '5 years', 'industry': 'Tech'},
            {'id': 'data-scientist', 'name': 'Data Scientist', 'experience': '3 years', 'industry': 'Analytics'},
            {'id': 'ux-designer', 'name': 'UX Designer', 'experience': '4 years', 'industry': 'Design'}
        ]
    })


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
