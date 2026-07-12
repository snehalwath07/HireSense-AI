import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Cpu, Code, Brain, Award, Shield, FileText, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LandingPage = () => {
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState(null);

  const features = [
    {
      title: 'Resume Screening',
      icon: FileText,
      desc: 'AI parses, validates, and evaluates skills, experience, and projects directly against target job role rubrics.',
    },
    {
      title: 'Aptitude Assessment',
      icon: Award,
      desc: 'Dynamic analytical, logical, and cognitive challenge sets scored and analyzed in real-time.',
    },
    {
      title: 'Technical Interview',
      icon: Code,
      desc: 'Interactive live-coding and structural system design challenges with immediate logical feedback.',
    },
    {
      title: 'Behavioral Round',
      icon: Brain,
      desc: 'Generative conversational agent evaluating corporate fit, communication clarity, and values alignment.',
    },
  ];

  const faqs = [
    {
      q: 'How does HireSense AI assess technical skills?',
      a: 'Through interactive technical rounds where you code and answer system architecture questions. The AI evaluates logical correctness, efficiency, and architectural approaches.',
    },
    {
      q: 'Is my personal data secure?',
      a: 'Absolutely. We encrypt all information, including profile data, resumes, and video transcripts, using enterprise-grade AES-256 and SSL/TLS encryption.',
    },
    {
      q: 'How long does the complete recruitment process take?',
      a: 'The complete workflow (from resume screening through the behavioral round) typically takes 45 to 60 minutes, which can be completed at your own pace.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#030014] text-gray-100 selection:bg-purple-500/30 overflow-x-hidden relative">
      
      {/* Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full bg-purple-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute top-[40%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none" />
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-white/5 py-4 px-6 md:px-12 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-500/20">
            H
          </div>
          <span className="font-bold text-white text-lg tracking-tight">HireSense AI</span>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#workflow" className="hover:text-white transition-colors">Workflow</a>
          <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
        </nav>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-gray-300 hover:text-white transition-colors">
            Login
          </Link>
          <Link
            to="/register"
            className="gradient-btn px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-lg shadow-purple-500/25 flex items-center gap-1.5"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 md:px-12 max-w-7xl mx-auto flex flex-col items-center text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-purple-300 tracking-wide mb-6"
        >
          <Cpu className="w-3.5 h-3.5 animate-pulse" />
          The Future of Intelligent Hiring is Here
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-5xl leading-[1.1]"
        >
          Supercharge Recruitment with{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-indigo-400 to-teal-300">
            AI-Driven Assessments
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 text-base sm:text-xl text-gray-400 max-w-3xl leading-relaxed"
        >
          HireSense AI automates CV validation, skills screening, coding rounds, and behavioral evaluations to generate deep cognitive talent profiles in minutes.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4"
        >
          <button
            onClick={() => navigate('/register')}
            className="gradient-btn px-8 py-4 rounded-xl text-base font-bold text-white shadow-xl shadow-purple-500/20 flex items-center gap-2 cursor-pointer"
          >
            Start Assessment Setup
            <ArrowRight className="w-5 h-5" />
          </button>
          <a
            href="#features"
            className="px-8 py-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-base font-semibold text-white transition-all backdrop-blur-md"
          >
            Explore Platform Features
          </a>
        </motion.div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 md:px-12 max-w-7xl mx-auto relative z-10 border-t border-white/5">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Full-Cycle Assessment Pipeline</h2>
          <p className="text-gray-400 mt-4">
            Evaluate candidates thoroughly across four multi-dimensional screening phases with advanced AI modules.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                className="glass-card p-6 rounded-2xl border border-white/5 bg-slate-900/40 relative group"
              >
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-6 group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{feat.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Workflow Timeline Section */}
      <section id="workflow" className="py-20 px-6 md:px-12 max-w-4xl mx-auto relative z-10 border-t border-white/5">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">The Candidate Journey</h2>
          <p className="text-gray-400 mt-4">
            A frictionless 7-step process that builds a detailed, multi-dimensional AI hiring profile.
          </p>
        </div>

        <div className="relative pl-8 border-l border-white/10 space-y-10 py-2">
          {[
            { step: '1', title: 'Upload Resume', desc: 'Candidates upload their CV (PDF/DOCX) for AI matching.' },
            { step: '2', title: 'Select Job Role', desc: 'Choose target position / technology stack.' },
            { step: '3', title: 'AI Resume Screening', desc: 'Immediate evaluation of CV compatibility and fit.' },
            { step: '4', title: 'Aptitude Round', desc: 'Online reasoning and cognitive skill challenge.' },
            { step: '5', title: 'Technical Interview', desc: 'AI interactive logical and code round.' },
            { step: '6', title: 'Behavioral Round', desc: 'Interactive behavioral dialogue with our AI agent.' },
            { step: '7', title: 'Final AI Evaluation Report', desc: 'Comprehensive rating and hiring recommendation file compiled.' },
          ].map((item, idx) => (
            <div key={idx} className="relative">
              <span className="absolute -left-13 top-1 flex items-center justify-center w-8 h-8 rounded-full bg-purple-600/20 border border-purple-500/40 text-purple-300 font-bold text-sm shadow-md">
                {item.step}
              </span>
              <div className="p-5 rounded-2xl bg-white/2 border border-white/5">
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-gray-400 text-sm mt-1">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 px-6 md:px-12 max-w-4xl mx-auto relative z-10 border-t border-white/5">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Frequently Asked Questions</h2>
          <p className="text-gray-400 mt-4">Find answers to common questions about our evaluation system.</p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div key={index} className="glass-card rounded-2xl border border-white/5 overflow-hidden">
              <button
                onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                className="w-full px-6 py-5 flex items-center justify-between text-left font-semibold text-white focus:outline-none hover:bg-white/2 transition-colors cursor-pointer"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${
                    activeFaq === index ? 'transform rotate-180 text-purple-400' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {activeFaq === index && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-white/5 bg-slate-950/20"
                  >
                    <p className="px-6 py-5 text-sm text-gray-400 leading-relaxed">{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-slate-950/60 py-12 px-6 md:px-12 text-center text-gray-500 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-bold text-white text-xs">
              H
            </div>
            <span className="font-bold text-white text-sm">HireSense AI</span>
          </div>
          <p className="text-xs">
            &copy; {new Date().getFullYear()} HireSense AI. All rights reserved. Built for enterprise recruitment.
          </p>
          <div className="flex gap-6 text-xs">
            <a href="#features" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#workflow" className="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
