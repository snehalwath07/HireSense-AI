import React from 'react';
import { Check, Lock, Play, FileText, Briefcase, Cpu, Code, Brain, UserCheck, Award } from 'lucide-react';
import { motion } from 'framer-motion';

const Timeline = ({ currentStage = 1, status = 'active' }) => {
  const stages = [
    { id: 1, name: 'Upload Resume', icon: FileText, desc: 'Submit your resume for analysis' },
    { id: 2, name: 'Select Job Role', icon: Briefcase, desc: 'Choose target position' },
    { id: 3, name: 'AI Resume Screening', icon: Cpu, desc: 'AI reviews qualifications & fit' },
    { id: 4, name: 'Aptitude Round', icon: Award, desc: 'Logical & analytical reasoning' },
    { id: 5, name: 'Technical Interview', icon: Code, desc: 'AI-guided code & logic interview' },
    { id: 6, name: 'Behavioral Interview', icon: Brain, desc: 'Soft skills & culture assessment' },
    { id: 7, name: 'Final AI Report', icon: UserCheck, desc: 'Comprehensive evaluation result' },
  ];

  const getStageStatus = (stageId) => {
    // If the overall session is completed, then all stages are completed
    if (status === 'completed') return 'completed';
    
    if (stageId < currentStage) return 'completed';
    if (stageId === currentStage) return 'active';
    return 'locked';
  };

  return (
    <div className="relative pl-6 md:pl-8 border-l border-white/5 space-y-8 py-2">
      {stages.map((stage, idx) => {
        const stageStatus = getStageStatus(stage.id);
        const Icon = stage.icon;

        return (
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.1 }}
            className="relative"
          >
            {/* Stage Indicator Node */}
            <span className="absolute -left-12 md:-left-14 top-0.5 flex items-center justify-center w-8 h-8 rounded-full z-10 transition-all duration-300">
              {stageStatus === 'completed' && (
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                  <Check className="w-4 h-4" />
                </div>
              )}
              {stageStatus === 'active' && (
                <div className="w-8 h-8 rounded-full bg-purple-500/20 border border-purple-500/50 flex items-center justify-center text-purple-400 animate-pulse shadow-lg shadow-purple-500/20">
                  <Play className="w-3.5 h-3.5 fill-purple-400" />
                </div>
              )}
              {stageStatus === 'locked' && (
                <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-500">
                  <Lock className="w-3.5 h-3.5" />
                </div>
              )}
            </span>

            {/* Stage Content */}
            <div
              className={`p-4 rounded-xl border transition-all duration-300 ${
                stageStatus === 'active'
                  ? 'bg-purple-500/5 border-purple-500/20 shadow-lg shadow-purple-500/5'
                  : stageStatus === 'completed'
                  ? 'bg-emerald-500/2 border-white/5'
                  : 'bg-white/1 border-white/2 opacity-60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-5 h-5 ${
                    stageStatus === 'completed'
                      ? 'text-emerald-400'
                      : stageStatus === 'active'
                      ? 'text-purple-400'
                      : 'text-gray-500'
                  }`}
                />
                <h4
                  className={`font-semibold text-sm md:text-base ${
                    stageStatus === 'active' ? 'text-white' : 'text-gray-200'
                  }`}
                >
                  Stage {stage.id}: {stage.name}
                </h4>
                {stageStatus === 'active' && (
                  <span className="ml-auto text-[10px] uppercase font-bold tracking-widest bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">
                    In Progress
                  </span>
                )}
                {stageStatus === 'completed' && (
                  <span className="ml-auto text-[10px] uppercase font-bold tracking-widest bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Completed
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400 mt-1 pl-8">{stage.desc}</p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default Timeline;
