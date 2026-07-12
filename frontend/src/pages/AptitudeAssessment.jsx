import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import Loader from '../components/Loader';
import Progress from '../components/Progress';
import api from '../services/api';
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
  CheckCircle,
  XCircle,
  AlertTriangle,
  Monitor,
  Camera,
  Mic,
  Wifi,
  ShieldAlert,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Award,
  Zap,
  Play,
  RotateCcw,
  LogOut,
  HelpCircle,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AptitudeAssessment = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Test Flow Stages: 'instructions', 'sys_check', 'testing', 'results'
  const [testStage, setTestStage] = useState('instructions');
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);

  // System Check State
  const [sysChecks, setSysChecks] = useState({
    internet: { status: 'idle', label: 'Internet Connection' },
    browser: { status: 'idle', label: 'Browser Compatibility' },
    camera: { status: 'idle', label: 'Camera Permission' },
    mic: { status: 'idle', label: 'Microphone Permission' },
    fullscreen: { status: 'idle', label: 'Fullscreen Mode' }
  });

  // Active Test State
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [sessionInfo, setSessionInfo] = useState(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [resultsData, setResultsData] = useState(null);

  // Camera Media Stream reference
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);

  // Fetch status on mount
  useEffect(() => {
    checkActiveSession();
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const checkActiveSession = async () => {
    try {
      const res = await api.get('/assessment/aptitude/status');
      if (res.data.session) {
        const { status, time_left_seconds, result } = res.data;
        if (status === 'active') {
          // Resume active test
          setSessionInfo(res.data.session);
          setTimeLeft(time_left_seconds);
          setWarningCount(res.data.warning_count);
          setAnsweredCount(res.data.answered_count);
          await loadQuestions();
          setTestStage('sys_check'); // Push back to system check to ensure camera is re-connected
        } else if (status === 'completed' || status === 'terminated') {
          setResultsData(result);
          setTestStage('results');
        }
      }
    } catch (err) {
      showToast('Error checking assessment status.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadQuestions = async () => {
    try {
      const res = await api.get('/assessment/aptitude/questions');
      if (res.data.questions) {
        setQuestions(res.data.questions);
      }
    } catch (err) {
      showToast('Failed to load assessment questions.', 'error');
    }
  };

  // Run System Checks
  const runSystemCheck = async () => {
    setTestStage('sys_check');
    
    // 1. Internet Check
    updateCheck('internet', 'loading');
    setTimeout(() => {
      if (navigator.onLine) {
        updateCheck('internet', 'success');
      } else {
        updateCheck('internet', 'error');
      }
    }, 800);

    // 2. Browser Check
    updateCheck('browser', 'loading');
    setTimeout(() => {
      const isCompatible = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      if (isCompatible) {
        updateCheck('browser', 'success');
      } else {
        updateCheck('browser', 'error');
      }
    }, 1000);
  };

  const updateCheck = (key, status) => {
    setSysChecks(prev => ({
      ...prev,
      [key]: { ...prev[key], status }
    }));
  };

  // Request Camera & Mic Permissions
  const requestMediaPermissions = async () => {
    updateCheck('camera', 'loading');
    updateCheck('mic', 'loading');

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: true
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      updateCheck('camera', 'success');
      updateCheck('mic', 'success');
      showToast('Camera and Microphone authorized successfully.', 'success');
    } catch (err) {
      updateCheck('camera', 'error');
      updateCheck('mic', 'error');
      showToast('Media permissions rejected. Camera and Mic are mandatory.', 'error');
    }
  };

  // Fullscreen helper
  const enableFullscreen = async () => {
    updateCheck('fullscreen', 'loading');
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        updateCheck('fullscreen', 'success');
      } else {
        updateCheck('fullscreen', 'success');
      }
    } catch (err) {
      updateCheck('fullscreen', 'error');
      showToast('Failed to enter fullscreen mode. Please try manually.', 'warning');
    }
  };

  const startTest = async () => {
    setLoading(true);
    try {
      if (!questions.length) {
        // Initialize test session
        const res = await api.post('/assessment/aptitude/start');
        if (res.data.status === 'expired') {
          showToast('Time limit expired.', 'warning');
          checkActiveSession();
          return;
        }
        setSessionInfo(res.data.assessment_session);
        setTimeLeft(res.data.time_left_seconds);
        await loadQuestions();
      }
      setTestStage('testing');
      showToast('Assessment started. Focus on the screen!', 'info');
    } catch (err) {
      showToast('Failed to start test.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Timer Countdown Effect
  useEffect(() => {
    if (testStage !== 'testing') return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          autoSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [testStage]);

  // Anti-Cheating System Listeners
  useEffect(() => {
    if (testStage !== 'testing') return;

    // 1. Tab switching/Visibility Change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerCheatingWarning('Tab Switch', 'Candidate switched away from the active test screen.');
      }
    };

    // 2. Fullscreen Exit
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && testStage === 'testing') {
        triggerCheatingWarning('Fullscreen Exit', 'Candidate left the mandatory fullscreen mode.');
      }
    };

    // 3. Prevent Copy, Paste, Cut, Right-Click, Selection
    const preventDefault = (e) => e.preventDefault();

    // 4. Developer Tools Keys
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'J' || e.key === 'j')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        triggerCheatingWarning('DevTools Keys', 'Developer tools key combination pressed.');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('paste', preventDefault);
    document.addEventListener('cut', preventDefault);
    document.addEventListener('selectstart', preventDefault);
    document.addEventListener('dragstart', preventDefault);
    window.addEventListener('keydown', handleKeyDown);

    // Simulated Visual AI Face tracking (triggers occasionally to ensure webcam compliance)
    const simulatedAIProctor = setInterval(() => {
      // Simulate checking camera feed tracks are enabled
      if (stream) {
        const videoTrack = stream.getVideoTracks()[0];
        if (!videoTrack || !videoTrack.enabled) {
          triggerCheatingWarning('Camera Disabled', 'Candidate disabled the camera feed.');
        }
      }
    }, 25000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('paste', preventDefault);
      document.removeEventListener('cut', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      document.removeEventListener('dragstart', preventDefault);
      window.removeEventListener('keydown', handleKeyDown);
      clearInterval(simulatedAIProctor);
    };
  }, [testStage, stream, warningCount]);

  const triggerCheatingWarning = async (type, desc) => {
    try {
      const res = await api.post('/assessment/aptitude/warn', {
        warning_type: type,
        description: desc
      });
      const count = res.data.warning_count;
      setWarningCount(count);

      if (res.data.terminated) {
        setTestStage('results');
        setWarningCount(count);
        showToast('Assessment terminated due to proctoring infractions.', 'error');
        if (document.fullscreenElement) {
          document.exitFullscreen();
        }
        checkActiveSession();
      } else {
        if (count === 1) {
          setWarningMessage('Suspicious activity detected. Tab switches, copying text, or exiting fullscreen is prohibited.');
          setShowWarningModal(true);
        } else if (count === 2) {
          setWarningMessage('This is your final warning. Another infraction will immediately terminate your assessment.');
          setShowWarningModal(true);
        }
      }
    } catch (err) {
      console.error("Failed to log proctoring warning.", err);
    }
  };

  const saveAnswer = async (optionId) => {
    const activeQ = questions[currentIndex];
    
    // Update local questions list
    const updatedQs = [...questions];
    updatedQs[currentIndex].selected_option_id = optionId;
    setQuestions(updatedQs);

    // Recalculate answered counts
    const ans = updatedQs.filter(q => q.selected_option_id !== null).length;
    setAnsweredCount(ans);

    try {
      await api.post('/assessment/aptitude/save-answer', {
        question_id: activeQ.question_id,
        selected_option_id: optionId,
        is_marked_review: activeQ.is_marked_review
      });
    } catch (err) {
      showToast('Failed to sync answer with the server.', 'error');
    }
  };

  const toggleMarkReview = async () => {
    const activeQ = questions[currentIndex];
    const isMarked = !activeQ.is_marked_review;

    const updatedQs = [...questions];
    updatedQs[currentIndex].is_marked_review = isMarked;
    setQuestions(updatedQs);

    try {
      await api.post('/assessment/aptitude/save-answer', {
        question_id: activeQ.question_id,
        selected_option_id: activeQ.selected_option_id,
        is_marked_review: isMarked
      });
    } catch (err) {
      showToast('Failed to mark for review.', 'error');
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const jumpToQuestion = (idx) => {
    setCurrentIndex(idx);
  };

  const submitTest = async () => {
    if (window.confirm("Are you sure you want to submit your aptitude assessment? Answers cannot be changed.")) {
      setLoading(true);
      try {
        const res = await api.post('/assessment/aptitude/submit');
        setResultsData(res.data.result);
        setTestStage('results');
        showToast('Assessment submitted successfully.', 'success');
        if (document.fullscreenElement) {
          document.exitFullscreen();
        }
      } catch (err) {
        showToast('Failed to submit test.', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const autoSubmitTest = async () => {
    setLoading(true);
    try {
      const res = await api.post('/assessment/aptitude/submit');
      setResultsData(res.data.result);
      setTestStage('results');
      showToast('Time expired. Assessment automatically submitted.', 'warning');
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Check if system check is completely ready
  const isSysCheckReady = 
    sysChecks.internet.status === 'success' &&
    sysChecks.browser.status === 'success' &&
    sysChecks.camera.status === 'success' &&
    sysChecks.mic.status === 'success' &&
    sysChecks.fullscreen.status === 'success';

  if (loading) {
    return (
      <div className="h-[70vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  // ==========================================
  // INSTRUCTIONS VIEW
  // ==========================================
  if (testStage === 'instructions') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="space-y-6 border-white/5" hover={false}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-purple-400">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">AI Aptitude Assessment</h2>
              <p className="text-xs text-gray-400">Stage 4 Vetting Round &bull; 45 Minutes</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/2 border border-white/5 space-y-4">
            <h4 className="text-sm font-semibold text-white">Assessment Overview</h4>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-400 block">Total Questions</span>
                <span className="text-sm font-bold text-white mt-0.5">50 Multiple Choice Questions</span>
              </div>
              <div>
                <span className="text-gray-400 block">Passing Mark</span>
                <span className="text-sm font-bold text-white mt-0.5">60% Score (30 correct)</span>
              </div>
              <div>
                <span className="text-gray-400 block">Pause Test</span>
                <span className="text-sm font-bold text-white mt-0.5">Not Allowed</span>
              </div>
              <div>
                <span className="text-gray-400 block">Navigation</span>
                <span className="text-sm font-bold text-white mt-0.5">Free (Jump to any question)</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs text-gray-400 leading-relaxed">
            <h4 className="text-sm font-semibold text-white">Rules & Anti-Cheating Proctoring:</h4>
            <ul className="list-disc pl-4 space-y-1.5">
              <li>Active webcam and microphone streaming is required throughout the test.</li>
              <li>Leaving fullscreen, switching browser tabs, or resizing windows will record a proctoring warning.</li>
              <li>Exceeding <strong className="text-rose-400">3 warnings</strong> will trigger immediate test termination and automatic failure.</li>
              <li>Right-clicks, cutting, copying, pasting, text selections, and F12 developer commands are disabled.</li>
            </ul>
          </div>

          <div className="flex items-start gap-2.5 pt-2">
            <input
              type="checkbox"
              id="agree-terms"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 rounded border-white/10 text-purple-600 bg-slate-900/50 focus:ring-purple-500"
            />
            <label htmlFor="agree-terms" className="text-xs text-gray-300 select-none cursor-pointer">
              I agree to the assessment proctoring terms and confirm my environment is quiet and well-lit.
            </label>
          </div>

          <div className="flex gap-4 pt-2">
            <Button
              onClick={() => navigate('/assessment')}
              variant="outline"
              className="w-1/3 text-xs"
            >
              Back to Pipeline
            </Button>
            <Button
              onClick={runSystemCheck}
              disabled={!agreed}
              variant="primary"
              className="w-2/3 text-xs py-2.5"
            >
              Proceed to System Check
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // SYSTEM CHECK VIEW
  // ==========================================
  if (testStage === 'sys_check') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="space-y-6 border-white/5" hover={false}>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Hardware & System Check</h2>
            <p className="text-xs text-gray-400">Verify your connections and authorize media feeds before launching the test.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Status indicators */}
            <div className="space-y-3.5">
              {Object.keys(sysChecks).map((key) => {
                const item = sysChecks[key];
                return (
                  <div key={key} className="flex items-center justify-between p-3 rounded-xl bg-white/2 border border-white/5 text-xs font-semibold">
                    <span className="text-gray-300">{item.label}</span>
                    <div className="flex items-center gap-2">
                      {item.status === 'idle' && <span className="text-gray-500">Pending</span>}
                      {item.status === 'loading' && <Loader size="sm" />}
                      {item.status === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                      {item.status === 'error' && <XCircle className="w-4 h-4 text-rose-500" />}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Video preview / Fullscreen actions */}
            <div className="flex flex-col gap-4">
              <div className="w-full aspect-video bg-black/40 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                {!stream && (
                  <Camera className="w-8 h-8 text-gray-600 absolute" />
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={requestMediaPermissions}
                  variant="outline"
                  className="w-1/2 text-xs py-2"
                >
                  <Camera className="w-3.5 h-3.5 mr-1.5" />
                  Grant Camera/Mic
                </Button>
                <Button
                  onClick={enableFullscreen}
                  variant="outline"
                  className="w-1/2 text-xs py-2"
                >
                  <Maximize2 className="w-3.5 h-3.5 mr-1.5" />
                  Enable Fullscreen
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-2">
            <Button
              onClick={() => setTestStage('instructions')}
              variant="outline"
              className="w-1/3 text-xs"
            >
              Back
            </Button>
            <Button
              onClick={startTest}
              disabled={!isSysCheckReady}
              variant="primary"
              className="w-2/3 text-xs py-2.5"
            >
              Start Aptitude Assessment
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // ACTIVE TESTING WORKSPACE VIEW
  // ==========================================
  if (testStage === 'testing' && questions.length > 0) {
    const activeQuestion = questions[currentIndex];
    
    return (
      <div className="fixed inset-0 bg-[#0b0f19] z-50 overflow-hidden flex flex-col text-left select-none">
        
        {/* Anti-Cheating Warnings Modals */}
        <AnimatePresence>
          {showWarningModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
              >
                <GlassCard className="max-w-md text-center p-6 border-rose-500/30" hover={false}>
                  <ShieldAlert className="w-14 h-14 text-rose-500 mx-auto animate-bounce" />
                  <h3 className="text-lg font-extrabold text-white mt-4 uppercase tracking-wider">Proctoring Warning {warningCount}/3</h3>
                  <p className="text-sm text-gray-300 mt-2 leading-relaxed">
                    {warningMessage}
                  </p>
                  <Button
                    onClick={() => {
                      setShowWarningModal(false);
                      // Request fullscreen again if exited
                      if (!document.fullscreenElement) {
                        document.documentElement.requestFullscreen().catch(err => console.log(err));
                      }
                    }}
                    variant="danger"
                    className="w-full mt-6 py-2"
                  >
                    I Understand and Will Comply
                  </Button>
                </GlassCard>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Top Header Bar */}
        <div className="h-16 border-b border-white/5 bg-slate-950/40 backdrop-blur-md px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-white text-base tracking-tight">HireSense AI Assessment</span>
            <span className="text-xs text-gray-500">|</span>
            <span className="text-xs font-semibold text-purple-400 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/15">
              Round 2: Aptitude
            </span>
          </div>

          <div className="flex items-center gap-6">
            {/* Timer widget */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Time Remaining:</span>
              <span className={`font-mono text-base font-bold px-3 py-1 rounded-lg border transition-all ${
                timeLeft < 300 
                  ? 'text-rose-400 bg-rose-500/10 border-rose-500/25 animate-pulse' 
                  : 'text-white bg-white/5 border-white/10'
              }`}>
                {formatTimer(timeLeft)}
              </span>
            </div>

            {/* Answered progress */}
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Progress</span>
              <span className="text-xs font-bold text-white mt-0.5">{answeredCount} of 50 Answered</span>
            </div>

            <Button
              onClick={submitTest}
              variant="danger"
              className="text-xs py-1.5 px-4 shrink-0 font-semibold"
            >
              Submit Test
            </Button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left panel: Question workspace */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              
              {/* Question metadata */}
              <div className="flex justify-between items-center">
                <span className="text-xs text-purple-400 font-bold uppercase tracking-wider">
                  Section: {activeQuestion.category}
                </span>
                <span className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border ${
                  activeQuestion.difficulty === 'Easy' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/15' :
                  activeQuestion.difficulty === 'Medium' ? 'text-amber-400 bg-amber-500/10 border-amber-500/15' :
                  'text-rose-400 bg-rose-500/10 border-rose-500/15'
                }`}>
                  {activeQuestion.difficulty}
                </span>
              </div>

              {/* Question text */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-white leading-relaxed">
                  {currentIndex + 1}. {activeQuestion.question_text}
                </h3>

                {/* Optional code snippet box */}
                {activeQuestion.code_snippet && (
                  <pre className="p-4 rounded-xl border border-white/5 bg-slate-950/60 font-mono text-xs text-purple-300 overflow-x-auto leading-relaxed">
                    <code>{activeQuestion.code_snippet}</code>
                  </pre>
                )}
              </div>

              {/* Options lists */}
              <div className="space-y-3 pt-2">
                {activeQuestion.options.map((opt) => (
                  <div
                    key={opt.id}
                    onClick={() => saveAnswer(opt.id)}
                    className={`p-3.5 rounded-xl border text-sm font-semibold cursor-pointer transition-all flex items-center justify-between ${
                      activeQuestion.selected_option_id === opt.id
                        ? 'border-purple-500/40 bg-purple-500/5 text-purple-300'
                        : 'border-white/5 bg-slate-900/10 text-gray-300 hover:bg-white/2 hover:text-white'
                    }`}
                  >
                    <span>{opt.option_text}</span>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      activeQuestion.selected_option_id === opt.id
                        ? 'border-purple-500'
                        : 'border-gray-600'
                    }`}>
                      {activeQuestion.selected_option_id === opt.id && (
                        <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation buttons */}
            <div className="flex justify-between items-center border-t border-white/5 pt-6 mt-8">
              <div className="flex gap-2">
                <Button
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                  variant="outline"
                  className="text-xs px-3 py-1.5"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <Button
                  onClick={toggleMarkReview}
                  variant={activeQuestion.is_marked_review ? 'primary' : 'outline'}
                  className="text-xs px-3 py-1.5"
                >
                  <Bookmark className="w-3.5 h-3.5 mr-1.5" />
                  {activeQuestion.is_marked_review ? 'Marked' : 'Mark for Review'}
                </Button>
              </div>
              <Button
                onClick={handleNext}
                disabled={currentIndex === questions.length - 1}
                variant="outline"
                className="text-xs px-3 py-1.5"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>

          </div>

          {/* Right panel: Live proctor & Palette navigator */}
          <div className="w-80 border-l border-white/5 bg-slate-950/20 backdrop-blur-md p-6 flex flex-col gap-6 overflow-y-auto">
            
            {/* Live Camera Feed */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">AI Proctoring Status</span>
              <div className="w-full aspect-video rounded-xl bg-black overflow-hidden border border-white/5 relative flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                <div className="absolute top-2 left-2 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[8px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Feed
                </div>
              </div>
            </div>

            {/* Questions Palette */}
            <div className="flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Question Palette</span>
                <div className="grid grid-cols-5 gap-2 max-h-[250px] overflow-y-auto pr-1">
                  {questions.map((q, idx) => {
                    let btnColor = 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:text-white';
                    if (q.selected_option_id !== null) {
                      btnColor = 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400';
                    } else if (q.is_marked_review) {
                      btnColor = 'bg-blue-500/15 border-blue-500/25 text-blue-400';
                    }
                    
                    if (currentIndex === idx) {
                      btnColor += ' ring-2 ring-purple-500 ring-offset-2 ring-offset-[#0b0f19]';
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => jumpToQuestion(idx)}
                        className={`aspect-square rounded-lg border text-xs font-bold transition-all flex items-center justify-center ${btnColor}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Legend info */}
              <div className="border-t border-white/5 pt-4 mt-6 grid grid-cols-2 gap-3 text-[10px] font-semibold text-gray-500">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded bg-white/5 border border-white/10" />
                  <span>Unvisited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded bg-emerald-500/15 border border-emerald-500/25" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded bg-blue-500/15 border border-blue-500/25" />
                  <span>Marked Review</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded ring-2 ring-purple-500" />
                  <span>Current Question</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    );
  }

  // ==========================================
  // RESULTS REPORT DASHBOARD VIEW
  // ==========================================
  if (testStage === 'results' && resultsData) {
    const isPassed = resultsData.decision === 'Passed';
    const isTerminated = sessionInfo?.status === 'terminated';

    const chartData = resultsData.section_scores 
      ? Object.keys(resultsData.section_scores).map(key => ({
          subject: key.replace(' Aptitude', '').replace(' Ability', '').replace(' Reasoning', ''),
          A: resultsData.section_scores[key],
          fullMark: 100
        }))
      : [];

    return (
      <div className="max-w-3xl mx-auto space-y-6 pt-6 text-left">
        
        {/* Outcome Header Banner */}
        {isTerminated ? (
          <GlassCard className="border-rose-500/20 bg-rose-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
            <XCircle className="w-12 h-12 text-rose-500 flex-shrink-0" />
            <div className="space-y-1">
              <h3 className="font-extrabold text-white text-base">Assessment Terminated (Disqualified)</h3>
              <p className="text-xs text-gray-400">
                The assessment was automatically ended due to exceeding the maximum limit of suspicious proctoring alerts.
              </p>
            </div>
            <Button onClick={() => navigate('/dashboard')} variant="outline" className="ml-auto text-xs py-1.5 px-4 shrink-0">
              Return to Dashboard
            </Button>
          </GlassCard>
        ) : isPassed ? (
          <GlassCard className="border-emerald-500/20 bg-emerald-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
            <CheckCircle className="w-12 h-12 text-emerald-400 flex-shrink-0" />
            <div className="space-y-1">
              <h3 className="font-extrabold text-white text-base">Assessment Passed! Score: {resultsData.overall_score}%</h3>
              <p className="text-xs text-gray-400">
                Excellent work! You have met the minimum aptitude criteria. Stage 5: Technical Interview is now unlocked.
              </p>
            </div>
            <Button onClick={() => navigate('/assessment')} variant="primary" className="ml-auto text-xs py-2 px-5 shrink-0 flex items-center gap-1.5">
              Proceed to Interview
              <ArrowRight className="w-4 h-4" />
            </Button>
          </GlassCard>
        ) : (
          <GlassCard className="border-rose-500/20 bg-rose-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
            <XCircle className="w-12 h-12 text-rose-400 flex-shrink-0" />
            <div className="space-y-1">
              <h3 className="font-extrabold text-white text-base">Assessment Ended. Score: {resultsData.overall_score}%</h3>
              <p className="text-xs text-gray-400">
                You did not meet the minimum required passing score of 60%. Your recruitment session is now locked.
              </p>
            </div>
            <Button onClick={() => navigate('/dashboard')} variant="outline" className="ml-auto text-xs py-1.5 px-4 shrink-0">
              Return to Dashboard
            </Button>
          </GlassCard>
        )}

        {/* Scores Visualizations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Section Score Radar */}
          <GlassCard hover={false} className="flex flex-col justify-center items-center h-80 border-white/5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 self-start">Aptitude Segment Fit</h4>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="85%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                  <PolarGrid stroke="rgba(255,255,255,0.05)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 10 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#4b5563', fontSize: 8 }} />
                  <Radar name="Candidate" dataKey="A" stroke={isPassed ? '#10b981' : '#f43f5e'} fill={isPassed ? '#10b981' : '#f43f5e'} fillOpacity={0.2} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <span className="text-xs text-gray-500">No chart data available</span>
            )}
          </GlassCard>

          {/* Details list */}
          <GlassCard hover={false} className="space-y-5 h-80 border-white/5 overflow-y-auto p-5">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Metrics Breakdown</h4>
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Correct Answers</span>
                <span className="text-base font-bold text-white mt-1">{resultsData.correct_answers} / 50</span>
              </div>
              <div className="p-3 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Accuracy Ratio</span>
                <span className="text-base font-bold text-white mt-1">{resultsData.accuracy}%</span>
              </div>
              <div className="p-3 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Time Spent</span>
                <span className="text-base font-bold text-white mt-1">
                  {Math.floor(resultsData.time_taken_seconds / 60)}m {resultsData.time_taken_seconds % 60}s
                </span>
              </div>
              <div className="p-3 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Warnings Registered</span>
                <span className={`text-base font-bold mt-1 ${warningCount > 0 ? 'text-rose-400' : 'text-gray-500'}`}>
                  {warningCount} warning(s)
                </span>
              </div>
            </div>

            {/* Strengths & Weaknesses analysis based on section scores */}
            <div className="space-y-2 border-t border-white/5 pt-4">
              <h5 className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Section Overview</h5>
              <div className="space-y-2 text-xs text-gray-400">
                {resultsData.section_scores && Object.keys(resultsData.section_scores).map((key, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <span>{key}</span>
                    <span className="font-bold text-white">{resultsData.section_scores[key]}%</span>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>

        </div>

      </div>
    );
  }

  return null;
};

export default AptitudeAssessment;
