import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle,
  Clock,
  UserCheck,
  UserX,
  Search,
  Filter,
  ArrowUpDown,
  Download,
  PlusCircle,
  Briefcase,
  FileText,
  Video,
  Award,
  AlertTriangle,
  Send,
  Loader as LoaderIcon,
  ChevronRight,
  Eye,
  Settings as SettingsIcon,
  BookOpen,
  ArrowLeft,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  Legend
} from 'recharts';
import api from '../services/api';
import { useToast } from '../components/Toast';
import Button from '../components/Button';
import GlassCard from '../components/GlassCard';
import Loader from '../components/Loader';

const RecruiterDashboard = () => {
  const { showToast } = useToast();

  // App state
  const [activeTab, setActiveTab] = useState('directory'); // 'directory', 'create_job', 'compare'
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_candidates: 0,
    completed_interviews: 0,
    pending_interviews: 0,
    selected_candidates: 0,
    rejected_candidates: 0
  });
  const [candidates, setCandidates] = useState([]);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [dossierData, setDossierData] = useState(null);

  // Filters & sorting state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('score_desc');

  // Job Opening form state
  const [jobTitle, setJobTitle] = useState('');
  const [jobRequiredSkills, setJobRequiredSkills] = useState('');
  const [jobPreferredSkills, setJobPreferredSkills] = useState('');
  const [jobExperience, setJobExperience] = useState('');
  const [jobResponsibilities, setJobResponsibilities] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobLoading, setJobLoading] = useState(false);

  // Invitation state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Software Engineer');
  const [inviteLoading, setInviteLoading] = useState(false);

  // Comparison state
  const [compareIds, setCompareIds] = useState([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [compareData, setCompareData] = useState([]);

  // Fetch Dashboard Stats & Candidates directory
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, candidatesRes] = await Promise.all([
        api.get('/recruiter/dashboard'),
        api.get('/recruiter/candidates', {
          params: {
            search: searchQuery,
            role: roleFilter,
            status: statusFilter,
            sort_by: sortBy
          }
        })
      ]);
      setStats(statsRes.data);
      setCandidates(candidatesRes.data);
    } catch (err) {
      console.error(err);
      showToast('Failed to load recruiter analytics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [searchQuery, roleFilter, statusFilter, sortBy]);

  // Load detailed dossier
  const viewCandidateDossier = async (userId, sessionId = null) => {
    try {
      setDossierLoading(true);
      setSelectedCandidate(userId);
      const url = sessionId 
        ? `/recruiter/candidate/${userId}?session_id=${sessionId}`
        : `/recruiter/candidate/${userId}`;
      const res = await api.get(url);
      setDossierData(res.data);
    } catch (err) {
      console.error(err);
      showToast('Failed to retrieve candidate dossier details.', 'error');
      setSelectedCandidate(null);
    } finally {
      setDossierLoading(false);
    }
  };

  // Perform candidate shortlist/reject action
  const handleCandidateAction = async (userId, action) => {
    try {
      const res = await api.post(`/recruiter/candidate/${userId}/action`, { 
        action,
        session_id: dossierData?.session?.id
      });
      showToast(res.data.message, 'success');
      // Refresh details
      viewCandidateDossier(userId, dossierData?.session?.id);
      // Refresh directory
      fetchDashboardData();
    } catch (err) {
      showToast('Failed to update candidate status.', 'error');
    }
  };

  // Create new job opening
  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!jobTitle || !jobRequiredSkills || !jobExperience || !jobResponsibilities) {
      showToast('Please fill out all mandatory job fields.', 'warning');
      return;
    }

    try {
      setJobLoading(true);
      const reqSkills = jobRequiredSkills.split(',').map(s => s.trim()).filter(Boolean);
      const prefSkills = jobPreferredSkills.split(',').map(s => s.trim()).filter(Boolean);
      const resp = jobResponsibilities.split('\n').map(r => r.trim()).filter(Boolean);

      await api.post('/recruiter/job-description', {
        title: jobTitle,
        required_skills: reqSkills,
        preferred_skills: prefSkills,
        experience_years: parseInt(jobExperience),
        responsibilities: resp,
        description_text: jobDescription || `${jobTitle} recruitment opening.`
      });

      showToast('Job Opening created and seeded successfully!', 'success');
      // Reset form
      setJobTitle('');
      setJobRequiredSkills('');
      setJobPreferredSkills('');
      setJobExperience('');
      setJobResponsibilities('');
      setJobDescription('');
      setActiveTab('directory');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create job opening.';
      showToast(msg, 'error');
    } finally {
      setJobLoading(false);
    }
  };

  // Invite candidate
  const handleInviteCandidate = async (e) => {
    e.preventDefault();
    if (!inviteEmail || !inviteRole) {
      showToast('Please enter candidate email.', 'warning');
      return;
    }

    try {
      setInviteLoading(true);
      await api.post('/recruiter/invite', {
        email: inviteEmail,
        job_role: inviteRole
      });
      showToast(`Invitation logged for ${inviteEmail}`, 'success');
      setInviteEmail('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Candidate user not found.';
      showToast(msg, 'error');
    } finally {
      setInviteLoading(false);
    }
  };

  // Toggle selection for side-by-side comparison
  const toggleCompare = (userId) => {
    if (compareIds.includes(userId)) {
      setCompareIds(prev => prev.filter(id => id !== userId));
    } else {
      if (compareIds.length >= 2) {
        showToast('You can select a maximum of 2 candidates to compare.', 'warning');
        return;
      }
      setCompareIds(prev => [...prev, userId]);
    }
  };

  // Handle comparison visualization compilation
  const handleCompareSubmit = async () => {
    if (compareIds.length !== 2) {
      showToast('Please select exactly 2 candidates to compare.', 'warning');
      return;
    }

    try {
      setLoading(true);
      const [res1, res2] = await Promise.all([
        api.get(`/recruiter/candidate/${compareIds[0]}`),
        api.get(`/recruiter/candidate/${compareIds[1]}`)
      ]);

      const cand1 = res1.data;
      const cand2 = res2.data;

      // Compile comparative data chart
      const chartPoints = [
        { subject: 'ATS Match', [cand1.candidate.username]: cand1.report?.ats_score || 0, [cand2.candidate.username]: cand2.report?.ats_score || 0 },
        { subject: 'Aptitude', [cand1.candidate.username]: cand1.report?.aptitude_score || 0, [cand2.candidate.username]: cand2.report?.aptitude_score || 0 },
        { subject: 'Technical', [cand1.candidate.username]: cand1.report?.technical_rating || 0, [cand2.candidate.username]: cand2.report?.technical_rating || 0 },
        { subject: 'Coding', [cand1.candidate.username]: cand1.report?.coding_score || 0, [cand2.candidate.username]: cand2.report?.coding_score || 0 },
        { subject: 'Behavioral', [cand1.candidate.username]: cand1.report?.behavioral_rating || 0, [cand2.candidate.username]: cand2.report?.behavioral_rating || 0 },
        { subject: 'Confidence', [cand1.candidate.username]: cand1.report?.confidence_score || 0, [cand2.candidate.username]: cand2.report?.confidence_score || 0 },
        { subject: 'Integrity', [cand1.candidate.username]: cand1.report?.integrity_score || 0, [cand2.candidate.username]: cand2.report?.integrity_score || 0 }
      ];

      setCompareData(chartPoints);
      setCompareModalOpen(true);
    } catch (err) {
      showToast('Failed to compile comparative reports.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Trigger PDF Report Download
  const downloadCandidatePDF = (userId) => {
    const sessionId = dossierData?.session?.id;
    const token = localStorage.getItem('token');
    const url = sessionId
      ? `${api.defaults.baseURL}/assessment/evaluation/pdf?candidate_id=${userId}&session_id=${sessionId}&token=${token}`
      : `${api.defaults.baseURL}/assessment/evaluation/pdf?candidate_id=${userId}&token=${token}`;
    window.open(url, '_blank');
  };

  // Export Excel CSV
  const handleExportCSV = () => {
    window.open(`${api.defaults.baseURL}/recruiter/export/excel`, '_blank');
  };

  return (
    <div className="space-y-8 w-full max-w-7xl mx-auto py-4 text-left">
      
      {/* Stats Widgets Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { title: 'Total Candidates', value: stats.total_candidates, icon: Users, color: 'text-indigo-400', border: 'border-indigo-500/10' },
          { title: 'Interview Completed', value: stats.completed_interviews, icon: CheckCircle, color: 'text-emerald-400', border: 'border-emerald-500/10' },
          { title: 'Pending Interviews', value: stats.pending_interviews, icon: Clock, color: 'text-amber-400', border: 'border-amber-500/10' },
          { title: 'Selected candidates', value: stats.selected_candidates, icon: UserCheck, color: 'text-purple-400', border: 'border-purple-500/10' },
          { title: 'Rejected candidates', value: stats.rejected_candidates, icon: UserX, color: 'text-rose-400', border: 'border-rose-500/10' }
        ].map((widget, i) => {
          const Icon = widget.icon;
          return (
            <GlassCard key={i} className={`p-4 border ${widget.border} flex flex-col justify-between h-28`} hover={true}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest leading-none">{widget.title}</span>
                <Icon className={`w-4 h-4 ${widget.color}`} />
              </div>
              <span className="text-2xl font-extrabold text-white">{widget.value}</span>
            </GlassCard>
          );
        })}
      </div>

      {/* Main Workspace Navigation Tab Menu */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-2">
        <div className="flex gap-4">
          {[
            { id: 'directory', label: 'Candidate Directory' },
            { id: 'create_job', label: 'Create Job Opening' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedCandidate(null);
              }}
              className={`text-xs font-bold uppercase tracking-wider pb-2 border-b-2 transition-all ${
                activeTab === tab.id ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Global Export actions */}
        <div className="flex items-center gap-3">
          <Button onClick={handleExportCSV} variant="outline" className="text-xs py-1.5 px-3 flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Workspace Area */}
      {selectedCandidate ? (
        /* Detailed Dossier view */
        <div className="space-y-6">
          <button
            onClick={() => setSelectedCandidate(null)}
            className="text-xs text-gray-400 hover:text-white flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Candidate Directory
          </button>

          {dossierLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <Loader size="lg" />
              <p className="text-xs text-gray-400">Loading comprehensive candidate report dossier...</p>
            </div>
          ) : dossierData ? (
            <div className="space-y-6">
              {/* Dossier Header */}
              <GlassCard className="p-6 border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-6" hover={false}>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-white uppercase tracking-wider">{dossierData.candidate.username}</h2>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      dossierData.report?.final_decision === 'Highly Recommended' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' :
                      dossierData.report?.final_decision === 'Recommended' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' :
                      dossierData.report?.final_decision === 'Needs Improvement' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20' :
                      dossierData.report?.final_decision === 'Not Recommended' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/20' :
                      'bg-gray-500/20 text-gray-400 border border-gray-500/20'
                    }`}>
                      {dossierData.report?.final_decision || 'Pending Evaluation'}
                    </span>
                  </div>
                  <p className="text-xs text-purple-400 font-bold">Attempt {dossierData.session.attempt_number || 1} &bull; {dossierData.session.job_role} &bull; Stage {dossierData.session.current_stage}/7 ({dossierData.session.status})</p>
                  <p className="text-xs text-gray-400">{dossierData.candidate.email}</p>
                  
                  {/* Attempt Selection Dropdown */}
                  {dossierData.attempts && dossierData.attempts.length > 1 && (
                    <div className="flex items-center gap-2 pt-1.5">
                      <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Select Attempt:</span>
                      <select
                        value={dossierData.session.id}
                        onChange={(e) => viewCandidateDossier(dossierData.candidate.id, e.target.value)}
                        className="bg-slate-900/60 border border-white/10 rounded-lg text-xs text-white px-2.5 py-1 focus:ring-purple-500 focus:border-purple-500"
                      >
                        {dossierData.attempts.map((attempt) => (
                          <option key={attempt.session_id} value={attempt.session_id}>
                            Attempt {attempt.attempt_number} ({attempt.job_role} - {attempt.final_decision})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Recruiter hiring triggers */}
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => handleCandidateAction(dossierData.candidate.id, 'Shortlist')}
                    variant="primary"
                    className="text-xs py-2 px-4 bg-emerald-600 hover:bg-emerald-700"
                    disabled={dossierData.report?.final_decision === 'Highly Recommended'}
                  >
                    Shortlist Candidate
                  </Button>
                  <Button
                    onClick={() => handleCandidateAction(dossierData.candidate.id, 'Reject')}
                    variant="outline"
                    className="text-xs py-2 px-4 border-rose-500/30 hover:bg-rose-950/20 text-rose-400"
                    disabled={dossierData.report?.final_decision === 'Not Recommended'}
                  >
                    Reject Candidate
                  </Button>
                  <Button
                    onClick={() => downloadCandidatePDF(dossierData.candidate.id)}
                    variant="outline"
                    className="text-xs py-2 px-4"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </GlassCard>

              {/* dossier metrics grids */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Resume Parser Logs */}
                <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-purple-400" />
                    Resume & ATS Scorecard
                  </h3>
                  {dossierData.resume_analysis ? (
                    <div className="space-y-4 text-xs">
                      <div className="grid grid-cols-2 gap-2 pb-3 border-b border-white/5">
                        <div>
                          <span className="text-gray-400 block">Experience</span>
                          <span className="text-white font-bold">{dossierData.resume_analysis.experience_years || 0} Years</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block">ATS Score</span>
                          <span className="text-indigo-400 font-bold">{dossierData.report?.ats_score || 0}%</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <span className="text-gray-400 block font-bold">Identified Skills:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {dossierData.resume_analysis.skills?.slice(0, 15).map((skill, idx) => (
                            <span key={idx} className="text-[10px] bg-purple-500/10 border border-purple-500/20 text-purple-300 px-2 py-0.5 rounded-md">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">No resume parser data compiled.</p>
                  )}
                </GlassCard>

                {/* 2. Qualitative Strengths & Weaknesses */}
                <GlassCard className="p-5 border-white/5 space-y-4 lg:col-span-2" hover={false}>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-400" />
                    AI Recommendation Insights
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <span className="font-bold text-emerald-400">Key Strengths</span>
                      <ul className="space-y-1 text-gray-300 list-disc list-inside">
                        {dossierData.report?.strengths?.map((str, idx) => (
                          <li key={idx}>{str}</li>
                        )) || <li>Pending evaluation</li>}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <span className="font-bold text-rose-400">Weaknesses / Proctor Concerns</span>
                      <ul className="space-y-1 text-gray-300 list-disc list-inside">
                        {dossierData.report?.weaknesses?.map((weak, idx) => (
                          <li key={idx}>{weak}</li>
                        )) || <li>Pending evaluation</li>}
                      </ul>
                    </div>
                  </div>
                </GlassCard>

              </div>

              {/* 3. Technical & Behavioral transcribes */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Technical Round transcript */}
                <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-indigo-400" />
                    Technical Interview Transcript
                  </h3>
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2 text-xs">
                    {dossierData.technical_qa?.length > 0 ? (
                      dossierData.technical_qa.map((qa, idx) => (
                        <div key={idx} className="p-3 bg-white/5 rounded-xl space-y-2 border border-white/5">
                          <p className="font-bold text-white">Q{qa.question_number}: {qa.question_text}</p>
                          <p className="text-gray-300"><span className="font-semibold text-purple-400">Answer:</span> {qa.answer_text}</p>
                          {qa.code_submitted && (
                            <pre className="p-2 bg-black/40 rounded-lg text-[10px] overflow-x-auto text-emerald-400">{qa.code_submitted}</pre>
                          )}
                          <div className="flex items-center justify-between pt-1 text-[10px] text-gray-400 border-t border-white/5">
                            <span>Score: <b className="text-indigo-400">{qa.evaluation_score}%</b></span>
                            <span>Correctness: <b className="text-indigo-400">{qa.code_correctness}%</b></span>
                            <span>Complexity: <b className="text-purple-400">{qa.code_complexity || 'N/A'}</b></span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400">No technical round responses logged.</p>
                    )}
                  </div>
                </GlassCard>

                {/* Behavioral HR round transcript */}
                <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-emerald-400" />
                    Behavioral & HR Transcript
                  </h3>
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2 text-xs">
                    {dossierData.behavioral_qa?.length > 0 ? (
                      dossierData.behavioral_qa.map((qa, idx) => (
                        <div key={idx} className="p-3 bg-white/5 rounded-xl space-y-2 border border-white/5">
                          <p className="font-bold text-white">Q{qa.question_number}: {qa.question_text}</p>
                          <p className="text-gray-300"><span className="font-semibold text-emerald-400">Answer:</span> {qa.answer_text}</p>
                          <div className="grid grid-cols-3 gap-2 pt-1.5 text-[10px] text-gray-400 border-t border-white/5">
                            <span>Professionalism: <b className="text-emerald-400">{qa.professionalism_score}%</b></span>
                            <span>Confidence: <b className="text-emerald-400">{qa.confidence_score}%</b></span>
                            <span>Speaking Speed: <b className="text-blue-400">{qa.speaking_speed} WPM</b></span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-400">No behavioral round responses logged.</p>
                    )}
                  </div>
                </GlassCard>

              </div>

              {/* 4. Proctor Logs & Warnings */}
              <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Anti-Cheating Proctor infractions logs
                </h3>
                <div className="space-y-2 text-xs max-h-40 overflow-y-auto">
                  {dossierData.warnings?.length > 0 ? (
                    dossierData.warnings.map((w, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 bg-rose-950/10 border border-rose-500/10 rounded-xl text-rose-300">
                        <div className="space-y-0.5">
                          <span className="font-bold uppercase tracking-wider text-[9px] block text-rose-400">{w.round}</span>
                          <span>{w.warning_type}: {w.description}</span>
                        </div>
                        <span className="text-[10px] text-gray-500">{(w.logged_at && w.logged_at.includes('T')) ? w.logged_at.split('T')[1].split('.')[0] : (w.logged_at || 'Just now')}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-gray-400">No proctoring warning logs captured. Candidate demonstrated high integrity conduct.</p>
                  )}
                </div>
              </GlassCard>

            </div>
          ) : (
            <p className="text-xs text-gray-400">Failed to load dossier.</p>
          )}
        </div>
      ) : (
        /* Workspace Main Tab views */
        <>
          {activeTab === 'directory' && (
            <div className="space-y-6">
              
              {/* Filter controls and Search bar */}
              <GlassCard className="p-4 border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4" hover={false}>
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search candidate profiles by name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs bg-white/5 border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500/50 transition-all"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Job role filter */}
                  <div className="flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-gray-400" />
                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      className="text-xs bg-[#0c0a24] border border-white/5 rounded-xl px-3 py-2 text-gray-300 focus:outline-none"
                    >
                      <option value="">All Job Roles</option>
                      <option value="Software Engineer">Software Engineer</option>
                      <option value="AI Engineer">AI Engineer</option>
                      <option value="Data Scientist">Data Scientist</option>
                    </select>
                  </div>

                  {/* Recommendation status filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="text-xs bg-[#0c0a24] border border-white/5 rounded-xl px-3 py-2 text-gray-300 focus:outline-none"
                  >
                    <option value="">All Hiring Decisions</option>
                    <option value="Highly Recommended">Highly Recommended</option>
                    <option value="Recommended">Recommended</option>
                    <option value="Needs Improvement">Needs Improvement</option>
                    <option value="Not Recommended">Not Recommended</option>
                    <option value="Pending">Pending Evaluation</option>
                  </select>

                  {/* Sort */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-xs bg-[#0c0a24] border border-white/5 rounded-xl px-3 py-2 text-gray-300 focus:outline-none"
                  >
                    <option value="score_desc">Score: High to Low</option>
                    <option value="score_asc">Score: Low to High</option>
                    <option value="name">Candidate Name</option>
                  </select>

                  {/* Compare action trigger */}
                  {compareIds.length === 2 && (
                    <Button onClick={handleCompareSubmit} variant="primary" className="text-xs py-2 px-4">
                      Compare ({compareIds.length})
                    </Button>
                  )}
                </div>
              </GlassCard>

              {/* Invite Candidate Block */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Candidate directory table */}
                <div className="lg:col-span-2">
                  <GlassCard className="border-white/5 overflow-hidden" hover={false}>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-white/5 border-b border-white/5 text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="py-3 px-4">Compare</th>
                            <th className="py-3 px-4">Name</th>
                            <th className="py-3 px-4">Job Role</th>
                            <th className="py-3 px-4">ATS Match</th>
                            <th className="py-3 px-4">Overall Score</th>
                            <th className="py-3 px-4">Recommendation</th>
                            <th className="py-3 px-4 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-gray-300">
                          {loading ? (
                            <tr>
                              <td colSpan={7} className="py-10 text-center">
                                <Loader size="md" />
                              </td>
                            </tr>
                          ) : candidates.length > 0 ? (
                            candidates.map((cand) => (
                              <tr key={cand.user_id} className="hover:bg-white/5 transition-all">
                                <td className="py-3 px-4">
                                  <input
                                    type="checkbox"
                                    checked={compareIds.includes(cand.user_id)}
                                    onChange={() => toggleCompare(cand.user_id)}
                                    className="accent-purple-500 w-4 h-4 cursor-pointer"
                                  />
                                </td>
                                <td className="py-3 px-4 font-semibold text-white">{cand.username}</td>
                                <td className="py-3 px-4 text-purple-400 font-medium">{cand.job_role}</td>
                                <td className="py-3 px-4 font-semibold">{cand.ats_score}%</td>
                                <td className="py-3 px-4 font-extrabold text-white">{cand.overall_score}%</td>
                                <td className="py-3 px-4">
                                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                    cand.final_decision === 'Highly Recommended' ? 'bg-emerald-500/20 text-emerald-400' :
                                    cand.final_decision === 'Recommended' ? 'bg-blue-500/20 text-blue-400' :
                                    cand.final_decision === 'Needs Improvement' ? 'bg-amber-500/20 text-amber-400' :
                                    cand.final_decision === 'Not Recommended' ? 'bg-rose-500/20 text-rose-400' :
                                    'bg-gray-500/20 text-gray-400'
                                  }`}>
                                    {cand.final_decision}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <button
                                    onClick={() => viewCandidateDossier(cand.user_id)}
                                    className="p-1 text-purple-400 hover:text-purple-300 transition-all cursor-pointer"
                                    title="View Dossier"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={7} className="py-10 text-center text-gray-400">
                                No candidates matched the active search filters.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </GlassCard>
                </div>

                {/* Invite Candidate Form */}
                <div className="space-y-6">
                  <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <PlusCircle className="w-4 h-4 text-purple-400" />
                      Invite Candidate
                    </h3>
                    <form onSubmit={handleInviteCandidate} className="space-y-4 text-xs">
                      <div className="space-y-1">
                        <label className="text-gray-400">Candidate Email</label>
                        <input
                          type="email"
                          placeholder="candidate@email.com"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-gray-400">Position Profile</label>
                        <select
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value)}
                          className="w-full bg-[#0c0a24] border border-white/5 rounded-xl px-3 py-2 text-gray-300 focus:outline-none"
                        >
                          <option value="Software Engineer">Software Engineer</option>
                          <option value="AI Engineer">AI Engineer</option>
                          <option value="Data Scientist">Data Scientist</option>
                        </select>
                      </div>
                      <Button
                        type="submit"
                        variant="primary"
                        className="w-full text-xs py-2 flex items-center justify-center gap-1.5"
                        disabled={inviteLoading}
                      >
                        {inviteLoading ? <LoaderIcon className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        Send In-App Invite
                      </Button>
                    </form>
                  </GlassCard>
                </div>

              </div>

            </div>
          )}

          {activeTab === 'create_job' && (
            /* Create Job Opening form */
            <GlassCard className="p-6 border-white/5 max-w-2xl mx-auto space-y-6" hover={false}>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Create New Job Opening</h3>
                <p className="text-xs text-gray-400">Predefine skill filters and candidate profile matcher matrices.</p>
              </div>

              <form onSubmit={handleCreateJob} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-gray-400">Job Title *</label>
                    <input
                      type="text"
                      placeholder="e.g. AI Engineer"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-gray-400">Required Experience (Years) *</label>
                    <input
                      type="number"
                      placeholder="e.g. 2"
                      value={jobExperience}
                      onChange={(e) => setJobExperience(e.target.value)}
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400">Required Skills * (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Python, PyTorch, SQL, Transformers"
                    value={jobRequiredSkills}
                    onChange={(e) => setJobRequiredSkills(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400">Preferred Skills (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Docker, Kubernetes, AWS, FastAPI"
                    value={jobPreferredSkills}
                    onChange={(e) => setJobPreferredSkills(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400">Job Responsibilities * (one per line)</label>
                  <textarea
                    placeholder="Implement PyTorch model fine-tuning workflows.&#10;Deploy REST API services."
                    rows={4}
                    value={jobResponsibilities}
                    onChange={(e) => setJobResponsibilities(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-gray-400">General Description</label>
                  <textarea
                    placeholder="Summarize the core focus of the recruitment position..."
                    rows={3}
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="w-full bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white placeholder-gray-400 focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full text-xs py-2.5 flex items-center justify-center gap-1.5"
                  disabled={jobLoading}
                >
                  {jobLoading && <LoaderIcon className="w-4 h-4 animate-spin" />}
                  Register & Seed Job Opening
                </Button>
              </form>
            </GlassCard>
          )}
        </>
      )}

      {/* Candidate Side-by-Side Comparison modal dialog */}
      {compareModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#030014]/80 backdrop-blur-md flex items-center justify-center p-4">
          <GlassCard className="w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 border-white/5 space-y-6" hover={false}>
            
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-purple-400" />
                Side-by-Side Performance Comparison
              </h3>
              <button
                onClick={() => setCompareModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Comparison Recharts bar */}
            <div className="h-96 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="subject" stroke="#9ca3af" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} stroke="#9ca3af" tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  {Object.keys(compareData[0] || {})
                    .filter(key => key !== 'subject')
                    .map((username, idx) => (
                      <Bar
                        key={username}
                        dataKey={username}
                        fill={idx === 0 ? '#818cf8' : '#a78bfa'}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setCompareModalOpen(false)} variant="outline" className="text-xs py-1.5 px-4">
                Close Comparison
              </Button>
            </div>

          </GlassCard>
        </div>
      )}

    </div>
  );
};

export default RecruiterDashboard;
