import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Timeline from '../components/Timeline';
import Button from '../components/Button';
import Loader from '../components/Loader';
import Progress from '../components/Progress';
import CircularProgress from '../components/CircularProgress';
import api from '../services/api';
import { safeParseArray } from '../utils/safeParse';
import ErrorBoundary from '../components/ErrorBoundary';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import {
  FileText,
  Briefcase,
  Cpu,
  Upload,
  FileCheck,
  Zap,
  Play,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Award,
  BookOpen,
  FolderKanban,
  BadgeAlert,
  HelpCircle,
  Activity,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Assessment = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // State Variables
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [jobRoles, setJobRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedRoleDetails, setSelectedRoleDetails] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [stageProgressStatus, setStageProgressStatus] = useState('idle'); // idle, processing, done
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const generateReport = async () => {
    setReportLoading(true);
    try {
      const res = await api.post('/assessment/evaluation/generate');
      setReportData(res.data.report);
    } catch (err) {
      showToast('Failed to compile final evaluation report.', 'error');
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (activeSession && activeSession.current_stage === 7) {
      generateReport();
    }
  }, [activeSession]);

  const fetchSessionAndRoles = async () => {
    try {
      // 1. Fetch current assessment session
      const sessionRes = await api.get('/assessment/session');
      setActiveSession(sessionRes.data.session);
      
      // 2. Fetch predefined job descriptions from database
      const rolesRes = await api.get('/assessment/job-description');
      setJobRoles(rolesRes.data);

      if (sessionRes.data.session) {
        const currentRole = sessionRes.data.session.job_role;
        if (currentRole) {
          setSelectedRole(currentRole);
          const jd = rolesRes.data.find(r => r.title === currentRole);
          setSelectedRoleDetails(jd);
        }

        // If currently in Stage 3 or later, fetch existing analysis if available
        if (sessionRes.data.session.current_stage >= 3 || sessionRes.data.session.status === 'failed') {
          const analysisRes = await api.get('/assessment/resume-analysis');
          if (analysisRes.data.ats_result) {
            setAnalysisResult(analysisRes.data);
          }
        }
      }
    } catch (err) {
      showToast('Failed to load assessment pipeline data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndRoles();
  }, []);

  const handleStartSession = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/assessment/start');
      setActiveSession(res.data.session);
      setSelectedRole('');
      setSelectedRoleDetails(null);
      setAnalysisResult(null);
      showToast('Recruitment assessment started!', 'success');
    } catch (err) {
      showToast('Failed to start assessment.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Drag and Drop validation handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file) => {
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (ext !== '.pdf' && ext !== '.docx') {
      showToast('Unsupported format. Please upload a PDF or DOCX file.', 'warning');
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      showToast('File size exceeds the 10 MB limit.', 'warning');
      return;
    }

    setResumeFile(file);
    showToast(`File "${file.name}" selected!`, 'success');
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      showToast('Please select a resume file first.', 'warning');
      return;
    }

    setActionLoading(true);
    setStageProgressStatus('processing');
    
    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);

      const res = await api.post('/assessment/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setActiveSession(res.data.session);
      setStageProgressStatus('done');
      showToast('Resume uploaded and validated successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to upload resume.', 'error');
      setStageProgressStatus('idle');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRoleSelect = (roleName) => {
    setSelectedRole(roleName);
    const jd = jobRoles.find(r => r.title === roleName);
    setSelectedRoleDetails(jd);
  };

  const handleConfirmRole = async () => {
    if (!selectedRole) {
      showToast('Please select a target job role.', 'warning');
      return;
    }

    setActionLoading(true);
    try {
      const res = await api.post('/assessment/select-role', { job_role: selectedRole });
      setActiveSession(res.data.session);
      showToast(`Job role confirmed: ${selectedRole}`, 'success');
    } catch (err) {
      showToast('Failed to select job role.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const triggerResumeAnalysis = async () => {
    setActionLoading(true);
    setStageProgressStatus('processing');

    try {
      await api.post('/assessment/analyze-resume');
      
      // Fetch fresh analysis results
      const analysisRes = await api.get('/assessment/resume-analysis');
      setAnalysisResult(analysisRes.data);
      
      // Fetch updated session
      const sessionRes = await api.get('/assessment/session');
      setActiveSession(sessionRes.data.session);
      
      setStageProgressStatus('idle');
      
      const score = analysisRes.data.ats_result.overall_ats_score;
      if (score >= 50.0) {
        showToast(`Resume Screening Cleared! ATS Score: ${score}%`, 'success');
      } else {
        showToast(`Screening Failed. ATS Score: ${score}%`, 'error');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error occurred during parsing.', 'error');
      setStageProgressStatus('idle');
    } finally {
      setActionLoading(false);
    }
  };

  const proceedToAptitude = async () => {
    setActionLoading(true);
    try {
      // Advance active stage in session (updates session from stage 3 to stage 4)
      const res = await api.post('/assessment/advance');
      setActiveSession(res.data.session);
      showToast('Advancing to Stage 4: Aptitude Round.', 'info');
    } catch (err) {
      showToast('Failed to advance stage.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartNewAssessment = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/assessment/start');
      setActiveSession(res.data.session);
      setAnalysisResult(null);
      setResumeFile(null);
      setSelectedRole('');
      setSelectedRoleDetails(null);
      showToast('New assessment attempt initialized.', 'success');
    } catch (err) {
      showToast('Failed to start a new assessment attempt.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetryRound = async (roundName) => {
    setActionLoading(true);
    try {
      const res = await api.post('/assessment/retry', { round_name: roundName });
      setActiveSession(res.data.session);
      setAnalysisResult(null);
      await fetchSessionAndRoles();
      showToast(res.data.message || `Round ${roundName} reset successfully.`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reset round.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const downloadATSReport = async () => {
    try {
      const response = await api.get('/assessment/evaluation/pdf', {
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `ATS_Report_Attempt_${activeSession.attempt_number || 1}.pdf`;
      link.click();
      showToast('ATS Report download started.', 'success');
    } catch (err) {
      showToast('Failed to download report.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  // Initial Assessment setup (not started yet)
  if (!activeSession) {
    return (
      <div className="max-w-xl mx-auto space-y-6 pt-8">
        <GlassCard className="text-center space-y-6" hover={false}>
          <div className="w-16 h-16 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
            <Zap className="w-8 h-8 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Recruitment Assessment</h2>
            <p className="text-sm text-gray-400 max-w-sm mx-auto leading-relaxed">
              Begin your professional candidate vetting process. You will be evaluated against target job descriptions using our ATS engine.
            </p>
          </div>
          <Button
            onClick={handleStartSession}
            loading={actionLoading}
            variant="primary"
            className="w-full py-3"
          >
            Begin Recruitment Assessment
          </Button>
        </GlassCard>
      </div>
    );
  }

  const renderActiveStageContent = () => {
    const current = activeSession.current_stage;
    const isFailed = activeSession.status === 'failed';

    // If candidate failed the assessment pipeline
    if (isFailed) {
      if (current === 3 && analysisResult) {
        const { ats_result, skill_gap } = analysisResult;
        
        const chartData = [
          { subject: 'Skills', A: ats_result.skill_match_score, fullMark: 100 },
          { subject: 'Experience', A: ats_result.experience_match_score, fullMark: 100 },
          { subject: 'Keywords', A: ats_result.keyword_match_score, fullMark: 100 },
          { subject: 'Projects', A: ats_result.project_relevance_score, fullMark: 100 },
          { subject: 'Education', A: ats_result.education_match_score, fullMark: 100 },
          { subject: 'Certificates', A: ats_result.certification_match_score, fullMark: 100 },
        ];

        return (
          <div className="space-y-6 max-w-3xl mx-auto text-left">
            {/* Rejection Alert */}
            <GlassCard className="border-rose-500/20 bg-rose-950/10 text-center space-y-4 p-6" hover={false}>
              <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">Attempt {activeSession.attempt_number || 1} &bull; Resume Screening</span>
                <h3 className="text-xl font-black text-white">ATS Score: {ats_result.overall_ats_score}% (Failed)</h3>
              </div>
              <p className="text-xs text-gray-300 max-w-xl mx-auto leading-relaxed">
                Unfortunately, your resume did not meet the minimum scoring threshold of 50% for the {activeSession.job_role} role. You can review the details below, download your report, or start a new assessment attempt with an improved resume.
              </p>
              <div className="flex flex-wrap gap-3 justify-center pt-2 border-t border-white/5">
                <Button
                  onClick={handleStartNewAssessment}
                  variant="primary"
                  className="text-xs py-2 px-4 bg-purple-600 hover:bg-purple-700 flex items-center gap-1.5"
                  loading={actionLoading}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Start New Attempt
                </Button>
                <Button
                  onClick={downloadATSReport}
                  variant="outline"
                  className="text-xs py-2 px-4 border-white/10 hover:bg-white/5 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-400" />
                  Download Report
                </Button>
                <Button
                  onClick={() => navigate('/history')}
                  variant="outline"
                  className="text-xs py-2 px-4 border-white/10 hover:bg-white/5 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                  View History
                </Button>
              </div>
            </GlassCard>

            {/* Chart & Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <GlassCard hover={false} className="flex flex-col justify-center items-center h-80">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 self-start">ATS Performance Gap</h4>
                <ResponsiveContainer width="100%" height="85%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                    <PolarGrid stroke="rgba(255,255,255,0.05)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#4b5563', fontSize: 8 }} />
                    <Radar name="Candidate" dataKey="A" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </GlassCard>

              <GlassCard hover={false} className="space-y-4 h-80 overflow-y-auto">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">AI Evaluation Feedback</h4>
                <p className="text-xs text-gray-400 leading-relaxed bg-white/2 p-3.5 rounded-xl border border-white/5">
                  {ats_result.summary}
                </p>
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold text-rose-400 uppercase tracking-widest">Identified Weaknesses</h5>
                  <ul className="text-xs text-gray-400 space-y-1.5 list-disc pl-4">
                    {safeParseArray(ats_result.weaknesses).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </GlassCard>
            </div>

            {/* Recommends Panel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <GlassCard hover={false} className="space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <BadgeAlert className="w-4 h-4 text-rose-400" />
                  Missing Core Skills
                </h4>
                <div className="flex flex-wrap gap-2">
                  {skill_gap?.missing_skills?.length === 0 ? (
                    <span className="text-xs text-gray-500">None</span>
                  ) : (
                    skill_gap.missing_skills.map((skill, i) => (
                      <span key={i} className="text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2.5 py-1 rounded-full font-medium">
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </GlassCard>

              <GlassCard hover={false} className="space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Actionable Improvement Steps</h4>
                <ul className="text-xs text-gray-400 space-y-2 list-disc pl-4">
                  {safeParseArray(ats_result.suggestions).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </GlassCard>
            </div>
          </div>
        );
      } else {
        // Aptitude, Technical, or Behavioral failure
        const roundTitle = current === 4 ? "Aptitude Round" : (current === 5 ? "Technical Interview" : "Behavioral Interview");
        const roundSlug = current === 4 ? "aptitude" : (current === 5 ? "technical" : "behavioral");
        return (
          <div className="space-y-6 max-w-md mx-auto py-8 text-center">
            <div className="w-14 h-14 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center justify-center mx-auto text-rose-400">
              <XCircle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">Attempt {activeSession.attempt_number || 1} &bull; {roundTitle}</span>
              <h3 className="text-lg font-bold text-white">{roundTitle} Failed</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Unfortunately, your score did not meet the requirements to advance further. You can choose to retry this round, start a new assessment attempt, or view your history.
              </p>
            </div>
            <div className="flex flex-col gap-3 pt-4">
              <Button
                onClick={() => handleRetryRound(roundSlug)}
                variant="primary"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center gap-1.5"
                loading={actionLoading}
              >
                <RotateCcw className="w-4 h-4" />
                Retry {roundTitle}
              </Button>
              <Button
                onClick={handleStartNewAssessment}
                variant="outline"
                className="w-full py-2.5 border-white/10 hover:bg-white/5"
                loading={actionLoading}
              >
                Start New Assessment Attempt
              </Button>
              <Button
                onClick={() => navigate('/history')}
                variant="outline"
                className="w-full py-2.5 border-white/10 hover:bg-white/5"
              >
                View Assessment History
              </Button>
            </div>
          </div>
        );
      }
    }

    switch (current) {
      case 1:
        return (
          <form onSubmit={handleResumeUpload} className="space-y-6 w-full max-w-md mx-auto">
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-white">Upload Your Resume</h3>
              <p className="text-xs text-gray-400">Drag & drop or select from local files. Maximum size: 10 MB.</p>
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border border-dashed rounded-2xl p-8 flex flex-col items-center justify-center hover:bg-white/2 transition-all relative cursor-pointer group min-h-[180px] ${
                isDragOver ? 'border-purple-500 bg-purple-500/5' : 'border-white/10 bg-slate-900/10'
              }`}
            >
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Upload className="w-10 h-10 text-gray-500 group-hover:text-purple-400 transition-colors mb-4" />
              {resumeFile ? (
                <div className="flex items-center gap-2 text-purple-300 font-semibold text-sm">
                  <FileCheck className="w-4.5 h-4.5 text-emerald-400" />
                  {resumeFile.name}
                  <span className="text-[10px] text-gray-500">
                    ({(resumeFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
              ) : (
                <div className="text-center">
                  <span className="text-sm font-semibold text-gray-300 block">Drag & drop resume here</span>
                  <span className="text-xs text-gray-500 block mt-1">Supports PDF & DOCX formats</span>
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3"
              loading={actionLoading}
              disabled={!resumeFile}
            >
              Save and Validate Resume
            </Button>
          </form>
        );

      case 2:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
            
            {/* Roles List */}
            <div className="space-y-4">
              <div className="text-left space-y-1">
                <h3 className="text-base font-bold text-white">Target Job Role</h3>
                <p className="text-xs text-gray-400">Select the target application role to view system requirements.</p>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {jobRoles.map((role) => (
                  <div
                    key={role.id}
                    onClick={() => handleRoleSelect(role.title)}
                    className={`p-3 rounded-xl border text-sm font-semibold text-left cursor-pointer transition-all ${
                      selectedRole === role.title
                        ? 'border-purple-500/40 bg-purple-500/5 text-purple-300'
                        : 'border-white/5 bg-slate-900/30 text-gray-400 hover:text-white'
                    }`}
                  >
                    {role.title}
                  </div>
                ))}
              </div>

              <Button
                onClick={handleConfirmRole}
                variant="primary"
                className="w-full py-2.5"
                loading={actionLoading}
                disabled={!selectedRole}
              >
                Confirm Job Role Selection
              </Button>
            </div>

            {/* Role Details Panel */}
            <div>
              {selectedRoleDetails ? (
                <GlassCard hover={false} className="h-full space-y-4 p-5 max-h-[460px] overflow-y-auto text-left border-white/5">
                  <div>
                    <h3 className="font-bold text-white text-base">{selectedRoleDetails.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">Required Experience: {selectedRoleDetails.experience_years}+ years</p>
                  </div>
                  
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Required Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRoleDetails.required_skills.map((s, i) => (
                        <span key={i} className="text-[10px] bg-white/5 border border-white/10 px-2 py-0.5 rounded-full text-gray-300 font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Preferred Skills</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedRoleDetails.preferred_skills.map((s, i) => (
                        <span key={i} className="text-[10px] bg-purple-500/10 border border-purple-500/10 px-2 py-0.5 rounded-full text-purple-300 font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Core Responsibilities</h4>
                    <ul className="text-xs text-gray-400 space-y-1 list-disc pl-4">
                      {selectedRoleDetails.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </GlassCard>
              ) : (
                <div className="h-full border border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center text-gray-500 p-8 min-h-[300px]">
                  <Briefcase className="w-8 h-8 mb-2" />
                  <p className="text-xs">Select a job role from the list to preview required skills and experience schemas.</p>
                </div>
              )}
            </div>

          </div>
        );

      case 3:
        if (!analysisResult) {
          return (
            <div className="text-center space-y-6 py-8 w-full max-w-md mx-auto">
              <div className="w-16 h-16 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400 animate-pulse">
                <Cpu className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white">AI Resume Screening</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Trigger the parsing and Applicant Tracking System (ATS) matching algorithm for <strong className="text-white">{selectedRole}</strong>.
                </p>
              </div>
              <Button
                onClick={triggerResumeAnalysis}
                variant="primary"
                className="w-full py-3"
                loading={actionLoading}
              >
                Launch ATS Parser & Engine
              </Button>
            </div>
          );
        }

        // Render screening results (Radar charts, score gages, and dynamic skill chips)
        const { ats_result, skill_gap } = analysisResult;
        
        const radarData = [
          { subject: 'Skills', A: ats_result.skill_match_score, fullMark: 100 },
          { subject: 'Experience', A: ats_result.experience_match_score, fullMark: 100 },
          { subject: 'Keywords', A: ats_result.keyword_match_score, fullMark: 100 },
          { subject: 'Projects', A: ats_result.project_relevance_score, fullMark: 100 },
          { subject: 'Education', A: ats_result.education_match_score, fullMark: 100 },
          { subject: 'Certificates', A: ats_result.certification_match_score, fullMark: 100 },
        ];

        return (
          <div className="space-y-6 w-full text-left">
            
            {/* Qualified Header Banner */}
            <GlassCard className="border-emerald-500/20 bg-emerald-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
              <CheckCircle className="w-10 h-10 text-emerald-400 flex-shrink-0" />
              <div className="space-y-1">
                <h3 className="font-bold text-white text-base">ATS Score: {ats_result.overall_ats_score}% (Passed)</h3>
                <p className="text-xs text-gray-400">
                  Congratulations! Your resume successfully met the minimum scoring threshold of 50%. Stage 4: Aptitude Round has been unlocked.
                </p>
              </div>
              <Button
                onClick={proceedToAptitude}
                variant="primary"
                className="ml-auto text-xs py-2 px-4 flex items-center gap-1.5 shrink-0"
              >
                Proceed to Aptitude Round
                <ArrowRight className="w-4 h-4" />
              </Button>
            </GlassCard>

            {/* Performance Visualizer Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Radar Chart */}
              <GlassCard hover={false} className="flex flex-col justify-center items-center h-80 border-white/5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 self-start">ATS Alignment Profile</h4>
                <ResponsiveContainer width="100%" height="85%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="rgba(255,255,255,0.05)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#4b5563', fontSize: 8 }} />
                    <Radar name="Candidate" dataKey="A" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </GlassCard>

              {/* Score Breakdown Bars */}
              <GlassCard hover={false} className="space-y-4 h-80 overflow-y-auto border-white/5 p-5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Dimension Analysis</h4>
                
                {[
                  { name: 'Technical Skills Match', val: ats_result.skill_match_score, color: 'bg-purple-500' },
                  { name: 'Keyword Frequency', val: ats_result.keyword_match_score, color: 'bg-indigo-500' },
                  { name: 'Experience Adequacy', val: ats_result.experience_match_score, color: 'bg-emerald-500' },
                  { name: 'Project Quality Index', val: ats_result.project_quality_score, color: 'bg-teal-500' },
                  { name: 'Education Fit', val: ats_result.education_match_score, color: 'bg-blue-500' }
                ].map((dim, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-300">{dim.name}</span>
                      <span className="text-white">{dim.val}%</span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                      <div className={`h-full ${dim.color}`} style={{ width: `${dim.val}%` }} />
                    </div>
                  </div>
                ))}
              </GlassCard>

            </div>

            {/* AI Summary and Gap Panels */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Summary */}
              <GlassCard hover={false} className="md:col-span-2 space-y-4 border-white/5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">AI Executive Summary</h4>
                <p className="text-xs text-gray-400 leading-relaxed bg-white/2 p-4 rounded-xl border border-white/5">
                  {ats_result.summary}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Candidate Strengths</h5>
                    <ul className="text-[11px] text-gray-400 space-y-1 list-disc pl-4">
                      {safeParseArray(ats_result.strengths).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Development Suggestions</h5>
                    <ul className="text-[11px] text-gray-400 space-y-1 list-disc pl-4">
                      {safeParseArray(ats_result.suggestions).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </GlassCard>

              {/* Skill gaps */}
              <GlassCard hover={false} className="space-y-4 border-white/5">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Skill Gap Analysis</h4>
                
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block mb-1.5">Matched Skills</span>
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                      {skill_gap?.matched_skills?.map((s, i) => (
                        <span key={i} className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest block mb-1.5">Missing Required</span>
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                      {skill_gap?.missing_skills?.map((s, i) => (
                        <span key={i} className="text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest block mb-1.5">Recommended Additions</span>
                    <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto">
                      {skill_gap?.recommended_skills?.map((s, i) => (
                        <span key={i} className="text-[9px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-medium">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </GlassCard>

            </div>

          </div>
        );

      case 4:
        return (
          <div className="space-y-6 text-center w-full max-w-md mx-auto py-6">
            <div className="w-14 h-14 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400">
              <Award className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Stage 4: Aptitude Round</h3>
              <p className="text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
                Congratulations on passing the resume screening! The Aptitude round is now unlocked. This will evaluate logical, analytical, and problem-solving capacities.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-white/5 bg-slate-900/40 text-left space-y-2 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider">Aptitude Guidelines</h4>
              <ul className="text-gray-400 space-y-1 list-disc pl-4">
                <li>Duration: 45 minutes</li>
                <li>Questions: 50 Multiple Choice Questions</li>
                <li>Passing Score: 60%</li>
                <li>Proctoring: Active Camera & Mic monitoring is required</li>
              </ul>
            </div>

            <Button
              onClick={() => navigate('/aptitude-assessment')}
              variant="primary"
              className="w-full py-3"
            >
              Start Aptitude Assessment
            </Button>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 text-center w-full max-w-md mx-auto py-6">
            <div className="w-14 h-14 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400 animate-pulse">
              <Cpu className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Stage 5: AI Technical Interview</h3>
              <p className="text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
                Congratulations on passing the Aptitude Round! You are now eligible to take the dynamic AI Technical Interview. This round will test core domain knowledge, coding ability, and engineering design.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-white/5 bg-slate-900/40 text-left space-y-2 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider">Interview Guidelines</h4>
              <ul className="text-gray-400 space-y-1 list-disc pl-4">
                <li>Type: Conversational Voice Interview</li>
                <li>Length: 7 Technical & Coding Questions</li>
                <li>Hardware Requirement: Active Camera & Mic</li>
                <li>Real-time Speech Recognition Transcripts are enabled</li>
              </ul>
            </div>

            <Button
              onClick={() => navigate('/technical-interview')}
              variant="primary"
              className="w-full py-3"
            >
              Start Technical Interview
            </Button>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6 text-center w-full max-w-md mx-auto py-6">
            <div className="w-14 h-14 bg-purple-500/10 border border-purple-500/20 rounded-2xl flex items-center justify-center mx-auto text-purple-400 animate-pulse">
              <Cpu className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Stage 6: Behavioral & HR round</h3>
              <p className="text-xs text-gray-400 leading-relaxed max-w-sm mx-auto">
                Congratulations on passing the Technical Interview! You are now at the final interview stage: the Behavioral and HR round. This round will evaluate your communication, leadership, adaptability, and teamwork capacities.
              </p>
            </div>

            <div className="p-4 rounded-xl border border-white/5 bg-slate-900/40 text-left space-y-2 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider">Interview Guidelines</h4>
              <ul className="text-gray-400 space-y-1 list-disc pl-4">
                <li>Type: Conversational Voice Interview</li>
                <li>Length: 5 Behavioral & Situational Questions</li>
                <li>Hardware Requirement: Active Camera & Mic</li>
                <li>Proctoring: Active Eye contact & Face position tracking is enabled</li>
              </ul>
            </div>

            <Button
              onClick={() => navigate('/behavioral-interview')}
              variant="primary"
              className="w-full py-3"
            >
              Start Behavioral Interview
            </Button>
          </div>
        );

      case 7: {
        if (reportLoading) {
          return (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <Loader size="lg" />
              <p className="text-xs text-gray-400">HireSense AI is compiling your qualitative scores and behavioral proctoring audits...</p>
            </div>
          );
        }

        if (!reportData) {
          return (
            <div className="text-center py-12 space-y-4">
              <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
              <p className="text-xs text-gray-400">Failed to load the compiled evaluation report.</p>
              <Button onClick={generateReport} variant="outline" className="text-xs py-1.5 px-4">
                Retry Compilation
              </Button>
            </div>
          );
        }

        const radarData = [
          { subject: 'ATS Match', A: reportData.ats_score, fullMark: 100 },
          { subject: 'Aptitude', A: reportData.aptitude_score, fullMark: 100 },
          { subject: 'Technical', A: reportData.technical_rating, fullMark: 100 },
          { subject: 'Coding', A: reportData.coding_score, fullMark: 100 },
          { subject: 'Behavioral', A: reportData.behavioral_rating, fullMark: 100 },
          { subject: 'Integrity', A: reportData.integrity_score, fullMark: 100 }
        ];

        const barData = [
          { name: 'ATS', Score: reportData.ats_score },
          { name: 'Aptitude', Score: reportData.aptitude_score },
          { name: 'Technical', Score: reportData.technical_rating },
          { name: 'Coding', Score: reportData.coding_score },
          { name: 'Behavioral', Score: reportData.behavioral_rating },
          { name: 'Communication', Score: reportData.communication_score },
          { name: 'Professionalism', Score: reportData.professionalism_score },
          { name: 'Confidence', Score: reportData.confidence_score },
          { name: 'Eye Contact', Score: reportData.eye_contact_score },
          { name: 'Integrity', Score: reportData.integrity_score }
        ];

        return (
          <div className="space-y-6 w-full max-w-4xl mx-auto py-4 text-left">
            {/* Thank you card */}
            <GlassCard className="p-6 border-emerald-500/25 bg-emerald-950/10 flex items-start gap-4" hover={false}>
              <CheckCircle className="w-10 h-10 text-emerald-400 shrink-0 mt-1" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Assessment Process Complete</h3>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Thank you for completing your assessment. Your interview has been submitted successfully.
                  The hiring team will review your report. If shortlisted, you will receive further communication on your registered email.
                </p>
              </div>
            </GlassCard>

            {/* Overall Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <GlassCard className="p-5 border-white/5 space-y-4 md:col-span-2" hover={false}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Candidate Dossier</span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    reportData.final_decision === 'Highly Recommended' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' :
                    reportData.final_decision === 'Recommended' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' :
                    reportData.final_decision === 'Needs Improvement' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20' :
                    'bg-rose-500/20 text-rose-400 border border-rose-500/20'
                  }`}>
                    {reportData.final_decision}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400 block">Candidate Name</span>
                    <span className="text-sm font-bold text-white mt-0.5">{user?.username}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Recruitment Position</span>
                    <span className="text-sm font-bold text-purple-400 mt-0.5">{activeSession?.job_role}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Overall Score</span>
                    <span className="text-sm font-extrabold text-white mt-0.5">{reportData.overall_score}%</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Evaluation Date</span>
                    <span className="text-sm font-bold text-gray-300 mt-0.5">
                      {reportData.created_at ? reportData.created_at.split('T')[0] : 'Just now'}
                    </span>
                  </div>
                </div>
                
                <div className="pt-2 border-t border-white/5 text-xs text-gray-400 leading-relaxed">
                  <span className="font-bold text-white block mb-1">Qualitative Summary:</span>
                  <p>{reportData.summary}</p>
                </div>
              </GlassCard>

              {/* PDF download */}
              <GlassCard className="p-5 border-white/5 flex flex-col justify-between" hover={false}>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Official Report</h4>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    Download the certified evaluation report containing detailed speaking speed indices, conduct analytics, and proctor infraction histories.
                  </p>
                </div>

                <a
                  href={`${api.defaults.baseURL}/assessment/evaluation/pdf?token=${localStorage.getItem('token')}`}
                  download
                  className="w-full text-center py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all mt-4 flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Download PDF Report
                </a>
              </GlassCard>
            </div>

            {/* Visual Charts section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Radar Chart */}
              <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Evaluation Competency (Radar)</h4>
                <div className="h-64 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                      <PolarGrid stroke="#374151" />
                      <PolarAngleAxis dataKey="subject" stroke="#9ca3af" tick={{ fontSize: 9 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#374151" tick={{ fontSize: 8 }} />
                      <Radar name="Candidate" dataKey="A" stroke="#818cf8" fill="#818cf8" fillOpacity={0.25} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              {/* Bar Chart */}
              <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Metrics Breakdown (Bar)</h4>
                <div className="h-64 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="name" stroke="#9ca3af" tick={{ fontSize: 8 }} />
                      <YAxis domain={[0, 100]} stroke="#9ca3af" tick={{ fontSize: 9 }} />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', fontSize: '10px' }} />
                      <Bar dataKey="Score" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

            </div>

            {/* Strengths, Weaknesses, Recommended Learning */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Strengths */}
              <GlassCard className="p-5 border-white/5 space-y-3" hover={false}>
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  Key Strengths
                </h4>
                <ul className="space-y-2 text-xs text-gray-300">
                  {reportData.strengths?.map((str, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold mt-0.5">&bull;</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>

              {/* Weaknesses / Gaps */}
              <GlassCard className="p-5 border-white/5 space-y-3" hover={false}>
                <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BadgeAlert className="w-4 h-4" />
                  Areas of Improvement
                </h4>
                <ul className="space-y-2 text-xs text-gray-300">
                  {reportData.weaknesses?.map((weak, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-rose-400 font-bold mt-0.5">&bull;</span>
                      <span>{weak}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>

            </div>

            {/* Missing Gaps & Paths */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Missing Gaps */}
              <GlassCard className="p-5 border-white/5 space-y-3" hover={false}>
                <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4" />
                  Identified Skill Gaps
                </h4>
                <div className="flex flex-wrap gap-2 pt-1">
                  {reportData.missing_skills?.map((skill, idx) => (
                    <span key={idx} className="text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2.5 py-0.5 rounded-full font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </GlassCard>

              {/* Recommended Learning */}
              <GlassCard className="p-5 border-white/5 space-y-3" hover={false}>
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Recommended Learning Pathways
                </h4>
                <ul className="space-y-2 text-xs text-gray-300">
                  {reportData.recommended_learning?.map((path, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-400 font-bold mt-0.5">&bull;</span>
                      <span>{path}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>

            </div>

            {/* Next Actions & Retry Workflows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Retry rounds */}
              <GlassCard className="p-5 border-white/5 space-y-3 text-left" hover={false}>
                <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  Retry Specific Rounds
                </h4>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Wish to improve your score? You can retake specific rounds of this attempt to update your final report dossier.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    onClick={() => handleRetryRound('aptitude')}
                    variant="outline"
                    className="text-[10px] py-1.5 px-3 border-rose-500/20 text-rose-300 hover:bg-rose-950/20"
                    loading={actionLoading}
                  >
                    Retry Aptitude
                  </Button>
                  <Button
                    onClick={() => handleRetryRound('technical')}
                    variant="outline"
                    className="text-[10px] py-1.5 px-3 border-indigo-500/20 text-indigo-300 hover:bg-indigo-950/20"
                    loading={actionLoading}
                  >
                    Retry Technical
                  </Button>
                  <Button
                    onClick={() => handleRetryRound('behavioral')}
                    variant="outline"
                    className="text-[10px] py-1.5 px-3 border-emerald-500/20 text-emerald-300 hover:bg-emerald-950/20"
                    loading={actionLoading}
                  >
                    Retry Behavioral
                  </Button>
                </div>
              </GlassCard>

              {/* Next Actions */}
              <GlassCard className="p-5 border-white/5 space-y-3 text-left" hover={false}>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-purple-400" />
                  Assessment Actions
                </h4>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  Your evaluation has concluded. You can start a completely new assessment attempt or view your details in your assessment history.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    onClick={handleStartNewAssessment}
                    variant="primary"
                    className="text-xs py-2 px-4 bg-purple-600 hover:bg-purple-700 flex items-center gap-1.5"
                    loading={actionLoading}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Start New Assessment
                  </Button>
                  <Button
                    onClick={() => navigate('/history')}
                    variant="outline"
                    className="text-xs py-2 px-4 border-white/10 hover:bg-white/5"
                  >
                    View History
                  </Button>
                </div>
              </GlassCard>

            </div>

          </div>
        );
      }

      default:
        return (
          <div className="space-y-6 text-center w-full max-w-md mx-auto py-8">
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white">Stage {activeSession?.current_stage || 1}: Assessment</h3>
              <p className="text-xs text-gray-400">
                You have advanced beyond resume screening. Further assessment stages will be unlocked in later phases.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Sidebar stepper tracker */}
      <div className="space-y-6">
        <GlassCard hover={false} className="space-y-4">
          <h3 className="text-lg font-bold text-white">Screening Pipeline</h3>
          <p className="text-xs text-gray-400">Track candidate selection milestones in real-time.</p>
          <Timeline currentStage={activeSession.current_stage} status={activeSession.status} />
        </GlassCard>
      </div>

      {/* Dynamic stage workspace */}
      <div className="lg:col-span-2 space-y-6">
        <GlassCard hover={false} className="h-full min-h-[400px] flex flex-col justify-center items-center p-6 md:p-8 relative overflow-hidden border-white/5">
          {stageProgressStatus === 'processing' ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <Loader size="lg" />
              <p className="text-sm text-gray-400 animate-pulse font-medium">Running parser and ATS matching calculations...</p>
            </div>
          ) : (
            renderActiveStageContent()
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default function AssessmentWithErrorBoundary() {
  return (
    <ErrorBoundary>
      <Assessment />
    </ErrorBoundary>
  );
}
