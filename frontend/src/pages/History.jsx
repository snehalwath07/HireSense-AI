import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Loader from '../components/Loader';
import Button from '../components/Button';
import api from '../services/api';
import {
  Calendar,
  History as HistoryIcon,
  ArrowRight,
  Award,
  ArrowLeft,
  Video,
  FileText,
  AlertTriangle,
  Play,
  Pause,
  Sliders,
  Volume2
} from 'lucide-react';

const History = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/assessment/history');
      setHistory(res.data);
    } catch (err) {
      showToast('Failed to load assessment history.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Video progress simulator
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setPlayProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 500);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const loadHistoryDetails = async (id) => {
    try {
      setDetailLoading(true);
      setSelectedHistoryId(id);
      setIsPlaying(false);
      setPlayProgress(0);
      const res = await api.get(`/assessment/history/${id}`);
      setDetailData(res.data);
    } catch (err) {
      showToast('Failed to load assessment transcripts.', 'error');
      setSelectedHistoryId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (selectedHistoryId) {
    return (
      <div className="space-y-6 text-left">
        <button
          onClick={() => setSelectedHistoryId(null)}
          className="text-xs text-gray-400 hover:text-white flex items-center gap-1.5 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to History List
        </button>

        {detailLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader size="md" />
            <p className="text-xs text-gray-400">Loading interview transcripts & feedback...</p>
          </div>
        ) : detailData ? (
          <div className="space-y-6">
            
            {/* Header info */}
            <GlassCard className="p-5 border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4" hover={false}>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">{detailData.history.assessment_name}</h3>
                  <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                    {detailData.history.status}
                  </span>
                </div>
                <p className="text-xs text-purple-400 font-bold">{detailData.session.job_role}</p>
                <p className="text-xs text-gray-400">Completed at: {new Date(detailData.history.completed_at).toLocaleString()}</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">Overall Score</span>
                <span className="text-2xl font-extrabold text-white">{detailData.history.score}%</span>
              </div>
            </GlassCard>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Simulated Webcam Replay */}
              <div className="space-y-6">
                <GlassCard className="border-white/5 overflow-hidden p-0" hover={false}>
                  
                  {/* Replay Screen */}
                  <div className="relative aspect-video bg-black flex items-center justify-center group overflow-hidden">
                    {isPlaying ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3">
                        {/* Audio Waveform mock */}
                        <div className="flex items-end gap-1 h-12">
                          {[30, 80, 45, 95, 60, 20, 75, 40, 85, 50].map((h, i) => (
                            <div
                              key={i}
                              className="w-1.5 bg-gradient-to-t from-purple-500 to-indigo-400 rounded-full animate-pulse"
                              style={{
                                height: `${h}%`,
                                animationDelay: `${i * 100}ms`,
                                animationDuration: '600ms'
                              }}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-purple-400 font-semibold tracking-wider uppercase animate-pulse">Web Speech Replay Active</span>
                      </div>
                    ) : (
                      <div className="absolute inset-0 bg-[#030014]/60 backdrop-blur-sm flex flex-col items-center justify-center space-y-2">
                        <button
                          onClick={() => setIsPlaying(true)}
                          className="w-12 h-12 rounded-full bg-purple-600 hover:bg-purple-700 text-white flex items-center justify-center shadow-lg transition-all"
                        >
                          <Play className="w-5 h-5 fill-current ml-1" />
                        </button>
                        <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Replay Speech Transcripts</span>
                      </div>
                    )}

                    {/* Overlay controls */}
                    <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between text-xs text-white">
                      <button onClick={() => setIsPlaying(!isPlaying)} className="hover:text-purple-400 transition-colors">
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <div className="flex-1 mx-3 bg-white/10 rounded-full h-1 overflow-hidden">
                        <div className="bg-purple-500 h-full transition-all duration-300" style={{ width: `${playProgress}%` }} />
                      </div>
                      <Volume2 className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>

                  <div className="p-4 space-y-2 text-xs">
                    <h4 className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Video className="w-4 h-4 text-purple-400" />
                      Recorded Interview Stream
                    </h4>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      Replay speech transcribes synchronized with computed audio waveforms captured during assessment.
                    </p>
                  </div>

                </GlassCard>

                {/* Warnings / Conduct */}
                <GlassCard className="p-5 border-white/5 space-y-4 text-xs" hover={false}>
                  <h4 className="font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Proctor warnings log
                  </h4>
                  {detailData.warnings?.length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {detailData.warnings.map((w, idx) => (
                        <div key={idx} className="p-2 bg-rose-950/15 border border-rose-500/15 rounded-lg text-[11px] text-rose-300">
                          <span className="font-bold block uppercase text-[9px] text-rose-400">{w.round}</span>
                          {w.warning_type}: {w.description}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      High integrity conduct demonstrated. No proctor infraction warnings were logged.
                    </p>
                  )}
                </GlassCard>
              </div>

              {/* Right Column: Q&A Transcripts */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Technical Round Q&A */}
                <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-400" />
                    Technical Interview Q&A
                  </h4>
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-2 text-xs">
                    {detailData.technical_qa?.length > 0 ? (
                      detailData.technical_qa.map((qa, idx) => (
                        <div key={idx} className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-2">
                          <p className="font-bold text-white">Q{qa.question_number}: {qa.question_text}</p>
                          <p className="text-gray-300"><span className="font-bold text-purple-400">Answer:</span> {qa.answer_text}</p>
                          {qa.code_submitted && (
                            <pre className="p-2 bg-black/40 rounded-lg text-[10px] text-emerald-400 overflow-x-auto">{qa.code_submitted}</pre>
                          )}
                          <div className="flex items-center justify-between text-[10px] text-gray-400 border-t border-white/5 pt-1">
                            <span>Score: <b className="text-indigo-400">{qa.evaluation_score}%</b></span>
                            <span>Correctness: <b className="text-indigo-400">{qa.code_correctness}%</b></span>
                            <span>Complexity: <b className="text-purple-400">{qa.code_complexity || 'N/A'}</b></span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-400">No technical round answers logged.</p>
                    )}
                  </div>
                </GlassCard>

                {/* Behavioral Round Q&A */}
                <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    Behavioral & HR Q&A
                  </h4>
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-2 text-xs">
                    {detailData.behavioral_qa?.length > 0 ? (
                      detailData.behavioral_qa.map((qa, idx) => (
                        <div key={idx} className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-2">
                          <p className="font-bold text-white">Q{qa.question_number}: {qa.question_text}</p>
                          <p className="text-gray-300"><span className="font-bold text-emerald-400">Answer:</span> {qa.answer_text}</p>
                          <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-gray-400 border-t border-white/5">
                            <span>Professionalism: <b className="text-emerald-400">{qa.professionalism_score}%</b></span>
                            <span>Confidence: <b className="text-emerald-400">{qa.confidence_score}%</b></span>
                            <span>Speech Speed: <b className="text-blue-400">{qa.speaking_speed} WPM</b></span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-400">No behavioral round answers logged.</p>
                    )}
                  </div>
                </GlassCard>

              </div>

            </div>

          </div>
        ) : (
          <p className="text-xs text-gray-400">Failed to load transcripts.</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="text-left">
          <h2 className="text-2xl font-bold text-white tracking-tight">Assessment History</h2>
          <p className="text-sm text-gray-400">View and track your completed screening rounds.</p>
        </div>
      </div>

      {history.length === 0 ? (
        <GlassCard className="text-center py-16 space-y-4" hover={false}>
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-gray-500">
            <HistoryIcon className="w-8 h-8" />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">No Completed Assessments</h4>
            <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
              You haven't completed any recruitment rounds yet. Start your screening assessment setup to begin.
            </p>
          </div>
          <button
            onClick={() => navigate('/assessment')}
            className="gradient-btn px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer mx-auto flex items-center gap-1.5"
          >
            Start Assessment Setup
            <ArrowRight className="w-4 h-4" />
          </button>
        </GlassCard>
      ) : (
        <GlassCard hover={false} className="overflow-hidden p-0 border-white/5">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/5 bg-white/2 text-gray-400 font-semibold uppercase tracking-wider">
                  <th className="px-6 py-4">Assessment</th>
                  <th className="px-6 py-4">Job Role</th>
                  <th className="px-6 py-4">Completed Date</th>
                  <th className="px-6 py-4">Overall Score</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-center">Transcripts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-gray-300">
                {history.map((row) => (
                  <tr key={row.id} className="hover:bg-white/1 transition-colors">
                    <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-purple-400" />
                      {row.assessment_name}
                    </td>
                    <td className="px-6 py-4">{row.job_role}</td>
                    <td className="px-6 py-4">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-gray-500" />
                        {new Date(row.completed_at).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{row.score}%</span>
                        <div className="w-20 bg-white/5 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-purple-500 h-full" style={{ width: `${row.score}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] uppercase font-bold tracking-widest bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <Button
                        onClick={() => loadHistoryDetails(row.id)}
                        variant="outline"
                        className="text-[10px] py-1 px-3"
                      >
                        Replay & Q&A
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default History;
