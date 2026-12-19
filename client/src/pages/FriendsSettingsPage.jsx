import React, { useState } from 'react';
import {
  Users,
  Swords,
  Volume2,
  VolumeX,
  Save,
  RotateCcw,
  Check,
  LogOut,
  Search,
  UserPlus,
  UserCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/AppShell';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useApp } from '../context/AppContext';
import { LEADERBOARD_PLAYERS } from '../data/seedData';

export function FriendsPage() {
  const navigate = useNavigate();
  const {
    user,
    t,
    friendRequests,
    sendFriendRequest,
    acceptFriendRequest,
    declineFriendRequest,
    getAllRegisteredUsers,
  } = useApp();

  const [nickQuery, setNickQuery] = useState('');
  const [challenged, setChallenged] = useState({});

  const me = user.username.toLowerCase();

  // Incoming pending requests for me
  const incomingRequests = friendRequests.filter(
    (r) => r.status === 'pending' && r.to.toLowerCase() === me
  );

  // Accepted friends
  const acceptedFriends = friendRequests
    .filter(
      (r) =>
        r.status === 'accepted' &&
        (r.from.toLowerCase() === me || r.to.toLowerCase() === me)
    )
    .map((r) => (r.from.toLowerCase() === me ? r.to : r.from));

  // Search across real registered accounts + global players
  const allCandidates = (() => {
    const registered = getAllRegisteredUsers();
    const map = new Map();
    registered.forEach((u) => {
      if (u.username.toLowerCase() !== me) {
        map.set(u.username.toLowerCase(), { username: u.username, elo: u.elo, registered: true });
      }
    });
    LEADERBOARD_PLAYERS.forEach((p) => {
      const key = p.username.toLowerCase();
      if (key !== me && !map.has(key)) {
        map.set(key, { username: p.username, elo: p.elo, title: p.title, registered: false });
      }
    });
    return Array.from(map.values());
  })();

  const searchResults = allCandidates.filter(
    (c) => nickQuery.trim() && c.username.toLowerCase().includes(nickQuery.trim().toLowerCase())
  );

  const getRelation = (targetName) => {
    const low = targetName.toLowerCase();
    const rel = friendRequests.find(
      (r) =>
        (r.from.toLowerCase() === me && r.to.toLowerCase() === low) ||
        (r.to.toLowerCase() === me && r.from.toLowerCase() === low)
    );
    if (!rel) return null;
    return rel;
  };

  const handlePlay1v1 = (friendName) => {
    setChallenged((c) => ({ ...c, [friendName]: true }));
    setTimeout(
      () => navigate(`/play/blitz-3-2?opponent=online&friend=${encodeURIComponent(friendName)}`),
      350
    );
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-[#10B981]" /> {t.friends.title}
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">{t.friends.subtitle}</p>
        </div>

        {/* Nickname Search Box */}
        <div className="cm-card rounded-2xl p-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={nickQuery}
              onChange={(e) => setNickQuery(e.target.value)}
              placeholder={t.friends.searchPlaceholder}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0B0F14] border border-white/10 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#10B981]"
            />
          </div>

          {nickQuery.trim() && (
            <div className="space-y-2.5">
              {searchResults.length === 0 ? (
                <div className="text-xs text-[#9CA3AF] py-3 text-center">
                  {t.friends.noResults}
                </div>
              ) : (
                searchResults.map((person) => {
                  const rel = getRelation(person.username);
                  return (
                    <div
                      key={person.username}
                      className="p-3 rounded-xl bg-[#0B0F14] border border-white/[0.06] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                          <span className="text-sm font-bold text-white">{person.username}</span>
                          {person.title && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] text-[10px] font-bold">
                              {person.title}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-[#9CA3AF] mt-0.5">
                          {person.elo} ELO
                        </div>
                      </div>

                      {rel?.status === 'accepted' ? (
                        <button
                          onClick={() => handlePlay1v1(person.username)}
                          className="px-3.5 py-2 rounded-xl bg-[#10B981] text-[#0B0F14] font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <Swords className="w-3.5 h-3.5" /> {t.friends.play1v1}
                        </button>
                      ) : rel?.status === 'pending' && rel.from.toLowerCase() === me ? (
                        <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-[#9CA3AF]">
                          {t.friends.pendingSent}
                        </span>
                      ) : rel?.status === 'pending' && rel.to.toLowerCase() === me ? (
                        <button
                          onClick={() => acceptFriendRequest(rel.id)}
                          className="px-3.5 py-2 rounded-xl bg-[#10B981] text-[#0B0F14] font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> {t.friends.accept}
                        </button>
                      ) : (
                        <button
                          onClick={() => sendFriendRequest(person.username)}
                          className="px-3.5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#d97706] text-[#0B0F14] font-bold text-xs inline-flex items-center gap-1.5"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> {t.friends.addFriend}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Incoming Friend Requests */}
        {incomingRequests.length > 0 && (
          <div className="cm-card rounded-2xl p-5 space-y-3 border-[#F59E0B]/30">
            <h2 className="text-base font-bold text-[#F59E0B]">{t.friends.incomingTitle}</h2>
            <div className="space-y-2.5">
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-xl bg-[#0B0F14] border border-white/[0.06] flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-bold text-white">{req.from}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => acceptFriendRequest(req.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#10B981] text-[#0B0F14] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> {t.friends.accept}
                    </button>
                    <button
                      onClick={() => declineFriendRequest(req.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> {t.friends.decline}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Friends List */}
        <div className="cm-card rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white">
            {t.friends.myFriendsTitle} ({acceptedFriends.length})
          </h2>

          {acceptedFriends.length === 0 ? (
            <div className="text-xs text-[#9CA3AF] py-6 text-center">{t.friends.noFriends}</div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {acceptedFriends.map((friendName) => (
                <div
                  key={friendName}
                  className="p-3.5 rounded-xl bg-[#0B0F14] border border-[#10B981]/25 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                    <span className="text-sm font-bold text-white">{friendName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] text-[10px] font-bold">
                      {t.friends.friendsBadge}
                    </span>
                  </div>
                  <button
                    onClick={() => handlePlay1v1(friendName)}
                    className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs inline-flex items-center gap-1.5"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {challenged[friendName] ? t.friends.starting : t.friends.play1v1}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export function SettingsPage() {
  const {
    user,
    t,
    isAuthenticated,
    logoutAccount,
    updateUserProfile,
    soundEnabled,
    toggleSound,
    boardTheme,
    setBoardTheme,
    resetProgress,
  } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState(user.username);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateUserProfile({ username: username.trim() || 'Player_100' });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-white">{t.settings.title}</h1>
          {isAuthenticated && (
            <button
              onClick={() => {
                logoutAccount();
                navigate('/');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> {t.settings.logout}
            </button>
          )}
        </div>

        {/* Mobile/Desktop Profile Summary */}
        <div className="cm-card rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img src={user.avatar} alt={user.username} className="w-14 h-14 rounded-2xl bg-[#0B0F14]" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold text-white">{user.username}</span>
              </div>
              <div className="text-xs text-[#9CA3AF] mt-0.5 font-mono">
                Rapid: {user.elo.rapid} • Blitz: {user.elo.blitz} • Bullet: {user.elo.bullet}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSave} className="cm-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-white">{t.settings.accountDetails}</h2>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1.5">{t.auth.username}</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 text-sm text-white focus:outline-none focus:border-[#10B981]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#0ea572] text-[#0B0F14] font-bold text-xs inline-flex items-center gap-2"
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? t.settings.saved : t.settings.saveProfile}
          </button>
        </form>

        {/* Preferences */}
        <div className="cm-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-bold text-white">{t.settings.preferencesTitle}</h2>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#9CA3AF]">{t.settings.language}</span>
            <LanguageSwitcher />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#9CA3AF]">{t.settings.sound}</span>
            <button
              onClick={toggleSound}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 ${
                soundEnabled
                  ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/40'
                  : 'bg-[#0B0F14] text-[#9CA3AF] border border-white/10'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {soundEnabled ? t.settings.enabled : t.settings.muted}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-[#9CA3AF]">{t.settings.boardTheme}</span>
            <div className="flex gap-2">
              {['emerald', 'obsidian', 'tournament'].map((th) => (
                <button
                  key={th}
                  onClick={() => setBoardTheme(th)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                    boardTheme === th
                      ? 'bg-[#10B981] text-[#0B0F14]'
                      : 'bg-[#0B0F14] text-[#9CA3AF] border border-white/10'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
            <span className="text-xs text-[#9CA3AF]">{t.settings.resetDesc}</span>
            <button
              onClick={resetProgress}
              className="px-3.5 py-2 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.settings.resetData}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
