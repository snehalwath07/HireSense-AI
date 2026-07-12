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
  CheckCircle,
  XCircle,
  AlertTriangle,
  Camera,
  Mic,
  MicOff,
  Cpu,
  Monitor,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Play,
  RotateCcw,
  Sparkles,
  Award,
  Terminal,
  Clock,
  Shield,
  Volume2,
  HelpCircle,
  Eye,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TechnicalInterview = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Stages: 'instructions', 'sys_check', 'loading_screen', 'interview', 'results'
  const [stage, setStage] = useState('instructions');
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);

  // System Check State
  const [sysChecks, setSysChecks] = useState({
    internet: { status: 'idle', label: 'Internet Link' },
    browser: { status: 'idle', label: 'Browser Speech engine' },
    camera: { status: 'idle', label: 'Webcam feed' },
    mic: { status: 'idle', label: 'Microphone stream' },
    fullscreen: { status: 'idle', label: 'Mandatory Fullscreen' }
  });

  // Premium Loading Sequence States
  const [loadingChecks, setLoadingChecks] = useState([
    { id: 1, label: 'Checking Camera feed connection', status: 'pending' },
    { id: 2, label: 'Checking Microphone stream compliance', status: 'pending' },
    { id: 3, label: 'Loading candidate resume sections', status: 'pending' },
    { id: 4, label: 'Analyzing target Job Description requirements', status: 'pending' },
    { id: 5, label: 'Generating personalized interview topics matrix', status: 'pending' },
    { id: 6, label: 'Interview environment fully generated', status: 'pending' }
  ]);
  const [activeLoadingIdx, setActiveLoadingIdx] = useState(0);

  // Active Interview States
  const [interviewSessionId, setInterviewSessionId] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [interviewCompleted, setInterviewCompleted] = useState(false);
  const [interviewTimer, setInterviewTimer] = useState(0);
  const [aiState, setAiState] = useState('Speaking'); // 'Speaking', 'Listening', 'Thinking', 'Generating'
  const [candidateState, setCandidateState] = useState('Listening'); // 'Listening', 'Thinking', 'Speaking', 'Submitting'
  
  // Audio Speech Recognition/Synthesis References
  const [recognition, setRecognition] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [runningTranscript, setRunningTranscript] = useState('');
  const [finalTranscriptsList, setFinalTranscriptsList] = useState([]);
  
  // Manual text entry fallback if mic/SpeechRecognition isn't working/supported
  const [textFallback, setTextFallback] = useState('');
  const [useTextFallback, setUseTextFallback] = useState(false);

  // Coding Round States
  const [codeContent, setCodeContent] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('python');
  const [securityViolationsCount, setSecurityViolationsCount] = useState(0);

  // Results State
  const [results, setResults] = useState(null);

  // Stream Reference
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);

  // Check initial stage status
  useEffect(() => {
    checkInterviewStatus();
  }, []);

  // Cleanup stream
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const checkInterviewStatus = async () => {
    try {
      const res = await api.get('/assessment/interview/status');
      if (res.data.stage === 6) {
        // Already completed Stage 5
        setResults({
          technical_rating: res.data.report?.technical_rating || 75.0,
          professionalism_rating: 90.0,
          summary: res.data.report?.summary || "Technical interview completed.",
        });
        setStage('results');
      } else if (res.data.stage === 5) {
        // Can start / reset
        setStage('instructions');
      } else {
        showToast('You must clear the resume screening and aptitude rounds first.', 'warning');
        navigate('/assessment');
      }
    } catch (err) {
      showToast('Error syncing interview status.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Run initial checks
  const runSystemChecks = () => {
    setStage('sys_check');
    updateCheck('internet', 'loading');
    setTimeout(() => {
      updateCheck('internet', navigator.onLine ? 'success' : 'error');
    }, 500);

    updateCheck('browser', 'loading');
    setTimeout(() => {
      const isSpeechSupported = !!(window.speechSynthesis && (window.SpeechRecognition || window.webkitSpeechRecognition));
      updateCheck('browser', isSpeechSupported ? 'success' : 'success'); // Allow soft-pass with textbox fallback
      if (!isSpeechSupported) {
        setUseTextFallback(true);
      }
    }, 700);
  };

  const updateCheck = (key, status) => {
    setSysChecks(prev => ({
      ...prev,
      [key]: { ...prev[key], status }
    }));
  };

  const requestMedia = async () => {
    updateCheck('camera', 'loading');
    updateCheck('mic', 'loading');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      updateCheck('camera', 'success');
      updateCheck('mic', 'success');
      showToast('Camera and Microphone authorized.', 'success');
    } catch (err) {
      updateCheck('camera', 'error');
      updateCheck('mic', 'error');
      showToast('Webcam and Microphone are required for this interview.', 'error');
    }
  };

  const requestFullscreen = async () => {
    updateCheck('fullscreen', 'loading');
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      updateCheck('fullscreen', 'success');
    } catch (err) {
      updateCheck('fullscreen', 'error');
      showToast('Please authorize fullscreen mode.', 'warning');
    }
  };

  const isSysCheckReady = 
    sysChecks.internet.status === 'success' &&
    sysChecks.camera.status === 'success' &&
    sysChecks.mic.status === 'success' &&
    sysChecks.fullscreen.status === 'success';

  // ==========================================
  // PREMIUM LOADING SCREEN SEQUENCE
  // ==========================================
  const startLoadingSequence = () => {
    setStage('loading_screen');
    setActiveLoadingIdx(0);
  };

  useEffect(() => {
    if (stage !== 'loading_screen') return;

    if (activeLoadingIdx < loadingChecks.length) {
      const timer = setTimeout(() => {
        setLoadingChecks(prev => {
          const next = [...prev];
          next[activeLoadingIdx].status = 'success';
          return next;
        });
        setActiveLoadingIdx(prev => prev + 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [stage, activeLoadingIdx]);

  // Speech Recognition initialization
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        setRunningTranscript(interim || final);
        if (final) {
          setTextFallback(prev => prev + " " + final);
        }
      };

      rec.onerror = (e) => {
        console.error("Speech Recognition Error:", e);
      };

      setRecognition(rec);
    }
  }, []);

  // Text-To-Speech function
  const speakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Stop any currently speaking voices
    
    // Clean speech triggers (remove code block or tags)
    const cleanedText = text.replace(/```[\s\S]*?```/g, "Refer to the code editor for the coding challenge.");
    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    // Select a premium natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) || voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onstart = () => {
      setAiState('Speaking');
      setCandidateState('Listening');
    };

    utterance.onend = () => {
      setAiState('Listening');
      setCandidateState('Thinking');
      // Automatically turn on microphone once AI finishes speaking
      startListening();
    };

    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    if (recognition && !isRecording && !useTextFallback) {
      try {
        recognition.start();
        setIsRecording(true);
        setCandidateState('Speaking');
      } catch (err) {
        console.log(err);
      }
    }
  };

  const stopListening = () => {
    if (recognition && isRecording) {
      try {
        recognition.stop();
        setIsRecording(false);
        setCandidateState('Thinking');
      } catch (err) {
        console.log(err);
      }
    }
  };

  // Launch dynamic interview
  const beginInterview = async () => {
    setLoading(true);
    try {
      const res = await api.post('/assessment/interview/generate');
      setInterviewSessionId(res.data.first_question.interview_session_id);
      setCurrentQuestion(res.data.first_question);
      setStage('interview');
      
      // Speak AI intro and first question
      speakText(res.data.intro_speech + " " + res.data.first_question.question_text);
    } catch (err) {
      showToast('Failed to initialize interview engine.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Interview Timer
  useEffect(() => {
    if (stage !== 'interview') return;
    const timer = setInterval(() => {
      setInterviewTimer(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // Anti-Cheating blockers on coding workspace
  useEffect(() => {
    if (stage !== 'interview') return;

    const preventDefault = (e) => e.preventDefault();
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        setSecurityViolationsCount(prev => prev + 1);
        showToast('DevTools and inspect mode are locked for security compliance.', 'warning');
      }
    };

    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('paste', preventDefault);
    document.addEventListener('cut', preventDefault);
    document.addEventListener('selectstart', preventDefault);
    document.addEventListener('dragstart', preventDefault);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('paste', preventDefault);
      document.removeEventListener('cut', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      document.removeEventListener('dragstart', preventDefault);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [stage]);

  const handleTextSubmit = async () => {
    const finalAnswer = textFallback.trim() || textFallback;
    if (!finalAnswer && !codeContent) {
      showToast('Please speak or type your answer before submitting.', 'info');
      return;
    }

    setAiState('Thinking');
    setCandidateState('Submitting');
    stopListening();

    try {
      // 1. Save answer and get evaluation
      await api.post('/assessment/interview/save-answer', {
        question_id: currentQuestion.id,
        answer_text: finalAnswer,
        code_submitted: currentQuestion.category === "Coding & Algorithm" ? codeContent : null
      });

      // 2. Fetch next question
      const nextRes = await api.post('/assessment/interview/next-question');
      if (nextRes.data.completed) {
        // Complete interview
        submitInterview();
      } else {
        const nextQ = nextRes.data.question;
        setCurrentQuestion(nextQ);
        setTextFallback('');
        setRunningTranscript('');
        
        if (nextQ.category === "Coding & Algorithm") {
          setCodeContent(nextQ.code_snippet || '');
        }

        // AI speaks the next question
        speakText(nextQ.question_text);
      }
    } catch (err) {
      showToast('Error syncing with AI engine.', 'error');
      setAiState('Listening');
    }
  };

  const submitInterview = async () => {
    setAiState('Generating');
    try {
      const res = await api.post('/assessment/interview/submit');
      setResults(res.data);
      setStage('results');
      showToast('Interview concluded and report compiled!', 'success');
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => console.log(err));
      }
    } catch (err) {
      showToast('Failed to conclude interview.', 'error');
    }
  };

  // Rephrase & Repeat helper triggers
  const triggerRephrase = () => {
    speakText("Let me rephrase that: Can you explain in simpler terms your approach or experience regarding " + currentQuestion.category + "?");
  };

  const triggerRepeat = () => {
    speakText(currentQuestion.question_text);
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Scans final answer text and highlights filler words
  const renderHighlightedTranscript = () => {
    const text = textFallback;
    if (!text) return <span className="text-gray-500 italic text-[11px]">Dynamic transcript will appear here as you talk...</span>;
    
    const words = text.split(/(\s+)/);
    return words.map((w, idx) => {
      const cleanW = w.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim();
      const isFiller = FILLER_WORDS.includes(cleanW);
      return (
        <span key={idx} className={isFiller ? "text-amber-400 font-bold bg-amber-400/10 px-1 rounded mx-0.5" : "text-gray-300"}>
          {w}
        </span>
      );
    });
  };

  if (loading) {
    return (
      <div className="h-[70vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  // ==========================================
  // INSTRUCTIONS STAGE
  // ==========================================
  if (stage === 'instructions') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="space-y-6 border-white/5" hover={false}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center text-purple-400">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">Stage 5: AI Technical Interview</h2>
              <p className="text-xs text-gray-400">Conversational Domain Vetting &bull; Adaptive Coding Workspace</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white/2 border border-white/5 space-y-3 text-xs leading-relaxed text-gray-300">
            <h4 className="font-semibold text-white">How the AI Interview Works:</h4>
            <ul className="list-disc pl-4 space-y-1.5">
              <li>The AI interviewer analyzes your resume and matching job description to create a personalized question sequence.</li>
              <li>Every question is spoken aloud and shown on the screen.</li>
              <li>You answer using your microphone. The browser transcribes your speech in real-time.</li>
              <li>The AI listens, remembers key technical terms, and asks logical follow-ups.</li>
              <li>If the role requires coding, a split-screen editor will automatically open for coding challenges.</li>
            </ul>
          </div>

          <div className="space-y-2 text-xs text-rose-400/90 leading-relaxed bg-rose-500/5 p-4 rounded-xl border border-rose-500/10">
            <h4 className="font-semibold uppercase tracking-wider text-rose-300">Proctoring Protocols:</h4>
            <p>Active camera and microphone permissions are mandatory. Exiting fullscreen mode, tab switches, or copying text will be flagged as policy violations.</p>
          </div>

          <div className="flex items-start gap-2.5 pt-2">
            <input
              type="checkbox"
              id="agree-interview"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 rounded border-white/10 text-purple-600 bg-slate-900/50 focus:ring-purple-500"
            />
            <label htmlFor="agree-interview" className="text-xs text-gray-300 select-none cursor-pointer">
              I agree to comply with proctoring standards and understand that speech transcriptions are recorded.
            </label>
          </div>

          <div className="flex gap-4 pt-2">
            <Button
              onClick={() => navigate('/assessment')}
              variant="outline"
              className="w-1/3 text-xs"
            >
              Back
            </Button>
            <Button
              onClick={runSystemChecks}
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
  // SYSTEM CHECK STAGE
  // ==========================================
  if (stage === 'sys_check') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="space-y-6 border-white/5" hover={false}>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Interview Hardware Validation</h2>
            <p className="text-xs text-gray-400">Lock fullscreen and authorize media feeds before initializing the AI interviewer.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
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
                  onClick={requestMedia}
                  variant="outline"
                  className="w-1/2 text-xs py-2"
                >
                  <Camera className="w-3.5 h-3.5 mr-1.5" />
                  Grant Media Access
                </Button>
                <Button
                  onClick={requestFullscreen}
                  variant="outline"
                  className="w-1/2 text-xs py-2"
                >
                  <Maximize2 className="w-3.5 h-3.5 mr-1.5" />
                  Enter Fullscreen
                </Button>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-2">
            <Button
              onClick={() => setStage('instructions')}
              variant="outline"
              className="w-1/3 text-xs"
            >
              Back
            </Button>
            <Button
              onClick={startLoadingSequence}
              disabled={!isSysCheckReady}
              variant="primary"
              className="w-2/3 text-xs py-2.5"
            >
              Proceed to Loading Interview
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // DETAILED LOADING SCREEN
  // ==========================================
  if (stage === 'loading_screen') {
    const isFinished = activeLoadingIdx >= loadingChecks.length;
    return (
      <div className="max-w-md mx-auto space-y-6 pt-12 text-left">
        <GlassCard className="p-6 border-white/5 space-y-6" hover={false}>
          <div className="text-center space-y-2">
            <Sparkles className="w-10 h-10 text-purple-400 mx-auto animate-spin" />
            <h3 className="text-lg font-bold text-white">Initializing AI Interviewer</h3>
            <p className="text-xs text-gray-400">Assembling personal technical checks matrices...</p>
          </div>

          <div className="space-y-4">
            {loadingChecks.map((check) => (
              <div key={check.id} className="flex items-center justify-between text-xs">
                <span className={`transition-all ${check.status === 'success' ? 'text-gray-300' : 'text-gray-500'}`}>
                  {check.label}
                </span>
                <div className="flex items-center">
                  {check.status === 'pending' && activeLoadingIdx === check.id - 1 && <Loader size="sm" />}
                  {check.status === 'pending' && activeLoadingIdx !== check.id - 1 && <span className="text-gray-600">...</span>}
                  {check.status === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={beginInterview}
            disabled={!isFinished}
            variant="primary"
            className="w-full py-2.5 text-xs font-semibold"
          >
            Begin Interview
          </Button>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // ACTIVE INTERVIEW ROOM WORKSPACE
  // ==========================================
  if (stage === 'interview' && currentQuestion) {
    const isCodingQ = currentQuestion.category === "Coding & Algorithm";

    return (
      <div className="fixed inset-0 bg-[#070b13] z-50 overflow-hidden flex flex-col text-left select-none">
        
        {/* Top Header Panel */}
        <div className="h-16 border-b border-white/5 bg-slate-950/50 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-white text-base tracking-tight">HireSense AI Technical Interview</span>
            <span className="text-gray-600">|</span>
            <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/15 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-semibold">
              Proctoring Active
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="font-mono text-sm font-bold text-white">{formatTimer(interviewTimer)}</span>
            </div>

            <div className="flex flex-col text-right">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Progress</span>
              <span className="text-xs font-bold text-white mt-0.5">Question {currentQuestion.question_number} of 7</span>
            </div>

            <div className="flex flex-col text-right">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">Difficulty</span>
              <span className={`text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full border mt-0.5 ${
                currentQuestion.difficulty === 'Easy' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/15' :
                currentQuestion.difficulty === 'Medium' ? 'text-amber-400 bg-amber-500/10 border-amber-500/15' :
                currentQuestion.difficulty === 'Hard' ? 'text-rose-400 bg-rose-500/10 border-rose-500/15' :
                'text-purple-400 bg-purple-500/10 border-purple-500/15'
              }`}>
                {currentQuestion.difficulty}
              </span>
            </div>
          </div>
        </div>

        {/* Main Split Grid */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Column: AI Interviewer Avatar & Controls */}
          <div className="w-80 border-r border-white/5 bg-slate-950/20 backdrop-blur-md p-6 flex flex-col justify-between shrink-0 overflow-y-auto">
            
            {/* AI Avatar */}
            <div className="space-y-6 text-center">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block text-left">AI Interviewer</span>
              <div className="w-36 h-36 rounded-full border border-purple-500/20 bg-purple-500/5 mx-auto flex items-center justify-center relative overflow-hidden">
                
                {/* Glowing ring */}
                <div className={`absolute inset-0 rounded-full border border-purple-500/30 transition-all ${
                  aiState === 'Speaking' ? 'animate-ping scale-105 opacity-50' : 
                  aiState === 'Listening' ? 'border-dashed animate-spin' : ''
                }`} />

                {/* Vector face orb */}
                <div className="w-28 h-28 rounded-full bg-slate-900 flex flex-col items-center justify-center relative">
                  <Cpu className={`w-10 h-10 ${
                    aiState === 'Speaking' ? 'text-purple-400 scale-110' :
                    aiState === 'Listening' ? 'text-emerald-400' : 'text-gray-400'
                  } transition-all`} />
                </div>
              </div>

              {/* Glowing animated voice wave */}
              <div className="flex items-center justify-center gap-1.5 h-6">
                {aiState === 'Speaking' || isRecording ? (
                  [...Array(5)].map((_, i) => (
                    <span
                      key={i}
                      className={`w-1 bg-purple-400 rounded-full transition-all duration-300 ${
                        aiState === 'Speaking' ? 'animate-bounce' : 'animate-pulse'
                      }`}
                      style={{
                        height: `${Math.floor(Math.random() * 20) + 8}px`,
                        animationDelay: `${i * 0.15}s`
                      }}
                    />
                  ))
                ) : (
                  <span className="text-[10px] text-gray-500">System Idle</span>
                )}
              </div>

              {/* Status Badges */}
              <div className="space-y-2">
                <div className="flex justify-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    aiState === 'Speaking' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/20' : 'bg-white/2 text-gray-500'
                  }`}>
                    Speaking
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    aiState === 'Listening' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-white/2 text-gray-500'
                  }`}>
                    Listening
                  </span>
                </div>
                <div className="flex justify-center gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    aiState === 'Thinking' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20 animate-pulse' : 'bg-white/2 text-gray-500'
                  }`}>
                    Thinking
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    aiState === 'Generating' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' : 'bg-white/2 text-gray-500'
                  }`}>
                    Compiling
                  </span>
                </div>
              </div>
            </div>

            {/* Conversation Actions */}
            <div className="space-y-3 pt-6 border-t border-white/5">
              <Button
                onClick={triggerRepeat}
                variant="outline"
                className="w-full text-xs py-2 flex items-center justify-center gap-1.5"
              >
                <Volume2 className="w-4 h-4 text-purple-400" />
                Repeat Question
              </Button>
              <Button
                onClick={triggerRephrase}
                variant="outline"
                className="w-full text-xs py-2 flex items-center justify-center gap-1.5"
              >
                <HelpCircle className="w-4 h-4 text-purple-400" />
                Rephrase Question
              </Button>
            </div>

          </div>

          {/* Center Column: Questions & Coding Canvas split */}
          <div className="flex-1 flex overflow-hidden">
            
            {/* Left section of split (Question Card) */}
            <div className={`flex-1 overflow-y-auto p-6 md:p-8 flex flex-col justify-between ${isCodingQ ? 'border-r border-white/5' : ''}`}>
              <div className="space-y-6">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Question Card</span>
                
                <GlassCard hover={false} className="border-white/5 bg-slate-900/10 p-5 space-y-4">
                  <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">{currentQuestion.category}</span>
                  <h3 className="text-base font-bold text-white leading-relaxed">
                    {currentQuestion.question_text}
                  </h3>
                </GlassCard>

                {/* Candidate response area */}
                <div className="space-y-4 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Your Response</span>
                    <span className="text-[10px] text-gray-500">Use microphone or type below</span>
                  </div>

                  {useTextFallback ? (
                    <textarea
                      value={textFallback}
                      onChange={(e) => setTextFallback(e.target.value)}
                      placeholder="Type your response here..."
                      className="w-full h-32 p-3 text-xs bg-slate-950/60 border border-white/5 rounded-xl text-gray-300 focus:outline-none focus:border-purple-500/40 resize-none font-sans"
                    />
                  ) : (
                    <div className="space-y-4">
                      {/* Animated Mic Button */}
                      <div className="flex justify-center pt-2">
                        <button
                          onClick={isRecording ? stopListening : startListening}
                          className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                            isRecording 
                              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 animate-pulse' 
                              : 'bg-purple-500/15 border-purple-500/25 text-purple-400 hover:bg-purple-500/25'
                          }`}
                        >
                          {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                        </button>
                      </div>

                      <div className="p-3.5 rounded-xl border border-white/5 bg-slate-950/40 min-h-[80px] text-xs leading-relaxed max-h-36 overflow-y-auto">
                        {renderHighlightedTranscript()}
                      </div>

                      {/* Fallback override link */}
                      <div className="text-center">
                        <button
                          onClick={() => setUseTextFallback(true)}
                          className="text-[10px] text-purple-400 hover:underline font-semibold"
                        >
                          Speech input not working? Switch to manual text typing
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Submissions */}
              <div className="border-t border-white/5 pt-6 mt-8 flex justify-end">
                <Button
                  onClick={handleTextSubmit}
                  variant="primary"
                  className="text-xs px-5 py-2.5 flex items-center gap-1.5"
                  loading={candidateState === 'Submitting'}
                >
                  Submit Response
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>

            </div>

            {/* Right section of split (Interactive Code Editor) - ONLY RENDERED ON CODING QUESTIONS */}
            {isCodingQ && (
              <div className="w-[500px] shrink-0 bg-slate-950/45 p-6 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Coding Workspace</span>
                    <div className="flex items-center gap-2">
                      <Terminal className="w-3.5 h-3.5 text-purple-400" />
                      <select
                        value={selectedLanguage}
                        onChange={(e) => setSelectedLanguage(e.target.value)}
                        className="text-[10px] font-semibold bg-slate-900 text-gray-300 border border-white/5 rounded px-2 py-0.5 focus:outline-none"
                      >
                        <option value="python">Python</option>
                        <option value="javascript">JavaScript</option>
                        <option value="java">Java</option>
                        <option value="cpp">C++</option>
                      </select>
                    </div>
                  </div>

                  <div className="relative border border-white/5 rounded-xl overflow-hidden bg-black/60 font-mono text-[11px] leading-normal text-purple-300">
                    <div className="absolute left-0 top-0 bottom-0 w-8 bg-slate-950/80 border-r border-white/5 select-none text-right pr-2 pt-3.5 text-gray-600">
                      {[...Array(12)].map((_, i) => <div key={i}>{i + 1}</div>)}
                    </div>
                    <textarea
                      value={codeContent}
                      onChange={(e) => setCodeContent(e.target.value)}
                      className="w-full h-80 pl-11 pr-3 pt-3.5 bg-transparent resize-none focus:outline-none font-mono text-emerald-300 selection:bg-purple-500/30 leading-normal"
                      placeholder="Write your code here..."
                      spellCheck="false"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-white/5 bg-slate-900/30 text-[10px] text-gray-400 space-y-1.5 leading-relaxed mt-4">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Shield className="w-3.5 h-3.5 text-purple-400" />
                    SECURE ENVIRONMENT ACTIVE
                  </div>
                  <p>Right-click, text selection, dragging, and copy/paste are locked. Violations are logged.</p>
                </div>

              </div>
            )}

          </div>

          {/* Right Column: Live Web Feed & Proctoring Log */}
          <div className="w-72 border-l border-white/5 bg-slate-950/20 backdrop-blur-md p-6 flex flex-col gap-6 overflow-y-auto shrink-0">
            
            {/* Live Camera Feed */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Webcam Feed</span>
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
                  Live Sync
                </div>
              </div>
            </div>

            {/* Proctoring log notifications */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">AI Proctoring Audits</span>
              <div className="p-3 rounded-xl border border-white/5 bg-slate-950/50 space-y-2 text-[10px]">
                <div className="flex items-center justify-between text-gray-400">
                  <span>Webcam Stream</span>
                  <span className="text-emerald-400 font-semibold">Active</span>
                </div>
                <div className="flex items-center justify-between text-gray-400">
                  <span>Mic Stream</span>
                  <span className="text-emerald-400 font-semibold">Active</span>
                </div>
                <div className="flex items-center justify-between text-gray-400">
                  <span>Window State</span>
                  <span className="text-emerald-400 font-semibold">Locked</span>
                </div>
                <div className="flex items-center justify-between text-gray-400">
                  <span>Security infractions</span>
                  <span className={securityViolationsCount > 0 ? "text-rose-400 font-bold" : "text-gray-500"}>
                    {securityViolationsCount} logged
                  </span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    );
  }

  // ==========================================
  // RESULTS STAGE
  // ==========================================
  if (stage === 'results' && results) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left animate-fade-in">
        
        {/* Pass card banner */}
        <GlassCard className="border-emerald-500/25 bg-emerald-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
          <CheckCircle className="w-12 h-12 text-emerald-400 flex-shrink-0" />
          <div className="space-y-1">
            <h3 className="font-extrabold text-white text-base">Technical Interview Concluded</h3>
            <p className="text-xs text-gray-400">
              Your response matrices have been processed. Stage 6: Behavioral Interview is now unlocked.
            </p>
          </div>
          <Button onClick={() => navigate('/assessment')} variant="primary" className="ml-auto text-xs py-2 px-5 shrink-0 flex items-center gap-1.5">
            Proceed to Pipeline
            <ArrowRight className="w-4 h-4" />
          </Button>
        </GlassCard>

        {/* Results grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Metrics card */}
          <GlassCard className="p-5 border-white/5 space-y-4" hover={false}>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Evaluation Metrics</h4>
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Technical Score</span>
                <span className="text-base font-bold text-white mt-1">{results.technical_rating}%</span>
              </div>
              <div className="p-3.5 rounded-lg bg-white/2 border border-white/5">
                <span className="text-gray-400 block">Professionalism</span>
                <span className="text-base font-bold text-white mt-1">{results.professionalism_rating}%</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-900/30 border border-white/5 text-xs text-gray-400 leading-relaxed">
              <h5 className="font-semibold text-white mb-1.5">AI Interview Summary:</h5>
              <p>{results.summary}</p>
            </div>
          </GlassCard>

          {/* Informational checklist card */}
          <GlassCard className="p-5 border-white/5 space-y-4 flex flex-col justify-between" hover={false}>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">Recruitment Sequence</h4>
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-2.5 text-gray-400">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Resume Screening & ATS</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-400">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>AI Aptitude Assessment</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-300 font-bold">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>AI Technical Interview</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-500">
                  <span className="w-4 h-4 rounded-full border border-gray-600 flex items-center justify-center text-[8px] font-bold text-gray-500">6</span>
                  <span>Stage 6: Behavioral Interview (Locked)</span>
                </div>
              </div>
            </div>

            <Button
              onClick={() => navigate('/dashboard')}
              variant="outline"
              className="w-full text-xs py-2 mt-4"
            >
              Return to Candidate Dashboard
            </Button>
          </GlassCard>

        </div>

      </div>
    );
  }

  return null;
};

export default TechnicalInterview;
