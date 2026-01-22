
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { GameStatus, GameState, Difficulty, GuessRecord } from './types';
import { DIFFICULTIES, INITIAL_HINTS } from './constants';
import { getOracleHint, getOracleVoiceHint } from './services/geminiService';
import { playOracleVoice } from './services/audioService';
import { 
  Trophy, 
  RotateCcw, 
  Sparkles, 
  History as HistoryIcon, 
  ChevronRight, 
  Skull, 
  HelpCircle,
  Hash,
  Gamepad2,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<GameState>({
    status: GameStatus.START,
    secretNumber: 0,
    attempts: 0,
    history: [],
    currentDifficulty: DIFFICULTIES[0],
    oracleHint: null,
    isLoadingHint: false,
    hintsRemaining: INITIAL_HINTS
  });

  const [inputValue, setInputValue] = useState<string>('');
  const [showHistory, setShowHistory] = useState(false);
  const [useVoice, setUseVoice] = useState(true);
  const [isOracleSpeaking, setIsOracleSpeaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const initGame = useCallback((difficulty: Difficulty) => {
    const secret = Math.floor(Math.random() * (difficulty.max - difficulty.min + 1)) + difficulty.min;
    setState({
      status: GameStatus.PLAYING,
      secretNumber: secret,
      attempts: 0,
      history: [],
      currentDifficulty: difficulty,
      oracleHint: null,
      isLoadingHint: false,
      hintsRemaining: INITIAL_HINTS
    });
    setInputValue('');
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const handleGuess = (e?: React.FormEvent) => {
    e?.preventDefault();
    const guess = parseInt(inputValue);
    
    if (isNaN(guess) || guess < state.currentDifficulty.min || guess > state.currentDifficulty.max) {
      return;
    }

    const feedback = guess === state.secretNumber 
      ? 'correct' 
      : guess < state.secretNumber ? 'too-low' : 'too-high';
    
    const newRecord: GuessRecord = {
      value: guess,
      feedback,
      timestamp: Date.now()
    };

    const newHistory = [newRecord, ...state.history];
    const newAttempts = state.attempts + 1;

    let newStatus = state.status;
    if (feedback === 'correct') {
      newStatus = GameStatus.WON;
    } else if (newAttempts >= state.currentDifficulty.maxAttempts) {
      newStatus = GameStatus.LOST;
    }

    setState(prev => ({
      ...prev,
      status: newStatus,
      attempts: newAttempts,
      history: newHistory,
      oracleHint: null
    }));
    setInputValue('');
  };

  const handleOracleHint = async () => {
    if (state.hintsRemaining <= 0 || state.isLoadingHint || state.status !== GameStatus.PLAYING) return;

    setState(prev => ({ ...prev, isLoadingHint: true }));
    const hintText = await getOracleHint(state.secretNumber, state.currentDifficulty, state.history);
    
    setState(prev => ({
      ...prev,
      oracleHint: hintText,
      isLoadingHint: false,
      hintsRemaining: prev.hintsRemaining - 1
    }));

    if (useVoice) {
      setIsOracleSpeaking(true);
      const audioBase64 = await getOracleVoiceHint(hintText);
      if (audioBase64) {
        await playOracleVoice(audioBase64);
      }
      setIsOracleSpeaking(false);
    }
  };

  const progress = useMemo(() => {
    return (state.attempts / state.currentDifficulty.maxAttempts) * 100;
  }, [state.attempts, state.currentDifficulty.maxAttempts]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col items-center p-4 md:p-8 overflow-x-hidden selection:bg-purple-500/30">
      {/* Dynamic Background */}
      <div 
        className="fixed inset-0 pointer-events-none opacity-30 transition-colors duration-1000 -z-10"
        style={{
          background: state.status === GameStatus.START 
            ? 'radial-gradient(circle at 50% 50%, #1e1b4b 0%, #020617 100%)'
            : `radial-gradient(circle at 50% 50%, ${state.currentDifficulty.color.split(' ')[0].replace('text-', '#').replace('-400', '1a')} 0%, #020617 100%)`
        }}
      />

      <header className="w-full max-w-2xl mb-12 text-center relative pt-8">
        <h1 className="text-5xl md:text-6xl font-bold tracking-tighter bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent flex items-center justify-center gap-4">
          <Gamepad2 className="w-12 h-12 text-purple-500 animate-pulse" />
          CIPHER
        </h1>
        <p className="text-slate-500 mt-2 font-mono tracking-widest text-xs uppercase">Quantum Intuition Interface v4.2</p>
      </header>

      <main className="w-full max-w-2xl">
        {state.status === GameStatus.START ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h2 className="text-sm font-bold uppercase tracking-[0.3em] text-center text-slate-500 mb-8 flex items-center justify-center gap-4">
              <span className="h-px w-8 bg-slate-800"></span>
              Select Complexity
              <span className="h-px w-8 bg-slate-800"></span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DIFFICULTIES.map((diff) => (
                <button
                  key={diff.name}
                  onClick={() => initGame(diff)}
                  className={`group relative overflow-hidden p-6 rounded-3xl border border-slate-800 transition-all hover:border-white/20 hover:scale-[1.02] flex flex-col items-start bg-slate-900/40 backdrop-blur-sm`}
                >
                  <div className={`absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-100 transition-opacity ${diff.color.split(' ')[0]}`}>
                    <Zap className="w-8 h-8" />
                  </div>
                  <span className={`text-xs uppercase tracking-widest font-black mb-1 ${diff.color.split(' ')[0]}`}>{diff.name}</span>
                  <span className="text-3xl font-bold mb-4 font-mono">{diff.min} – {diff.max}</span>
                  <div className="flex items-center gap-2 text-sm text-slate-400">
                    <Hash className="w-4 h-4" />
                    <span>{diff.maxAttempts} Attempts</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in duration-500">
            {/* Top Info Bar */}
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card rounded-2xl p-4 border-slate-800 flex flex-col items-center justify-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">Energy Spent</span>
                <span className="text-2xl font-mono font-bold">{state.attempts} / {state.currentDifficulty.maxAttempts}</span>
              </div>
              <div className="glass-card rounded-2xl p-4 border-slate-800 flex flex-col items-center justify-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">Oracle Tokens</span>
                <span className="text-2xl font-mono font-bold text-amber-500">{state.hintsRemaining}</span>
              </div>
            </div>

            {/* Oracle Orb & Visual Feedback */}
            <div className="relative flex justify-center py-8">
              <div className={`w-32 h-32 rounded-full relative transition-all duration-1000 ${
                isOracleSpeaking ? 'scale-110' : 'scale-100'
              }`}>
                {/* Glow Effects */}
                <div className={`absolute inset-0 rounded-full blur-2xl opacity-50 transition-all duration-500 ${
                  state.isLoadingHint ? 'bg-amber-500 animate-pulse' : 
                  isOracleSpeaking ? 'bg-purple-500 animate-ping' : 'bg-indigo-500/20'
                }`} />
                {/* Inner Orb */}
                <div className="absolute inset-0 rounded-full border border-white/10 bg-gradient-to-br from-slate-900 to-black overflow-hidden shadow-2xl">
                  <div className={`absolute inset-0 bg-gradient-to-t from-purple-500/20 to-transparent transition-opacity ${isOracleSpeaking || state.isLoadingHint ? 'opacity-100' : 'opacity-0'}`} />
                  <div className="absolute inset-0 flex items-center justify-center">
                     <Sparkles className={`w-12 h-12 ${
                       state.isLoadingHint ? 'text-amber-400 animate-spin' : 
                       isOracleSpeaking ? 'text-purple-400 scale-125 transition-transform' : 'text-slate-700'
                     }`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Game Card */}
            <div className="glass-card p-8 rounded-[2.5rem] border-slate-800/60 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)]">
              {state.status === GameStatus.WON ? (
                <div className="text-center py-6 animate-in zoom-in duration-500">
                  <Trophy className="w-16 h-16 text-emerald-400 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
                  <h2 className="text-4xl font-black tracking-tighter mb-2">SYNCHRONIZED</h2>
                  <p className="text-slate-400 mb-8">Target Frequency <span className="text-white font-mono text-xl">{state.secretNumber}</span> achieved.</p>
                  <button 
                    onClick={() => setState(prev => ({ ...prev, status: GameStatus.START }))}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-6 h-6" /> REINITIALIZE
                  </button>
                </div>
              ) : state.status === GameStatus.LOST ? (
                <div className="text-center py-6 animate-in zoom-in duration-500">
                  <Skull className="w-16 h-16 text-rose-500 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(244,63,94,0.5)]" />
                  <h2 className="text-4xl font-black tracking-tighter mb-2">INTERFACE ERROR</h2>
                  <p className="text-slate-400 mb-8">Oracle number was <span className="text-white font-mono text-xl">{state.secretNumber}</span>. Connection severed.</p>
                  <button 
                    onClick={() => setState(prev => ({ ...prev, status: GameStatus.START }))}
                    className="w-full bg-rose-600 hover:bg-rose-500 text-white py-4 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-6 h-6" /> RECONNECT
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <form onSubmit={handleGuess} className="space-y-4">
                    <input
                      ref={inputRef}
                      type="number"
                      inputMode="numeric"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="ENTER FREQUENCY"
                      className="w-full bg-black/40 border-2 border-slate-800 text-center text-5xl py-8 rounded-3xl focus:border-purple-500/50 focus:outline-none transition-all placeholder:text-slate-800 placeholder:text-2xl font-mono"
                    />
                    <button 
                      type="submit"
                      disabled={!inputValue || state.isLoadingHint || isOracleSpeaking}
                      className="w-full bg-white text-black hover:bg-slate-200 disabled:opacity-20 py-5 rounded-2xl font-black text-xl transition-all shadow-xl shadow-white/5 active:scale-[0.98]"
                    >
                      VERIFY
                    </button>
                  </form>

                  {/* Feedback Area */}
                  <div className="min-h-[140px] flex flex-col gap-4">
                    {state.history.length > 0 && (
                      <div className={`p-4 rounded-2xl border text-center transition-all animate-in slide-in-from-top-4 ${
                        state.history[0].feedback === 'too-low' 
                          ? 'bg-blue-500/5 border-blue-500/20 text-blue-400' 
                          : 'bg-orange-500/5 border-orange-500/20 text-orange-400'
                      }`}>
                        <span className="font-mono text-lg uppercase tracking-widest font-bold">
                          {state.history[0].value} IS TOO {state.history[0].feedback === 'too-low' ? 'LOW' : 'HIGH'}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-col gap-3">
                       <div className="flex items-center gap-2 px-2">
                        <button 
                          onClick={() => setUseVoice(!useVoice)}
                          className={`p-2 rounded-lg border transition-all ${useVoice ? 'bg-purple-500/20 border-purple-500/40 text-purple-400' : 'bg-slate-800/40 border-slate-700 text-slate-500'}`}
                          title={useVoice ? "Voice Enabled" : "Voice Disabled"}
                        >
                          {useVoice ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        </button>
                        <button 
                          onClick={handleOracleHint}
                          disabled={state.hintsRemaining <= 0 || state.isLoadingHint || isOracleSpeaking}
                          className="flex-1 flex items-center justify-center gap-2 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 disabled:opacity-20 text-slate-300 py-2.5 rounded-xl font-bold text-sm transition-all tracking-tight"
                        >
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          {state.isLoadingHint ? 'CONSULTING...' : 'CHANNEL ORACLE'}
                        </button>
                      </div>

                      {state.oracleHint && (
                        <div className="p-5 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl animate-in fade-in zoom-in italic text-indigo-100 text-center text-sm leading-relaxed relative group">
                          <HelpCircle className="w-4 h-4 text-indigo-500/50 absolute top-2 right-2" />
                          "{state.oracleHint}"
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Timeline Control */}
            <div className="flex justify-center">
               <button 
                onClick={() => setShowHistory(!showHistory)}
                className="text-slate-500 hover:text-white flex items-center gap-2 transition-all font-mono text-[10px] uppercase tracking-[0.2em] bg-slate-900/40 px-6 py-2 rounded-full border border-slate-800"
              >
                <HistoryIcon className="w-3 h-3" />
                {showHistory ? 'Close' : 'View'} Timeline
              </button>
            </div>

            {/* History Feed */}
            {showHistory && (
              <div className="animate-in slide-in-from-bottom-8 duration-500 glass-card rounded-3xl overflow-hidden border-slate-800 max-h-64 overflow-y-auto custom-scrollbar">
                 <div className="p-4 border-b border-slate-800 bg-slate-900/50 sticky top-0 backdrop-blur-md z-10">
                    <h3 className="text-[10px] uppercase tracking-widest font-black text-slate-400">Memory Matrix</h3>
                 </div>
                 <div className="divide-y divide-slate-800">
                    {state.history.length === 0 ? (
                      <div className="p-8 text-center text-slate-600 italic text-sm">Matrix empty. Establish first contact.</div>
                    ) : (
                      state.history.map((h, idx) => (
                        <div key={h.timestamp} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                          <div className="flex items-center gap-4">
                            <span className="text-[10px] font-mono text-slate-600">#{state.history.length - idx}</span>
                            <span className="text-xl font-black font-mono tracking-tighter">{h.value}</span>
                          </div>
                          <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter border ${
                            h.feedback === 'too-low' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                          }`}>
                            {h.feedback.replace('-', ' ')}
                          </span>
                        </div>
                      ))
                    )}
                 </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto py-8 w-full flex flex-col items-center gap-4">
        <div className="flex items-center gap-6 opacity-20 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500">
           <span className="text-[10px] font-black uppercase tracking-[0.5em]">Vercel Deploy Stable</span>
           <div className="h-1 w-1 bg-white rounded-full"></div>
           <span className="text-[10px] font-black uppercase tracking-[0.5em]">Gemini AI Core</span>
        </div>
      </footer>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
      `}</style>
    </div>
  );
};

export default App;
