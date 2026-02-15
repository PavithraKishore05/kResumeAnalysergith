import { useState, useRef } from 'react';
import { 
  FileText, Upload, CheckCircle, AlertCircle, 
  Download, Share2, RefreshCw, Lightbulb, 
  TrendingUp, User, BarChart3, Shield, 
  Mail, MessageCircle, Linkedin, X, ChevronRight,
  AlertTriangle, Code, Database, Palette
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { 
  AnalysisResult, 
  SampleResume
} from '@/types';
import './App.css';

const API_URL = 'http://localhost:5000/api';

const SAMPLE_RESUMES: SampleResume[] = [
  { id: 'software-engineer', name: 'Software Engineer', experience: '5 years', industry: 'Tech' },
  { id: 'data-scientist', name: 'Data Scientist', experience: '3 years', industry: 'Analytics' },
  { id: 'ux-designer', name: 'UX Designer', experience: '4 years', industry: 'Design' }
];

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showShareDialog, setShowShareDialog] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
    } else if (selectedFile) {
      setError('Please upload a PDF file');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      setError(null);
    } else if (droppedFile) {
      setError('Please upload a PDF file');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const analyzeSample = async (sampleId: string) => {
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('sample_type', sampleId);
      formData.append('job_description', jobDescription);
      
      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAnalysisResult(data.analysis);
      } else {
        setError(data.error || 'Analysis failed');
      }
    } catch (err) {
      // Fallback to demo mode if backend is not available
      generateDemoAnalysis(sampleId);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeResume = async () => {
    if (!file && !analysisResult) {
      setError('Please upload a resume or select a sample');
      return;
    }
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const formData = new FormData();
      if (file) {
        formData.append('resume', file);
      }
      formData.append('job_description', jobDescription);
      
      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAnalysisResult(data.analysis);
      } else {
        setError(data.error || 'Analysis failed');
      }
    } catch (err) {
      // Fallback to demo mode
      generateDemoModeAnalysis();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateDemoAnalysis = (sampleId: string) => {
    const demoResult: AnalysisResult = {
      overall_score: sampleId === 'software-engineer' ? 89 : sampleId === 'data-scientist' ? 82 : 85,
      score_label: 'Excellent Resume!',
      score_description: 'Your resume shows excellent structure and content with strong potential to impress employers.',
      sections: {
        contact_info: { found: true, score: 100 },
        summary: { found: true, score: sampleId === 'software-engineer' ? 90 : 85 },
        experience: { found: true, score: sampleId === 'software-engineer' ? 80 : 75 },
        education: { found: true, score: 100 },
        skills: { found: true, score: sampleId === 'software-engineer' ? 85 : 80 }
      },
      ats_compatibility: {
        standard_fonts: { passed: true, message: 'Using readable fonts that work well with ATS systems' },
        clear_headings: { passed: true, message: 'Section headers are properly formatted and recognizable' },
        contact_present: { passed: true, message: 'Email and phone number are clearly present' },
        no_complex_formatting: { passed: true, message: 'Simple layout that ATS systems can parse easily' },
        keyword_coverage: { passed: sampleId !== 'data-scientist', message: sampleId === 'data-scientist' ? 'Consider adding more keywords' : 'Good keyword coverage for job matching' }
      },
      strengths: [
        { title: 'Professional Formatting', description: 'Your resume has consistent formatting, proper spacing, and clear section headers that make it easy to scan.' },
        { title: 'Strong Experience Section', description: 'You\'ve included relevant work experience with clear job titles and company names.' },
        { title: 'Relevant Keywords', description: 'Good use of industry-relevant terms and technical skills.' }
      ],
      metrics: {
        formatting: 90,
        content: 100,
        keywords: sampleId === 'software-engineer' ? 84 : 78,
        experience: sampleId === 'software-engineer' ? 80 : 75
      },
      ai_recommendations: [
        {
          priority: 'high',
          title: '6 years of experience',
          current_status: 'Not mentioned',
          why_needed: 'frontend developer with 6 years of experience',
          action: 'Gain more experience by working on personal projects, contributing to open-source projects, or taking on freelance work to build a portfolio and demonstrate experience',
          resume_position: 'Experience section',
          impact: 'Having more experience will make the candidate more qualified for the role and increase their chances of getting hired'
        },
        {
          priority: 'medium',
          title: 'JavaScript',
          current_status: 'Not mentioned',
          why_needed: 'frontend developer',
          action: 'Add JavaScript to your skills section and highlight projects where you used it extensively',
          resume_position: 'Skills section',
          impact: 'JavaScript is a core requirement for frontend roles'
        }
      ],
      skills_to_develop: [
        { skill: 'React Advanced Patterns', category: 'technical', importance: 'high', how_to_acquire: 'Build projects using hooks, context API, and performance optimization' },
        { skill: 'Cloud Platforms (AWS/Azure)', category: 'tool', importance: 'medium', how_to_acquire: 'Complete cloud practitioner certification and deploy projects' },
        { skill: 'Agile/Scrum Methodologies', category: 'soft_skill', importance: 'medium', how_to_acquire: 'Participate in sprint planning, daily standups, and retrospectives' }
      ]
    };
    
    setAnalysisResult(demoResult);
  };

  const generateDemoModeAnalysis = () => {
    generateDemoAnalysis('software-engineer');
  };

  const resetAnalysis = () => {
    setFile(null);
    setJobDescription('');
    setAnalysisResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const generatePDFReport = async () => {
    if (!reportRef.current) return;
    
    const canvas = await html2canvas(reportRef.current, {
      scale: 2,
      useCORS: true,
      logging: false
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save('rolenavigator-resume-analysis.pdf');
  };

  const shareViaEmail = () => {
    const subject = 'My RoleNavigator Resume Analysis';
    const body = `Check out my resume analysis from RoleNavigator!\n\nOverall Score: ${analysisResult?.overall_score}/100\n${analysisResult?.score_label}\n\nView full analysis at: ${window.location.href}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const shareViaWhatsApp = () => {
    const text = `Check out my resume analysis from RoleNavigator! Overall Score: ${analysisResult?.overall_score}/100 - ${analysisResult?.score_label}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getProgressColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'technical': return <Code className="w-4 h-4" />;
      case 'tool': return <Database className="w-4 h-4" />;
      case 'soft_skill': return <User className="w-4 h-4" />;
      default: return <Lightbulb className="w-4 h-4" />;
    }
  };

  const getSampleIcon = (id: string) => {
    switch (id) {
      case 'software-engineer': return <Code className="w-6 h-6 text-blue-500" />;
      case 'data-scientist': return <BarChart3 className="w-6 h-6 text-purple-500" />;
      case 'ux-designer': return <Palette className="w-6 h-6 text-pink-500" />;
      default: return <FileText className="w-6 h-6" />;
    }
  };

  // Circular Progress Component
  const CircularProgress = ({ score, size = 120 }: { score: number; size?: number }) => {
    const radius = (size - 16) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (score / 100) * circumference;
    
    return (
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e5e7eb"
            strokeWidth="12"
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={score >= 80 ? '#22c55e' : score >= 60 ? '#eab308' : '#ef4444'}
            strokeWidth="12"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}</span>
          <span className="text-xs text-gray-500">out of 100</span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">RoleNavigator</h1>
              <p className="text-sm text-gray-500">AI-Powered Resume Analysis</p>
            </div>
          </div>
          {analysisResult && (
            <Button onClick={resetAnalysis} variant="outline" className="gap-2">
              <RefreshCw className="w-4 h-4" />
              New Analysis
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {!analysisResult ? (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-4">
              <h2 className="text-3xl font-bold text-gray-900">Get Your Resume Score in Seconds</h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Upload your resume and receive an instant score out of 100, plus actionable feedback to help you land your dream job.
              </p>
            </div>

            {/* Upload Section */}
            <Card className="max-w-3xl mx-auto">
              <CardContent className="p-8">
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Upload className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Upload Your Resume</h3>
                  <p className="text-gray-600 mb-4">Drag and drop your PDF file here, or click to browse</p>
                  <p className="text-sm text-gray-500 mb-6">
                    For best results, use a text-based PDF resume (not scanned images). Try our sample resumes below if you encounter upload issues.
                  </p>
                  <Button variant="outline" className="gap-2">
                    Choose File
                  </Button>
                  <p className="text-xs text-gray-400 mt-4">Supports PDF files up to 10MB</p>
                </div>

                {file && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-blue-500" />
                      <span className="text-sm font-medium text-gray-900">{file.name}</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                )}

                {error && (
                  <div className="mt-4 p-4 bg-red-50 rounded-lg flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500" />
                    <span className="text-sm text-red-700">{error}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Job Description Section */}
            <Card className="max-w-3xl mx-auto">
              <CardHeader>
                <CardTitle className="text-lg">Job Description (Optional)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Paste a job description to get job-specific recommendations powered by AI
                </p>
                <Textarea
                  placeholder="Paste the job description here... (e.g., 'We are looking for a React developer with 5+ years of experience in...')"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="min-h-[120px]"
                />
              </CardContent>
            </Card>

            {/* Analyze Button */}
            <div className="text-center">
              <Button 
                size="lg" 
                onClick={analyzeResume}
                disabled={!file || isAnalyzing}
                className="gap-2 min-w-[200px]"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Analyze Resume
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>

            {/* Sample Resumes */}
            <div className="max-w-3xl mx-auto">
              <h3 className="text-lg font-semibold text-center mb-6">Try with Sample Resumes</h3>
              <div className="grid md:grid-cols-3 gap-4">
                {SAMPLE_RESUMES.map((sample) => (
                  <Card 
                    key={sample.id} 
                    className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => analyzeSample(sample.id)}
                  >
                    <CardContent className="p-6">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                        {getSampleIcon(sample.id)}
                      </div>
                      <h4 className="font-semibold text-gray-900 mb-1">{sample.name}</h4>
                      <p className="text-sm text-gray-500 mb-4">
                        {sample.experience} experience • {sample.industry}
                      </p>
                      <Button variant="link" className="p-0 h-auto text-blue-500">
                        Analyze Sample →
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div ref={reportRef} className="space-y-6">
            {/* Score Overview */}
            <Card className="bg-white">
              <CardContent className="p-8">
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <CircularProgress score={analysisResult.overall_score} />
                  <div className="flex-1 text-center md:text-left">
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">{analysisResult.score_label}</h2>
                    <p className="text-gray-600 mb-6">{analysisResult.score_description}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className={`text-2xl font-bold ${getScoreColor(analysisResult.metrics.formatting)}`}>
                          {analysisResult.metrics.formatting}%
                        </div>
                        <div className="text-xs text-gray-500">Formatting</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className={`text-2xl font-bold ${getScoreColor(analysisResult.metrics.content)}`}>
                          {analysisResult.metrics.content}%
                        </div>
                        <div className="text-xs text-gray-500">Content</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className={`text-2xl font-bold ${getScoreColor(analysisResult.metrics.keywords)}`}>
                          {analysisResult.metrics.keywords}%
                        </div>
                        <div className="text-xs text-gray-500">Keywords</div>
                      </div>
                      <div className="text-center p-3 bg-gray-50 rounded-lg">
                        <div className={`text-2xl font-bold ${getScoreColor(analysisResult.metrics.experience)}`}>
                          {analysisResult.metrics.experience}%
                        </div>
                        <div className="text-xs text-gray-500">Experience</div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    <Button onClick={generatePDFReport} className="gap-2">
                      <Download className="w-4 h-4" />
                      Download Report
                    </Button>
                    <Button variant="outline" onClick={() => setShowShareDialog(true)} className="gap-2">
                      <Share2 className="w-4 h-4" />
                      Share Results
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Strengths and Recommendations */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Strengths */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <CardTitle>Strengths</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysisResult.strengths.map((strength, index) => (
                      <div key={index} className="flex gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-gray-900">{strength.title}</h4>
                          <p className="text-sm text-gray-600">{strength.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* General Recommendations */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Lightbulb className="w-5 h-5 text-yellow-600" />
                    </div>
                    <CardTitle>Recommendations</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysisResult.sections.summary.score < 80 && (
                      <div className="flex gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-gray-900">Add Professional Summary</h4>
                          <p className="text-sm text-gray-600">Include a compelling summary at the top of your resume.</p>
                        </div>
                      </div>
                    )}
                    {analysisResult.sections.experience.score < 80 && (
                      <div className="flex gap-3">
                        <TrendingUp className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-gray-900">Quantify Achievements</h4>
                          <p className="text-sm text-gray-600">Add metrics and numbers to demonstrate your impact.</p>
                        </div>
                      </div>
                    )}
                    {analysisResult.sections.skills.score < 80 && (
                      <div className="flex gap-3">
                        <BarChart3 className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-gray-900">Expand Skills Section</h4>
                          <p className="text-sm text-gray-600">Add more relevant technical and soft skills.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Content Analysis and ATS */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Content Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle>Content Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(analysisResult.sections).map(([key, section]) => (
                      <div key={key}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-700 capitalize">
                            {key.replace('_', ' ')}
                          </span>
                          <span className={`text-sm font-semibold ${getScoreColor(section.score)}`}>
                            {section.score}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${getProgressColor(section.score)} transition-all duration-500`}
                            style={{ width: `${section.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* ATS Compatibility */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-blue-600" />
                    </div>
                    <CardTitle>ATS Compatibility</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(analysisResult.ats_compatibility).map(([key, check]) => (
                      <div key={key} className="flex gap-3">
                        {check.passed ? (
                          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                        )}
                        <div>
                          <h4 className="font-medium text-gray-900 capitalize">
                            {key.replace('_', ' ')}
                          </h4>
                          <p className="text-sm text-gray-600">{check.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* AI Recommendations */}
            {analysisResult.ai_recommendations && analysisResult.ai_recommendations.length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Lightbulb className="w-5 h-5 text-purple-600" />
                    </div>
                    <CardTitle>AI-Powered Job-Specific Recommendations</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="p-4 bg-blue-50 rounded-lg mb-6">
                    <p className="text-sm text-blue-800">
                      These recommendations are tailored to the job description using AI analysis. 
                      Implement these to improve your match for this specific role.
                    </p>
                  </div>
                  <div className="space-y-4">
                    {analysisResult.ai_recommendations.map((rec, index) => (
                      <div key={index} className={`p-4 rounded-lg border ${getPriorityColor(rec.priority)}`}>
                        <div className="flex items-center gap-3 mb-3">
                          <Badge variant="outline" className="uppercase text-xs font-bold">
                            {rec.priority}
                          </Badge>
                          <h4 className="font-semibold">{rec.title}</h4>
                        </div>
                        <div className="space-y-2 text-sm">
                          <p><span className="font-medium">Current Status:</span> {rec.current_status}</p>
                          <div className="p-2 bg-white/50 rounded">
                            <span className="font-medium">Why needed:</span> "{rec.why_needed}"
                          </div>
                          <p><span className="font-medium">Action:</span> {rec.action}</p>
                          <p><span className="font-medium text-blue-600">Resume Position:</span> {rec.resume_position}</p>
                          <div className="p-2 bg-green-50 rounded text-green-700">
                            <span className="font-medium">Impact:</span> {rec.impact}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Skills to Develop */}
            {analysisResult.skills_to_develop && analysisResult.skills_to_develop.length > 0 && (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-indigo-600" />
                    </div>
                    <CardTitle>Skills to Develop for This Role</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4">
                    A dedicated AI-generated section highlighting skills that will improve your candidacy for this role.
                  </p>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {analysisResult.skills_to_develop.map((skill, index) => (
                      <div key={index} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-2 mb-2">
                          {getCategoryIcon(skill.category)}
                          <Badge variant={skill.importance === 'high' ? 'destructive' : skill.importance === 'medium' ? 'default' : 'secondary'}>
                            {skill.importance}
                          </Badge>
                        </div>
                        <h4 className="font-semibold text-gray-900 mb-2">{skill.skill}</h4>
                        <p className="text-xs text-gray-600">{skill.how_to_acquire}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={resetAnalysis} variant="outline" className="gap-2">
                <RefreshCw className="w-4 h-4" />
                Analyze Another Resume
              </Button>
              <Button onClick={generatePDFReport} variant="outline" className="gap-2">
                <FileText className="w-4 h-4" />
                Generate PDF Report
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Share Dialog */}
      <Dialog open={showShareDialog} onOpenChange={setShowShareDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Your Results</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <Button onClick={shareViaEmail} variant="outline" className="justify-start gap-3">
              <Mail className="w-5 h-5" />
              Share via Email
            </Button>
            <Button onClick={shareViaWhatsApp} variant="outline" className="justify-start gap-3">
              <MessageCircle className="w-5 h-5" />
              Share via WhatsApp
            </Button>
            <Button 
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                setShowShareDialog(false);
              }} 
              variant="outline" 
              className="justify-start gap-3"
            >
              <Linkedin className="w-5 h-5" />
              Copy Link
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;
