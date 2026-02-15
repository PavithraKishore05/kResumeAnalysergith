export interface SectionAnalysis {
  found: boolean;
  score: number;
}

export interface Sections {
  contact_info: SectionAnalysis;
  summary: SectionAnalysis;
  experience: SectionAnalysis;
  education: SectionAnalysis;
  skills: SectionAnalysis;
}

export interface ATSCheck {
  passed: boolean;
  message: string;
}

export interface ATSCompatibility {
  standard_fonts: ATSCheck;
  clear_headings: ATSCheck;
  contact_present: ATSCheck;
  no_complex_formatting: ATSCheck;
  keyword_coverage: ATSCheck;
}

export interface Strength {
  title: string;
  description: string;
}

export interface Metrics {
  formatting: number;
  content: number;
  keywords: number;
  experience: number;
}

export interface AIRecommendation {
  priority: 'high' | 'medium' | 'low';
  title: string;
  current_status: string;
  why_needed: string;
  action: string;
  resume_position: string;
  impact: string;
}

export interface SkillToDevelop {
  skill: string;
  category: 'technical' | 'tool' | 'soft_skill';
  importance: 'high' | 'medium' | 'low';
  how_to_acquire: string;
}

export interface AnalysisResult {
  overall_score: number;
  score_label: string;
  score_description: string;
  sections: Sections;
  ats_compatibility: ATSCompatibility;
  strengths: Strength[];
  metrics: Metrics;
  ai_recommendations?: AIRecommendation[];
  skills_to_develop?: SkillToDevelop[];
}

export interface SampleResume {
  id: string;
  name: string;
  experience: string;
  industry: string;
}

export interface AnalysisResponse {
  success: boolean;
  analysis: AnalysisResult;
  error?: string;
}
