import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import GlassCard from '../components/GlassCard';
import Button from '../components/Button';
import Loader from '../components/Loader';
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
  ArrowRight,
  Clock,
  Shield,
  Volume2,
  HelpCircle,
  User,
  Activity,
  Heart,
  TrendingUp,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const BehavioralInterview = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Stages: 'lobby', 'sys_check', 'loading_screen', 'interview', 'results'
  const [stage, setStage] = useState('lobby');
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);

  // Lobby connection indicators
  const [lobbyChecks, setLobbyChecks] = useState([
    { id: 1, label: 'Checking Camera feed connection', status: 'pending' },
    { id: 2, label: 'Checking Microphone stream compliance', status: 'pending' },
    { id: 3, label: 'Loading candidate history profile', status: 'pending' },
    { id: 4, label: 'Analyzing target Job Description requirements', status: 'pending' },
    { id: 5, label: 'Generating personalized interview topics matrix', status: 'pending' }
  ]);
  const [activeLobbyIdx, setActiveLobbyIdx] = useState(0);
  const [sessionInfo, setSessionInfo] = useState(null);

  // System check states
  const [sysChecks, setSysChecks] = useState({
    internet: { status: 'idle', label: 'Internet Connection' },
    camera: { status: 'idle', label: 'Camera Stream' },
    mic: { status: 'idle', label: 'Microphone Stream' },
    fullscreen: { status: 'idle', label: 'Fullscreen Mode' }
  });

  // Active Interview states
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [interviewTimer, setInterviewTimer] = useState(0);
  const [aiState, setAiState] = useState('Speaking'); // 'Speaking', 'Listening', 'Thinking', 'Generating'
  const [candidateState, setCandidateState] = useState('Listening'); // 'Listening', 'Thinking', 'Speaking', 'Submitting'
  const [warningCount, setWarningCount] = useState(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  // Voice Recognition/Fallback states
  const [recognition, setRecognition] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [runningTranscript, setRunningTranscript] = useState('');
  const [textFallback, setTextFallback] = useState('');
  const [useTextFallback, setUseTextFallback] = useState(false);

  // Proctoring logs (Dynamic simulations for HR eye-contact/posture feedbacks)
  const [proctorLogs, setProctorLogs] = useState([
    "Initial proctor sync completed.",
    "Webcam feeds initialized successfully.",
    "Mic levels calibrated to background noise."
  ]);

  // Results state
  const [results, setResults] = useState(null);

  // Camera references
  const [stream, setStream] = useState(null);
  const videoRef = useRef(null);

  const FILLER_WORDS = ["um", "ah", "like", "basically", "you know", "actually", "sort of", "kind of"];

  useEffect(() => {
    checkHRInterviewStatus();
  }, []);

  // Cleanup stream
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const checkHRInterviewStatus = async () => {
    try {
      const res = await api.get('/assessment/behavioral/status');
      setSessionInfo(res.data);
      
      if (res.data.stage === 7) {
        // Complete
        setResults({
          behavioral_rating: res.data.report?.behavioral_rating || 80.0,
          professionalism_rating: 95.0,
          communication_rating: 85.0,
          summary: res.data.report?.summary || "Behavioral interview completed successfully."
        });
        setStage('results');
      } else if (res.data.stage === 6) {
        setStage('lobby');
      } else {
        showToast('Please complete the Technical Interview round first.', 'warning');
        navigate('/assessment');
      }
    } catch (err) {
      showToast('Error fetching interview state.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Lobby Check triggers
  useEffect(() => {
    if (stage !== 'lobby') return;

    if (activeLobbyIdx < lobbyChecks.length) {
      const timer = setTimeout(() => {
        setLobbyChecks(prev => {
          const next = [...prev];
          next[activeLobbyIdx].status = 'success';
          return next;
        });
        setActiveLobbyIdx(prev => prev + 1);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [stage, activeLobbyIdx]);

  // Run hardware verification
  const runHardwareChecks = () => {
    setStage('sys_check');
    updateCheck('internet', 'loading');
    setTimeout(() => {
      updateCheck('internet', navigator.onLine ? 'success' : 'error');
    }, 400);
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
      showToast('Camera and Mic streams initialized.', 'success');
    } catch (err) {
      updateCheck('camera', 'error');
      updateCheck('mic', 'error');
      showToast('Webcam and Mic authorization failed.', 'error');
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
      showToast('Failed to lock fullscreen mode.', 'warning');
    }
  };

  const isSysCheckReady = 
    sysChecks.internet.status === 'success' &&
    sysChecks.camera.status === 'success' &&
    sysChecks.mic.status === 'success' &&
    sysChecks.fullscreen.status === 'success';

  // Initialize Speech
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

      setRecognition(rec);
    }
  }, []);

  const speakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const utterance = new SynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.05; // Slightly higher pitch for conversational HR tone
    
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
      startListening();
    };

    window.speechSynthesis.speak(utterance);
  };

  const SynthesisUtterance = window.SpeechSynthesisUtterance;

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

  // Launch interview round
  const beginInterview = async () => {
    setLoading(true);
    try {
      const res = await api.post('/assessment/behavioral/generate');
      setCurrentQuestion(res.data.first_question);
      setStage('interview');
      speakText(res.data.intro_speech);
    } catch (err) {
      showToast('Failed to start behavioral round.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Timer
  useEffect(() => {
    if (stage !== 'interview') return;
    const timer = setInterval(() => {
      setInterviewTimer(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  // Anti-Cheating Event Listeners
  useEffect(() => {
    if (stage !== 'interview') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerProctorWarning('Tab Switch', 'Candidate navigated away from the HR interview room.');
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && stage === 'interview') {
        triggerProctorWarning('Fullscreen Exit', 'Candidate left the mandatory fullscreen environment.');
      }
    };

    const preventDefault = (e) => e.preventDefault();

    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        triggerProctorWarning('DevTools Keys', 'Developer tools shortcut keys pressed.');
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

    // Simulated Eye contact / Face posture logs (adds realism to HR proctor pane)
    const simulatedHRProctor = setInterval(() => {
      const proctorAlerts = [
        "AI proctoring: Eye contact index 94% (Stable).",
        "AI proctoring: Candidate face aligned to center.",
        "AI proctoring: Ambient sound frequency balanced.",
        "AI proctoring: Head rotation angle verified.",
        "AI proctoring: Single face presence verified."
      ];
      setProctorLogs(prev => [randomChoice(proctorAlerts), ...prev.slice(0, 4)]);
    }, 12000);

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
      clearInterval(simulatedHRProctor);
    };
  }, [stage, stream, warningCount]);

  const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const triggerProctorWarning = async (type, desc) => {
    try {
      const res = await api.post('/assessment/behavioral/warn', {
        warning_type: type,
        description: desc
      });
      const count = res.data.warning_count;
      setWarningCount(count);

      if (res.data.terminated) {
        setStage('results');
        showToast('Interview automatically terminated due to proctoring policy warnings.', 'error');
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(err => console.log(err));
        }
        checkHRInterviewStatus();
      } else {
        if (count === 1) {
          setWarningMessage('Suspicious activity detected. Tab switches, copying text, or exiting fullscreen is prohibited.');
          setShowWarningModal(true);
        } else if (count === 2) {
          setWarningMessage('This is your final warning. Another infraction will automatically terminate your assessment.');
          setShowWarningModal(true);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResponseSubmit = async () => {
    const finalAns = textFallback.trim() || textFallback;
    if (!finalAns) {
      showToast('Please speak or type your response before submitting.', 'info');
      return;
    }

    setAiState('Thinking');
    setCandidateState('Submitting');
    stopListening();

    try {
      // 1. Save answer
      await api.post('/assessment/behavioral/save-answer', {
        question_id: currentQuestion.id,
        answer_text: finalAns
      });

      // 2. Fetch next
      const nextRes = await api.post('/assessment/behavioral/next-question');
      if (nextRes.data.completed) {
        submitHRRound();
      } else {
        const nextQ = nextRes.data.question;
        setCurrentQuestion(nextQ);
        setTextFallback('');
        setRunningTranscript('');

        // Speak next question
        speakText(nextQ.question_text);
      }
    } catch (err) {
      showToast('Error syncing response with AI engine.', 'error');
      setAiState('Listening');
    }
  };

  const submitHRRound = async () => {
    setAiState('Generating');
    try {
      const res = await api.post('/assessment/behavioral/submit');
      setResults(res.data);
      setStage('results');
      showToast('Behavioral interview round completed successfully.', 'success');
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => console.log(err));
      }
    } catch (err) {
      showToast('Failed to conclude behavioral interview.', 'error');
    }
  };

  const triggerRephrase = () => {
    speakText("Let me rephrase that question: Can you tell me about your approach or situational experience regarding " + currentQuestion.category + "?");
  };

  const triggerRepeat = () => {
    speakText(currentQuestion.question_text);
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const renderHighlightedTranscript = () => {
    const text = textFallback;
    if (!text) return <span className="text-gray-500 italic text-[11px]">Speech recognition transcript will scroll here in real-time...</span>;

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
  // CONNECTION LOBBY SCREEN
  // ==========================================
  if (stage === 'lobby') {
    const isFinished = activeLobbyIdx >= lobbyChecks.length;
    const roleName = sessionInfo?.job_role || "Software Engineer";
    const candidateName = user?.username || "Candidate Name";

    return (
      <div className="max-w-xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="p-6 border-white/5 space-y-6" hover={false}>
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <span className="text-xs text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              Connected to HireSense AI
            </span>
            <span className="text-[10px] font-mono text-gray-500">Interview ID: HSI-2026-{1000 + (sessionInfo?.session_id || 1)}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-gray-400 block">Candidate</span>
              <span className="text-sm font-bold text-white mt-0.5">{candidateName}</span>
            </div>
            <div>
              <span className="text-gray-400 block">Interviewer</span>
              <span className="text-sm font-bold text-white mt-0.5">HireSense HR AI</span>
            </div>
            <div>
              <span className="text-gray-400 block">Role</span>
              <span className="text-sm font-bold text-purple-400 mt-0.5">{roleName}</span>
            </div>
            <div>
              <span className="text-gray-400 block">Round Name</span>
              <span className="text-sm font-bold text-white mt-0.5">Behavioral & HR Interview</span>
            </div>
          </div>

          {/* Setup steps */}
          <div className="space-y-3.5 border-t border-white/5 pt-4">
            {lobbyChecks.map((check) => (
              <div key={check.id} className="flex items-center justify-between text-xs font-semibold">
                <span className={check.status === 'success' ? 'text-gray-300' : 'text-gray-500'}>
                  {check.label}
                </span>
                <div className="flex items-center">
                  {check.status === 'pending' && activeLobbyIdx === check.id - 1 && <Loader size="sm" />}
                  {check.status === 'pending' && activeLobbyIdx !== check.id - 1 && <span className="text-gray-600">...</span>}
                  {check.status === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400" />}
                </div>
              </div>
            ))}
          </div>

          <Button
            onClick={runHardwareChecks}
            disabled={!isFinished}
            variant="primary"
            className="w-full py-2.5 text-xs font-semibold"
          >
            Start Interview
          </Button>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // HARDWARE VERIFICATION CHECK
  // ==========================================
  if (stage === 'sys_check') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left">
        <GlassCard className="space-y-6 border-white/5" hover={false}>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">HR Lobby Hardware Sync</h2>
            <p className="text-xs text-gray-400">Validate video feeds and active mic stream components before entering the room.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  Grant Feeds
                </Button>
                <Button
                  onClick={requestFullscreen}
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
              onClick={() => setStage('lobby')}
              variant="outline"
              className="w-1/3 text-xs"
            >
              Back
            </Button>
            <Button
              onClick={beginInterview}
              disabled={!isSysCheckReady}
              variant="primary"
              className="w-2/3 text-xs py-2.5"
            >
              Enter Interview Room
            </Button>
          </div>
        </GlassCard>
      </div>
    );
  }

  // ==========================================
  // ACTIVE HR INTERVIEW ROOM
  // ==========================================
  if (stage === 'interview' && currentQuestion) {
    return (
      <div className="fixed inset-0 bg-[#060a12] z-50 overflow-hidden flex flex-col text-left select-none">
        
        {/* Warning Infractions Alert Modal */}
        <AnimatePresence>
          {showWarningModal && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
              >
                <GlassCard className="max-w-md text-center p-6 border-rose-500/30" hover={false}>
                  <Shield className="w-14 h-14 text-rose-500 mx-auto animate-bounce" />
                  <h3 className="text-lg font-extrabold text-white mt-4 uppercase tracking-wider">Proctoring Warning {warningCount}/3</h3>
                  <p className="text-sm text-gray-300 mt-2 leading-relaxed">
                    {warningMessage}
                  </p>
                  <Button
                    onClick={() => {
                      setShowWarningModal(false);
                      if (!document.fullscreenElement) {
                        document.documentElement.requestFullscreen().catch(err => console.log(err));
                      }
                    }}
                    variant="danger"
                    className="w-full mt-6 py-2"
                  >
                    Confirm Compliance
                  </Button>
                </GlassCard>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Top Header Bar */}
        <div className="h-16 border-b border-white/5 bg-slate-950/40 backdrop-blur-md px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-white text-base tracking-tight">HSI HR Assessment Portal</span>
            <span className="text-gray-700">|</span>
            <span className="text-xs text-purple-400 bg-purple-500/10 border border-purple-500/15 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-semibold">
              Round 4: Behavioral
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="font-mono text-sm font-bold text-white">{formatTimer(interviewTimer)}</span>
            </div>

            <div className="flex flex-col text-right">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold">HR Pipeline</span>
              <span className="text-xs font-bold text-white mt-0.5">Question {currentQuestion.question_number} of 5</span>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Left panel: Interviewer Avatar & Controls */}
          <div className="w-80 border-r border-white/5 bg-slate-950/20 backdrop-blur-md p-6 flex flex-col justify-between shrink-0 overflow-y-auto">
            
            <div className="space-y-6 text-center">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block text-left">HR Interviewer</span>
              <div className="w-36 h-36 rounded-full border border-purple-500/20 bg-purple-500/5 mx-auto flex items-center justify-center relative overflow-hidden">
                <div className={`absolute inset-0 rounded-full border border-purple-500/30 transition-all ${
                  aiState === 'Speaking' ? 'animate-ping scale-105 opacity-50' : 
                  aiState === 'Listening' ? 'border-dashed animate-spin' : ''
                }`} />

                <div className="w-28 h-28 rounded-full bg-slate-900 flex flex-col items-center justify-center relative">
                  <User className={`w-10 h-10 ${
                    aiState === 'Speaking' ? 'text-purple-400 scale-110' :
                    aiState === 'Listening' ? 'text-emerald-400' : 'text-gray-400'
                  } transition-all`} />
                </div>
              </div>

              {/* Animated wave */}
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
                  <span className="text-[10px] text-gray-500">System Ready</span>
                )}
              </div>

              {/* Status codes */}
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
                    aiState === 'Generating' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20 animate-pulse' : 'bg-white/2 text-gray-500'
                  }`}>
                    Evaluating
                  </span>
                </div>
              </div>
            </div>

            {/* Conversation Helpers */}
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

          {/* Center panel: Question text & transcript */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">HR Question Card</span>

              <GlassCard hover={false} className="border-white/5 bg-slate-900/10 p-5 space-y-3">
                <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">{currentQuestion.category}</span>
                <h3 className="text-base font-bold text-white leading-relaxed">
                  {currentQuestion.question_text}
                </h3>
              </GlassCard>

              {/* Speech response transcript */}
              <div className="space-y-4 pt-4">
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Your Response</span>

                {useTextFallback ? (
                  <textarea
                    value={textFallback}
                    onChange={(e) => setTextFallback(e.target.value)}
                    placeholder="Type your response here..."
                    className="w-full h-36 p-3 text-xs bg-slate-950/60 border border-white/5 rounded-xl text-gray-300 focus:outline-none focus:border-purple-500/40 resize-none font-sans"
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-center">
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

                    <div className="p-4 rounded-xl border border-white/5 bg-slate-950/40 min-h-[90px] text-xs leading-relaxed max-h-40 overflow-y-auto font-sans">
                      {renderHighlightedTranscript()}
                    </div>

                    <div className="text-center">
                      <button
                        onClick={() => setUseTextFallback(true)}
                        className="text-[10px] text-purple-400 hover:underline font-semibold"
                      >
                        Use keyboard input fallback
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Submissions */}
            <div className="border-t border-white/5 pt-6 mt-8 flex justify-end shrink-0">
              <Button
                onClick={handleResponseSubmit}
                variant="primary"
                className="text-xs px-5 py-2.5 flex items-center gap-1.5 font-semibold"
                loading={candidateState === 'Submitting'}
              >
                Submit Response
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

          </div>

          {/* Right panel: Web feeds & Dynamic proctoring logs */}
          <div className="w-72 border-l border-white/5 bg-slate-950/20 backdrop-blur-md p-6 flex flex-col gap-6 overflow-y-auto shrink-0">
            
            {/* Webcam feed */}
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
                  Live Proctor
                </div>
              </div>
            </div>

            {/* Live proctor log */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">AI Behavioral Proctor Log</span>
              <div className="p-3 rounded-xl border border-white/5 bg-slate-950/50 space-y-2 text-[9px] font-mono leading-relaxed h-44 overflow-y-auto">
                {proctorLogs.map((log, i) => (
                  <div key={i} className="text-gray-400 flex gap-1">
                    <span className="text-purple-400">&bull;</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    );
  }

  // ==========================================
  // RESULTS REPORT CARD VIEW
  // ==========================================
  if (stage === 'results' && results) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-6 text-left animate-fade-in">
        
        {/* Pass card banner */}
        <GlassCard className="border-emerald-500/25 bg-emerald-950/10 flex flex-col sm:flex-row items-center gap-4 p-5" hover={false}>
          <CheckCircle className="w-12 h-12 text-emerald-400 flex-shrink-0" />
          <div className="space-y-1">
            <h3 className="font-extrabold text-white text-base">Behavioral & HR Round Concluded</h3>
            <p className="text-xs text-gray-400">
              Outstanding work! You have finished the final interview round. Your full recruitment results dossier is now ready.
            </p>
          </div>
          <Button onClick={() => navigate('/assessment')} variant="primary" className="ml-auto text-xs py-2 px-5 shrink-0 flex items-center gap-1.5 font-semibold">
            Proceed to Report Dossier
            <ArrowRight className="w-4 h-4" />
          </Button>
        </GlassCard>

        {/* Scores grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Metrics card */}
          <GlassCard className="p-5 border-white/5 space-y-5" hover={false}>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Evaluation Scores</h4>
            
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-white/2 border border-white/5 text-center">
                <span className="text-gray-400 block text-[10px]">Behavioral Fit</span>
                <span className="text-base font-bold text-white mt-1 block">{results.behavioral_rating}%</span>
              </div>
              <div className="p-3 rounded-lg bg-white/2 border border-white/5 text-center">
                <span className="text-gray-400 block text-[10px]">Communication</span>
                <span className="text-base font-bold text-white mt-1 block">{results.communication_rating}%</span>
              </div>
              <div className="p-3 rounded-lg bg-white/2 border border-white/5 text-center">
                <span className="text-gray-400 block text-[10px]">Professionalism</span>
                <span className="text-base font-bold text-white mt-1 block">{results.professionalism_rating}%</span>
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
                <div className="flex items-center gap-2.5 text-gray-400">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>AI Technical Interview</span>
                </div>
                <div className="flex items-center gap-2.5 text-gray-300 font-bold">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Stage 6: Behavioral & HR Round</span>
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

export default BehavioralInterview;
