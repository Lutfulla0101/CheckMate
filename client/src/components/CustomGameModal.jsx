import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Cpu, Users, Clock, Swords } from 'lucide-react';
import { useApp } from '../context/AppContext';

const TIME_CONTROLS = [
  { id: 'bullet-1-0', label: '1+0 Bullet', seconds: 60, inc: 0 },
  { id: 'blitz-3-0', label: '3+0 Blitz', seconds: 180, inc: 0 },
  { id: 'blitz-3-2', label: '3+2 Blitz', seconds: 180, inc: 2 },
  { id: 'rapid-10-0', label: '10+0 Rapid', seconds: 600, inc: 0 },
  { id: 'rapid-15-10', label: '15+10 Rapid', seconds: 900, inc: 10 },
];

export default function CustomGameModal() {
  const { customGameModalOpen, setCustomGameModalOpen, lang } = useApp();
  const navigate = useNavigate();

  const [timeControl, setTimeControl] = useState('blitz-3-2');
  const [opponentType, setOpponentType] = useState('ai');
  const [difficulty, setDifficulty] = useState('medium');
  const [color, setColor] = useState('w');

  if (!customGameModalOpen) return null;

  const labels = {
    uz: {
      title: "Yangi maxsus o'yin",
      sub: 'Vaqt nazorati, tomon va raqibni tanlang',
      time: 'Vaqt nazorati',
      opp: 'Raqib turi',
      ai: 'Aqlli Shaxmat AI',
      aiSub: "Oflayn/onlayn tezkor o'yin",
      online: 'Jonli 1v1 Socket',
      onlineSub: 'Server orqali raqib topish',
      diff: 'AI darajasi',
      playAs: "Qaysi tomonda o'ynash",
      start: "O'yinni boshlash",
    },
    ru: {
      title: 'Новая своя игра',
      sub: 'Настройте контроль времени, цвет и соперника',
      time: 'Контроль времени',
      opp: 'Режим соперника',
      ai: 'Умный Шахматный ИИ',
      aiSub: 'Мгновенная игра',
      online: 'Онлайн 1v1 Socket',
      onlineSub: 'Поиск соперника на сервере',
      diff: 'Сложность ИИ',
      playAs: 'Играть за',
      start: 'Начать матч',
    },
    en: {
      title: 'New Custom Match',
      sub: 'Configure time control, side, and opponent',
      time: 'Time Control',
      opp: 'Opponent Mode',
      ai: 'Smart Chess AI',
      aiSub: 'Instant offline/online play',
      online: 'Live 1v1 Socket',
      onlineSub: 'Matchmaking via server',
      diff: 'AI Difficulty',
      playAs: 'Play As',
      start: 'Start Match Now',
    },
  }[lang] || {
    title: 'New Custom Match',
    sub: 'Configure time control, side, and opponent',
    time: 'Time Control',
    opp: 'Opponent Mode',
    ai: 'Smart Chess AI',
    aiSub: 'Instant offline/online play',
    online: 'Live 1v1 Socket',
    onlineSub: 'Matchmaking via server',
    diff: 'AI Difficulty',
    playAs: 'Play As',
    start: 'Start Match Now',
  };

  const handleStart = () => {
    const resolvedColor = color === 'random' ? (Math.random() > 0.5 ? 'w' : 'b') : color;
    setCustomGameModalOpen(false);
    navigate(
      `/play/${timeControl}?opponent=${opponentType}&difficulty=${difficulty}&color=${resolvedColor}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#111822] border border-white/10 shadow-2xl p-6 relative">
        <button
          onClick={() => setCustomGameModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/5"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981]">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#F9FAFB]">{labels.title}</h2>
            <p className="text-xs text-[#9CA3AF]">{labels.sub}</p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-2">
              <Clock className="w-3.5 h-3.5 text-[#10B981]" /> {labels.time}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setTimeControl(tc.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                    timeControl === tc.id
                      ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                      : 'bg-[#0B0F14] border-white/10 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {tc.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-2">
              {labels.opp}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setOpponentType('ai')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  opponentType === 'ai'
                    ? 'bg-[#10B981]/15 border-[#10B981]'
                    : 'bg-[#0B0F14] border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-white">
                  <Cpu className="w-4 h-4 text-[#10B981]" /> {labels.ai}
                </div>
                <p className="text-[11px] text-[#9CA3AF] mt-1">{labels.aiSub}</p>
              </button>

              <button
                type="button"
                onClick={() => setOpponentType('online')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  opponentType === 'online'
                    ? 'bg-[#10B981]/15 border-[#10B981]'
                    : 'bg-[#0B0F14] border-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-white">
                  <Users className="w-4 h-4 text-[#F59E0B]" /> {labels.online}
                </div>
                <p className="text-[11px] text-[#9CA3AF] mt-1">{labels.onlineSub}</p>
              </button>
            </div>
          </div>

          {opponentType === 'ai' && (
            <div>
              <label className="block text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-2">
                {labels.diff}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'easy', label: 'Casual (1100)' },
                  { id: 'medium', label: 'Club (1650)' },
                  { id: 'hard', label: 'Master (2100)' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                      difficulty === d.id
                        ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                        : 'bg-[#0B0F14] border-white/10 text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] uppercase tracking-wider mb-2">
              {labels.playAs}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'w', label: '♔ White' },
                { id: 'random', label: '🎲 Random' },
                { id: 'b', label: '♚ Black' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                    color === c.id
                      ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                      : 'bg-[#0B0F14] border-white/10 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="w-full py-3 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-sm transition-all shadow-emeraldGlow"
          >
            {labels.start}
          </button>
        </div>
      </div>
    </div>
  );
}
