import React, { useState, useEffect } from 'react';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Loader from '../components/Loader';
import Button from '../components/Button';
import api from '../services/api';
import {
  Compass,
  MapPin,
  ListTodo,
  ExternalLink,
  BookOpen,
  Award,
  Zap,
  Code
} from 'lucide-react';

const CareerCoach = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [coachData, setCoachData] = useState(null);

  const fetchCoachData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/assessment/coach');
      setCoachData(res.data);
    } catch (err) {
      showToast('Failed to compile your career roadmap.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoachData();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!coachData) {
    return (
      <GlassCard className="text-center py-16 space-y-4" hover={false}>
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-gray-500">
          <Compass className="w-8 h-8" />
        </div>
        <div>
          <h4 className="font-bold text-white text-base">No Coach Insights Found</h4>
          <p className="text-xs text-gray-400 mt-1 max-w-xs mx-auto">
            Career coach recommendations compile dynamically once you upload your resume and complete assessments.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">AI Career Coach</h2>
        <p className="text-sm text-gray-400">
          Personalized learning roadmap and preparation plans tailored to your performance in the {coachData.job_role} assessment.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Roadmap Stepper */}
        <div className="lg:col-span-2 space-y-6">
          <GlassCard className="p-6 border-white/5 space-y-6" hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Compass className="w-4 h-4 text-purple-400" />
              Learning Roadmap
            </h3>

            <div className="relative border-l border-white/10 pl-6 ml-3 space-y-6">
              {coachData.roadmap?.map((step, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-[#030014] border-2 border-purple-500 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">{step.milestone}</h4>
                    <p className="text-xs text-gray-300 leading-relaxed">{step.details}</p>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Recommended Projects */}
          <GlassCard className="p-6 border-white/5 space-y-6" hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Code className="w-4 h-4 text-emerald-400" />
              Recommended Hands-On Projects
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coachData.projects?.map((proj, idx) => (
                <div key={idx} className="p-4 bg-white/5 rounded-xl border border-white/5 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between">
                      <h4 className="text-xs font-bold text-white leading-tight">{proj.title}</h4>
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md font-medium tracking-wide uppercase">
                        {proj.difficulty}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300 leading-relaxed">{proj.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {proj.tech_stack?.map((tech, i) => (
                      <span key={i} className="text-[9px] bg-white/5 text-gray-400 px-2 py-0.5 rounded-md">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>

        </div>

        {/* Right Column: Courses & Interview Prep Checklists */}
        <div className="space-y-6">
          
          {/* Interview Prep Plan */}
          <GlassCard className="p-6 border-white/5 space-y-4" hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-amber-400" />
              Interview Prep Plan
            </h3>
            <ul className="space-y-3 text-xs text-gray-300">
              {coachData.prep_plan?.map((plan, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    className="accent-purple-500 w-4 h-4 rounded border-white/10 bg-white/5 mt-0.5 shrink-0"
                    defaultChecked={idx === 2}
                  />
                  <span>{plan}</span>
                </li>
              ))}
            </ul>
          </GlassCard>

          {/* Recommended Courses */}
          <GlassCard className="p-6 border-white/5 space-y-4" hover={false}>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-400" />
              Recommended Courses
            </h3>
            <div className="space-y-3 text-xs">
              {coachData.courses?.map((course, idx) => (
                <div key={idx} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-gray-500 tracking-wider">{course.platform} &bull; Rating: {course.rating}</span>
                    <h4 className="text-xs font-bold text-white">{course.title}</h4>
                  </div>
                  <a
                    href={course.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 text-purple-400 hover:text-purple-300 transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </GlassCard>

        </div>

      </div>

    </div>
  );
};

export default CareerCoach;
