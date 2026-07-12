import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Progress from '../components/Progress';
import Button from '../components/Button';
import Loader from '../components/Loader';
import api from '../services/api';
import { Play, ClipboardList, ShieldAlert, Award, FileText, ArrowRight, Bell, Zap, Calendar } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data);
    } catch (err) {
      showToast('Failed to load dashboard metrics.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  const { welcome_message, current_stage, stats, recent_activities } = data || {};
  const activeStageNumber = current_stage ? current_stage.stage_number : 0;
  
  // Calculate completion percentage: out of 7 stages
  const progressPercent = activeStageNumber > 0 ? Math.round(((activeStageNumber - 1) / 7) * 100) : 0;

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-8">
      
      {/* Welcome Banner Card */}
      <GlassCard className="relative overflow-hidden bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-slate-900/50 border-purple-500/10" hover={false}>
        <div className="absolute top-[-20%] right-[-10%] w-[350px] h-[350px] rounded-full bg-purple-600/10 blur-[80px] pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold tracking-wider uppercase mb-2">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate()}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-none">
              {welcome_message}
            </h2>
            <p className="text-gray-400 text-sm md:text-base mt-2 max-w-xl">
              Welcome to your HireSense AI recruiting interface. Track, manage, and complete your intelligent candidate assessments.
            </p>
          </div>
          <div className="flex-shrink-0">
            <Button
              onClick={() => navigate('/assessment')}
              variant="primary"
              className="px-6 py-3"
            >
              {current_stage ? 'Resume Assessment' : 'Start Assessment'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <GlassCard hover={true} className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Play className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase font-semibold tracking-wider block">Active Round</span>
            <span className="text-lg font-bold text-white mt-0.5">
              {current_stage 
                ? (current_stage.status === 'failed' ? 'Assessment Ended' : `Stage ${current_stage.stage_number} of 7`) 
                : 'None'}
            </span>
          </div>
        </GlassCard>

        <GlassCard hover={true} className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase font-semibold tracking-wider block">Assessments Completed</span>
            <span className="text-xl font-bold text-white mt-0.5">{stats?.completed_rounds || 0}</span>
          </div>
        </GlassCard>

        <GlassCard hover={true} className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-gray-400 uppercase font-semibold tracking-wider block">Unread Alerts</span>
            <span className="text-xl font-bold text-white mt-0.5">{stats?.unread_notifications || 0}</span>
          </div>
        </GlassCard>
      </div>

      {/* Grid: Assessment Tracker & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Assessment Progress */}
        <GlassCard className="lg:col-span-2 space-y-6" hover={false}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-purple-400" />
              Recruitment Progress
            </h3>
            {current_stage && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                current_stage.status === 'failed'
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
              }`}>
                {current_stage.status === 'failed' ? 'Assessment Ended' : 'Active Assessment'}
              </span>
            )}
          </div>

          {current_stage ? (
            <div className="space-y-6">
              <div className="p-4 rounded-xl border border-white/5 bg-white/2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-white">{current_stage.job_role || 'General Application'}</h4>
                    {current_stage.status === 'failed' ? (
                      <p className="text-xs text-rose-400 mt-1 font-semibold flex items-center gap-1">
                        Assessment Ended &bull; Resume Screening Failed
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-1">
                        {current_stage.stage_number >= 4
                          ? 'Resume Screening Completed &bull; Aptitude Round Unlocked'
                          : `Current Stage: ${current_stage.stage_name}`}
                      </p>
                    )}
                  </div>
                  <span className="text-lg font-extrabold text-white">
                    {current_stage.status === 'failed' ? '0%' : `${progressPercent}%`}
                  </span>
                </div>
                <Progress value={current_stage.status === 'failed' ? 0 : progressPercent} className="mt-4" />
              </div>
              <div className="flex justify-end gap-3">
                {current_stage.status === 'failed' ? (
                  <Button onClick={() => navigate('/assessment')} variant="danger" className="text-xs py-2 px-4">
                    Resume Improvement Report
                  </Button>
                ) : (
                  <Button onClick={() => navigate('/assessment')} variant="primary" className="text-xs py-2 px-4">
                    Proceed to Next Round
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-gray-500">
                <Zap className="w-8 h-8" />
              </div>
              <div>
                <h4 className="font-bold text-white">No Active Assessment Found</h4>
                <p className="text-xs text-gray-400 mt-1">Initialize your hiring screening pipeline to start.</p>
              </div>
              <Button onClick={() => navigate('/assessment')} variant="primary" className="mx-auto text-xs py-2 px-5">
                Set Up Assessment
              </Button>
            </div>
          )}
        </GlassCard>

        {/* Activity Logs */}
        <GlassCard className="space-y-6" hover={false}>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-400" />
            Recent Activity
          </h3>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
            {recent_activities?.length === 0 ? (
              <p className="text-center py-12 text-gray-500 text-xs">No activity logged yet.</p>
            ) : (
              recent_activities?.map((activity) => (
                <div key={activity.id} className="flex gap-3 text-xs border-b border-white/5 pb-3 last:border-0 last:pb-0">
                  <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 flex-shrink-0" />
                  <div className="space-y-1">
                    <p className="font-medium text-gray-200">{activity.action}</p>
                    <div className="flex gap-2 text-[10px] text-gray-500">
                      <span>{new Date(activity.created_at).toLocaleDateString()}</span>
                      <span>&bull;</span>
                      <span>{new Date(activity.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>

    </div>
  );
};

export default Dashboard;
