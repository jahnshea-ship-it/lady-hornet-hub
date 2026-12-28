import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Home,
  Video,
  BookOpen,
  Plus,
  Search,
  Filter,
  Play,
  X,
  Upload,
  CheckCircle2,
  Clock,
  Users,
  Shield,
  Target,
  Zap,
  Award,
  Megaphone,
  ChevronRight,
  Menu,
  Dumbbell,
  Compass,
  Crosshair,
  Footprints,
  LayoutGrid,
  Sparkles,
  Info,
  Camera,
  Image as ImageIcon,
  RotateCcw,
  Link2,
  Calendar,
  MapPin,
  Trash2,
  LogIn,
  LogOut
} from 'lucide-react';
import { getUser, handleAuthCallback, logout } from '@netlify/identity';
import CoachSignIn from './src/CoachSignIn';
import { addItem, deleteItem, loadTeam, saveBanner, shrinkPhoto, uploadFile } from './src/team-api';

// ==========================================
// 0. CUSTOM HORNET SVG FALLBACK EMBLEM
// ==========================================
function HornetFallbackSVG({ className = 'w-full h-full' }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lady Hornet Emblem"
    >
      {/* Background Badge */}
      <circle cx="60" cy="60" r="56" fill="#0A1F44" stroke="#FACC15" strokeWidth="5" />
      <circle cx="60" cy="60" r="48" fill="#0F295C" stroke="#FDE047" strokeWidth="1.5" strokeDasharray="4 3" />

      {/* Left Wing */}
      <path
        d="M52 46 C34 26, 16 32, 22 48 C26 58, 42 56, 52 54 Z"
        fill="#FFFFFF"
        fillOpacity="0.95"
        stroke="#FACC15"
        strokeWidth="2.5"
      />
      {/* Right Wing */}
      <path
        d="M68 46 C86 26, 104 32, 98 48 C94 58, 78 56, 68 54 Z"
        fill="#FFFFFF"
        fillOpacity="0.95"
        stroke="#FACC15"
        strokeWidth="2.5"
      />

      {/* Hornet Body / Stripes */}
      <ellipse cx="60" cy="74" rx="15" ry="20" fill="#FACC15" stroke="#07152E" strokeWidth="3" />
      <path d="M46 68 Q60 73 74 68" stroke="#0A1F44" strokeWidth="4" strokeLinecap="round" />
      <path d="M47 77 Q60 82 73 77" stroke="#0A1F44" strokeWidth="4" strokeLinecap="round" />
      <path d="M51 86 Q60 90 69 86" stroke="#0A1F44" strokeWidth="3.5" strokeLinecap="round" />

      {/* Stinger */}
      <path d="M57 93 L60 105 L63 93 Z" fill="#FDE047" stroke="#07152E" strokeWidth="2" />

      {/* Hornet Head */}
      <circle cx="60" cy="48" r="16" fill="#FACC15" stroke="#07152E" strokeWidth="3" />

      {/* Fierce Eyes */}
      <path d="M48 45 Q53 41 58 47 Q53 51 48 47 Z" fill="#07152E" />
      <path d="M72 45 Q67 41 62 47 Q67 51 72 47 Z" fill="#07152E" />
      <circle cx="54" cy="45" r="1.5" fill="#FFFFFF" />
      <circle cx="66" cy="45" r="1.5" fill="#FFFFFF" />

      {/* Antennae */}
      <path d="M53 33 Q46 21 38 22" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M67 33 Q74 21 82 22" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />

      {/* Softball Accent Text */}
      <text
        x="60"
        y="61"
        textAnchor="middle"
        fill="#0A1F44"
        fontSize="8"
        fontWeight="900"
        fontFamily="sans-serif"
      >
        LH
      </text>
    </svg>
  );
}

// ==========================================
// 1. SKILL SPACES CONFIGURATION (10 EXACT)
// ==========================================
const SKILL_SPACES = [
  { id: 'pitching', name: 'Pitching', icon: Target, color: 'from-amber-400 to-yellow-500', desc: 'Windmill mechanics, grips, spin, and mound presence.' },
  { id: 'catching', name: 'Catching', icon: Shield, color: 'from-blue-400 to-indigo-500', desc: 'Framing, blocking, pop-times, and calling the game.' },
  { id: 'infield', name: 'Infield', icon: Crosshair, color: 'from-emerald-400 to-teal-500', desc: 'Glove work, footwork, double plays, and throwing angles.' },
  { id: 'outfield', name: 'Outfield', icon: Compass, color: 'from-sky-400 to-cyan-500', desc: 'Drop steps, tracking fly balls, do-or-die throws, and relays.' },
  { id: 'hitting-t', name: 'Hitting off T', icon: Zap, color: 'from-yellow-400 to-orange-500', desc: 'Swing plane, contact points, hip rotation, and balance.' },
  { id: 'soft-toss', name: 'Hitting Soft Toss', icon: Sparkles, color: 'from-lime-400 to-green-500', desc: 'Timing, rhythm, pitch recognition, and driving through contact.' },
  { id: 'at-home', name: 'At-Home Drills', icon: Dumbbell, color: 'from-purple-400 to-violet-500', desc: 'Solo wall ball, mirror work, and conditioning anywhere.' },
  { id: 'base-running', name: 'Base Running', icon: Footprints, color: 'from-rose-400 to-pink-500', desc: 'Explosive leads, banana turns, sliding, and reading dirt balls.' },
  { id: 'bunting', name: 'Bunting', icon: Award, color: 'from-teal-400 to-emerald-500', desc: 'Sacrifice bunts, drag bunts, squeeze plays, and barrel control.' },
  { id: 'defensive-strategies', name: 'Defensive Strategies', icon: LayoutGrid, color: 'from-slate-300 to-slate-500', desc: 'Bunt coverages, 1st & 3rd defenses, cutoffs, and communication.' },
];

// ==========================================
// 2. MAIN APPLICATION COMPONENT
// ==========================================
export default function App() {
  // Navigation & UI State
  const [activeView, setActiveView] = useState('home'); // 'home' or skillId
  const [roleFilter, setRoleFilter] = useState('All'); // 'All', 'Coach', 'Player', 'Parent'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Coach Sign-In State. The server decides who is a coach; this only controls which buttons show.
  const [isCoachSignedIn, setIsCoachSignedIn] = useState(false);
  const [signInMode, setSignInMode] = useState(null); // null | see SignInMode in src/CoachSignIn

  // Shared team data, loaded from the team database
  const [teamStatus, setTeamStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [busyMessage, setBusyMessage] = useState('');
  const [bannerSrc, setBannerSrc] = useState('');
  const [reels, setReels] = useState([]);
  const [drills, setDrills] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [teamPhotos, setTeamPhotos] = useState([]);
  const [brandingModalOpen, setBrandingModalOpen] = useState(false);
  const [bannerUrlInput, setBannerUrlInput] = useState('');
  const bannerFileInputRef = useRef(null);

  const refreshTeam = useCallback(async () => {
    try {
      const team = await loadTeam();
      setReels(team.reels);
      setDrills(team.drills);
      setSchedule(team.events);
      setAnnouncements(team.announcements);
      setTeamPhotos(team.photos);
      setBannerSrc(team.bannerSrc);
      setIsCoachSignedIn(team.canPost);
      setTeamStatus('ready');
      return team.canPost;
    } catch {
      // Keep showing what is already loaded if a later refresh fails
      setTeamStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
    }
  }, []);

  const startedRef = useRef(false);
  useEffect(() => {
    // Invite and password links can only be used once, so never process them twice
    if (!startedRef.current) {
      startedRef.current = true;
      (async () => {
        try {
          const callback = await handleAuthCallback();
          if (callback?.type === 'invite') setSignInMode({ type: 'invite', token: callback.token });
          if (callback?.type === 'recovery') setSignInMode({ type: 'new-password' });
        } catch {
          showToast('That link has expired or was already used.');
        }
        await getUser(); // restores the sign-in and keeps it fresh
        await refreshTeam();
      })();
    }
    // Pick up what others posted when someone comes back to the tab
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshTeam();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refreshTeam]);

  const handleSignOut = async () => {
    try {
      await logout();
    } catch {
      // The browser session is cleared either way
    }
    await refreshTeam();
    showToast('Signed out. You can still view everything.');
  };

  // Runs a change, then reloads so the page shows what was really saved. Returns whether it worked.
  const saveChange = async (busyText, change, doneText) => {
    setBusyMessage(busyText);
    try {
      await change();
      await refreshTeam();
      showToast(doneText);
      return true;
    } catch (error) {
      showToast(error.message, 'error');
      return false;
    } finally {
      setBusyMessage('');
    }
  };

  const confirmDelete = (name) => window.confirm(`Delete "${name}" for everyone? This can't be undone.`);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventType, setNewEventType] = useState('Practice');
  const [newEventDate, setNewEventDate] = useState('2026-12-31');
  const [newEventTime, setNewEventTime] = useState('4:30 PM – 6:00 PM');
  const [newEventLocation, setNewEventLocation] = useState('Main Field');
  const [newEventNotes, setNewEventNotes] = useState('');

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    const saved = await saveChange(
      'Saving event…',
      () =>
        addItem('events', {
          title: newEventTitle,
          type: newEventType,
          date: newEventDate,
          time: newEventTime,
          location: newEventLocation,
          notes: newEventNotes
        }),
      `Added "${newEventTitle.trim()}" to schedule!`
    );
    if (!saved) return;
    setNewEventTitle('');
    setNewEventNotes('');
    setEventModalOpen(false);
  };

  const deleteEvent = (ev) => {
    if (!confirmDelete(ev.title)) return;
    saveChange('Deleting…', () => deleteItem('events', ev.id), 'Event removed from schedule.');
  };

  // Announcement Form State
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnTag, setNewAnnTag] = useState('Parents & Players');
  const [newAnnDate, setNewAnnDate] = useState('Just posted');
  const [newAnnBody, setNewAnnBody] = useState('');

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnBody.trim()) return;
    const saved = await saveChange(
      'Posting announcement…',
      () => addItem('announcements', { title: newAnnTitle, tag: newAnnTag, date: newAnnDate, body: newAnnBody }),
      'Announcement posted!'
    );
    if (!saved) return;
    setNewAnnTitle('');
    setNewAnnBody('');
    setAnnouncementModalOpen(false);
  };

  const deleteAnnouncement = (ann) => {
    if (!confirmDelete(ann.title)) return;
    saveChange('Deleting…', () => deleteItem('announcements', ann.id), 'Announcement removed.');
  };

  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const teamPhotoInputRef = useRef(null);

  const handleTeamPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    saveChange(
      'Uploading photo…',
      async () => {
        const src = await uploadFile(await shrinkPhoto(file));
        await addItem('photos', {
          src,
          name: file.name.replace(/\.[^/.]+$/, '').slice(0, 200),
          author: roleFilter === 'All' ? 'Team Upload' : roleFilter
        });
      },
      'Photo uploaded to Team Photos!'
    );
  };

  const deleteTeamPhoto = async (photo) => {
    if (!confirmDelete(photo.name)) return;
    const deleted = await saveChange('Deleting…', () => deleteItem('photos', photo.id), 'Photo removed.');
    if (deleted) setSelectedPhoto(null);
  };

  // Search & Filter inside Skill Spaces
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('All');

  // Modals
  const [selectedReel, setSelectedReel] = useState(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadType, setUploadType] = useState('reel'); // 'reel' | 'drill'
  const [toastMessage, setToastMessage] = useState(null);

  // Upload Form State
  const [formTitle, setFormTitle] = useState('');
  const [formSkillId, setFormSkillId] = useState('pitching');
  const [formDesc, setFormDesc] = useState('');
  const [formCues, setFormCues] = useState('');
  const [formDuration, setFormDuration] = useState('0:45');
  const [formVideoUrl, setFormVideoUrl] = useState('');
  const [formVideoFile, setFormVideoFile] = useState(null);
  const [formDifficulty, setFormDifficulty] = useState('Intermediate');
  const [formEquipment, setFormEquipment] = useState('');
  const [formSteps, setFormSteps] = useState('');
  const fileInputRef = useRef(null);

  const toastTimerRef = useRef(null);
  const showToast = (text, kind = 'success') => {
    clearTimeout(toastTimerRef.current);
    setToastMessage({ text, kind });
    toastTimerRef.current = setTimeout(() => setToastMessage(null), kind === 'error' ? 7000 : 3200);
  };

  const handleBannerUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    saveChange(
      'Uploading banner…',
      async () => saveBanner(await uploadFile(await shrinkPhoto(file))),
      'Team Banner photo updated for everyone!'
    );
  };

  const applyBannerUrl = async () => {
    if (!bannerUrlInput.trim()) return;
    const saved = await saveChange('Saving banner…', () => saveBanner(bannerUrlInput.trim()), 'Team Banner updated from URL!');
    if (saved) setBannerUrlInput('');
  };

  const resetBanner = () =>
    saveChange('Saving banner…', () => saveBanner(''), 'Team Banner reset to default navy theme.');

  // Current Skill Space object
  const activeSpace = useMemo(
    () => SKILL_SPACES.find((s) => s.id === activeView),
    [activeView]
  );

  // Filtered Reels & Drills for Active Space
  const spaceReels = useMemo(() => {
    if (activeView === 'home') return reels;
    return reels.filter(
      (r) =>
        r.skillId === activeView &&
        (r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [reels, activeView, searchQuery]);

  const spaceDrills = useMemo(() => {
    if (activeView === 'home') return drills;
    return drills.filter((d) => {
      const matchesSpace = d.skillId === activeView;
      const matchesSearch =
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.equipment.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.cues.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDiff =
        difficultyFilter === 'All' || d.difficulty === difficultyFilter;
      return matchesSpace && matchesSearch && matchesDiff;
    });
  }, [drills, activeView, searchQuery, difficultyFilter]);

  // Handle File Selection for Video Reel
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      setFormVideoFile(file);
      setFormVideoUrl('');
    }
  };

  // Handle Upload Submission
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const title = formTitle.trim();
    let saved;

    if (uploadType === 'reel') {
      saved = await saveChange(
        formVideoFile ? 'Uploading video…' : 'Saving reel…',
        async () => {
          const videoUrl = formVideoFile
            ? await uploadFile(formVideoFile, (percent) => setBusyMessage(`Uploading video… ${percent}%`))
            : formVideoUrl.trim();
          await addItem('reels', {
            skillId: formSkillId,
            title,
            duration: formDuration,
            author: roleFilter === 'Parent' ? 'Program Parent' : roleFilter === 'Player' ? 'Player Upload' : 'Coach Upload',
            role: roleFilter === 'All' ? 'Coach' : roleFilter,
            videoUrl,
            accent: 'from-slate-800 via-indigo-950 to-amber-900/50',
            description: formDesc.trim() || 'New softball training reel added to Lady Hornet Diamond Hub.',
            cues: formCues
              .split(',')
              .map((c) => c.trim())
              .filter(Boolean)
          });
        },
        `Reel "${title}" uploaded!`
      );
    } else {
      saved = await saveChange(
        'Saving drill…',
        () =>
          addItem('drills', {
            skillId: formSkillId,
            title,
            difficulty: formDifficulty,
            equipment: formEquipment.trim() || 'Glove, Softballs',
            audience: roleFilter === 'All' ? 'Player' : roleFilter,
            steps: formSteps
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean),
            cues: formCues.trim() || 'Stay athletic, balanced, and focused on quality reps.'
          }),
        `Drill "${title}" added!`
      );
    }
    if (!saved) return;

    // Reset form & close
    setFormTitle('');
    setFormDesc('');
    setFormCues('');
    setFormVideoUrl('');
    setFormVideoFile(null);
    setFormEquipment('');
    setFormSteps('');
    setUploadModalOpen(false);
    setActiveView(formSkillId);
  };

  const deleteReel = async (reel) => {
    if (!confirmDelete(reel.title)) return;
    const deleted = await saveChange('Deleting…', () => deleteItem('reels', reel.id), 'Reel removed.');
    if (deleted) setSelectedReel(null);
  };

  const deleteDrill = (drill) => {
    if (!confirmDelete(drill.title)) return;
    saveChange('Deleting…', () => deleteItem('drills', drill.id), 'Drill removed.');
  };

  const openUploadForSpace = (skillId = 'pitching', type = 'reel') => {
    setFormSkillId(SKILL_SPACES.some((s) => s.id === skillId) ? skillId : 'pitching');
    setUploadType(type);
    setUploadModalOpen(true);
  };

  const getSpaceItemCount = (skillId) => {
    const rCount = reels.filter((r) => r.skillId === skillId).length;
    const dCount = drills.filter((d) => d.skillId === skillId).length;
    return { rCount, dCount, total: rCount + dCount };
  };

  return (
    <div className="min-h-screen bg-[#07152E] text-slate-100 flex flex-col md:flex-row font-sans selection:bg-[#FACC15] selection:text-[#0A1F44]">
      {/* ==========================================
          DESKTOP SIDEBAR NAVIGATION
          ========================================== */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 bg-[#0A1F44] border-r border-[#17356E] h-screen sticky top-0 shrink-0 shadow-xl">
        {/* Brand Title */}
        <div className="p-4 flex items-center justify-between gap-2 border-b border-[#17356E]">
          <div
            onClick={() => setActiveView('home')}
            className="cursor-pointer min-w-0 flex-1 group"
          >
            <h1 className="text-lg font-black tracking-tight text-white leading-tight group-hover:text-[#FDE047] transition-colors truncate">
              Lady Hornet
            </h1>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FDE047] leading-tight truncate">
              Softball Diamond Hub
            </p>
          </div>
          {isCoachSignedIn && (
            <button
              onClick={() => setBrandingModalOpen(true)}
              title="Change Team Banner Photo"
              className="p-2 rounded-lg bg-[#0F295C] hover:bg-[#FACC15] text-[#FDE047] hover:text-[#0A1F44] border border-[#17356E] transition-colors shrink-0"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Upload Button */}
        {isCoachSignedIn && (
          <div className="p-4">
            <button
              onClick={() => openUploadForSpace(activeView, 'reel')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FACC15]/20 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Upload Reel / Drill
            </button>
          </div>
        )}

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto px-3 pb-6 space-y-1">
          <button
            onClick={() => setActiveView('home')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeView === 'home'
                ? 'bg-[#0F295C] text-[#FDE047] border border-[#FACC15]/30 shadow-sm'
                : 'text-slate-200 hover:bg-[#0F295C]/60 hover:text-white border border-transparent'
            }`}
          >
            <Home className="w-4 h-4" />
            Home Dashboard
          </button>

          <button
            onClick={() => setActiveView('schedule')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeView === 'schedule'
                ? 'bg-[#0F295C] text-[#FDE047] border border-[#FACC15]/30 shadow-sm'
                : 'text-slate-200 hover:bg-[#0F295C]/60 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-3">
              <Calendar className="w-4 h-4" />
              Schedule & Calendar
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#07152E] text-[#FDE047]/90">
              {schedule.length}
            </span>
          </button>

          <div className="pt-4 pb-1.5 px-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Skill Spaces (10)
            </p>
          </div>

          {SKILL_SPACES.map((space) => {
            const Icon = space.icon;
            const isActive = activeView === space.id;
            const counts = getSpaceItemCount(space.id);
            return (
              <button
                key={space.id}
                onClick={() => {
                  setActiveView(space.id);
                  setSearchQuery('');
                  setDifficultyFilter('All');
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#FACC15]/15 text-[#FDE047] border border-[#FACC15]/40'
                    : 'text-slate-200 hover:bg-[#0F295C]/70 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FDE047]' : 'text-slate-400'}`} />
                  <span className="truncate">{space.name}</span>
                </span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#07152E] text-[#FDE047]/90">
                  {counts.total}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Role Pill */}
        <div className="p-4 border-t border-[#17356E] bg-[#07152E]/60 space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Users className="w-4 h-4 text-[#FACC15]" />
            <span>Viewing as: <strong className="text-[#FDE047]">{roleFilter}</strong></span>
          </div>
          {isCoachSignedIn ? (
            <button
              onClick={handleSignOut}
              className="w-full py-2 px-3 rounded-xl bg-[#0F295C] hover:bg-rose-600/20 text-slate-200 hover:text-rose-300 border border-[#17356E] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Coach Sign Out
            </button>
          ) : (
            <button
              onClick={() => setSignInMode({ type: 'sign-in' })}
              className="w-full py-2 px-3 rounded-xl bg-[#0F295C] hover:bg-[#FACC15] text-[#FDE047] hover:text-[#0A1F44] border border-[#FACC15]/30 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Coach Sign In
            </button>
          )}
        </div>
      </aside>

      {/* ==========================================
          MOBILE DRAWER
          ========================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#0A1F44] h-full flex flex-col border-r border-[#17356E] z-10 shadow-2xl">
            <div className="p-4 flex items-center justify-between border-b border-[#17356E]">
              <div className="leading-tight">
                <span className="block text-base font-black text-white">Lady Hornet</span>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FDE047]">Softball Diamond Hub</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-[#0F295C] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isCoachSignedIn && (
              <div className="p-3 border-b border-[#17356E]">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setBrandingModalOpen(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#0F295C] border border-[#FACC15]/30 text-[#FDE047] text-xs font-bold flex items-center justify-center gap-2"
                >
                  <ImageIcon className="w-4 h-4" />
                  Change Team Banner Photo
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <button
                onClick={() => {
                  setActiveView('home');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                  activeView === 'home' ? 'bg-[#0F295C] text-[#FDE047]' : 'text-slate-200'
                }`}
              >
                <Home className="w-4 h-4" />
                Home Dashboard
              </button>
              <button
                onClick={() => {
                  setActiveView('schedule');
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold ${
                  activeView === 'schedule' ? 'bg-[#0F295C] text-[#FDE047]' : 'text-slate-200'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Calendar className="w-4 h-4" />
                  Schedule & Calendar
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#07152E] text-[#FDE047]">
                  {schedule.length}
                </span>
              </button>
              <p className="pt-3 pb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                All 10 Skill Spaces
              </p>
              {SKILL_SPACES.map((space) => {
                const Icon = space.icon;
                const isActive = activeView === space.id;
                return (
                  <button
                    key={space.id}
                    onClick={() => {
                      setActiveView(space.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                      isActive ? 'bg-[#FACC15]/15 text-[#FDE047]' : 'text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {space.name}
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-[#17356E]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (isCoachSignedIn) handleSignOut();
                  else setSignInMode({ type: 'sign-in' });
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0F295C] text-[#FDE047] border border-[#FACC15]/30 text-xs font-bold flex items-center justify-center gap-2"
              >
                {isCoachSignedIn ? <LogOut className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                {isCoachSignedIn ? 'Coach Sign Out' : 'Coach Sign In'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MAIN CONTENT AREA
          ========================================== */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-10">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 bg-[#0A1F44]/90 backdrop-blur-md border-b border-[#17356E] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-[#0F295C] border border-[#17356E] text-white"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h2 className="text-sm sm:text-lg font-black text-white truncate">
                {activeView === 'home'
                  ? 'Lady Hornet Softball Diamond Hub'
                  : activeView === 'schedule'
                  ? 'Practice Schedule & Calendar'
                  : activeSpace?.name}
              </h2>
              <p className="hidden sm:block text-xs text-slate-300 truncate">
                {activeView === 'home'
                  ? 'Welcome coaches, players & parents • Official Team Portal'
                  : activeView === 'schedule'
                  ? 'Upcoming practices, bullpens, scrimmages & games'
                  : activeSpace?.desc}
              </p>
            </div>
          </div>

          {/* Role View Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex bg-[#07152E] border border-[#17356E] rounded-xl p-1">
              {['All', 'Coach', 'Player', 'Parent'].map((role) => (
                <button
                  key={role}
                  onClick={() => setRoleFilter(role)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    roleFilter === role
                      ? 'bg-[#FACC15] text-[#0A1F44] shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            {isCoachSignedIn && (
              <button
                onClick={() => openUploadForSpace(activeView, 'reel')}
                className="md:hidden p-2.5 rounded-xl bg-[#FACC15] text-[#0A1F44] font-bold shadow-lg shadow-[#FACC15]/20"
                aria-label="Upload"
              >
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </button>
            )}
          </div>
        </header>

        {/* Mobile Role Filter Bar */}
        <div className="sm:hidden px-4 pt-3 flex items-center gap-1.5 overflow-x-auto">
          {['All', 'Coach', 'Player', 'Parent'].map((role) => (
            <button
              key={role}
              onClick={() => setRoleFilter(role)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 border transition-all ${
                roleFilter === role
                  ? 'bg-[#FACC15] text-[#0A1F44] border-[#FACC15]'
                  : 'bg-[#0A1F44] text-slate-200 border-[#17356E]'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        {/* Main View Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {teamStatus === 'loading' && (
            <p role="status" className="py-20 text-center text-sm font-semibold text-slate-300">
              Loading team info…
            </p>
          )}
          {teamStatus === 'error' && (
            <div role="alert" className="py-20 text-center space-y-4">
              <p className="text-sm font-semibold text-white">The team info couldn't be loaded.</p>
              <button
                type="button"
                onClick={() => {
                  setTeamStatus('loading');
                  refreshTeam();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm"
              >
                Try Again
              </button>
            </div>
          )}

          {/* ==========================================
              HOME DASHBOARD VIEW
              ========================================== */}
          {teamStatus === 'ready' && activeView === 'home' && (
            <>
              {/* Hero Welcome Banner with Team Photo Background Slot */}
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A1F44] via-[#0F295C] to-[#07152E] border-2 border-[#FACC15]/40 p-6 sm:p-8 shadow-2xl">
                {/* Optional Background Team Banner Photo */}
                {bannerSrc && (
                  <>
                    <img
                      src={bannerSrc}
                      alt="Lady Hornet Team Banner"
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#07152E]/95 via-[#0A1F44]/85 to-[#0A1F44]/65" />
                  </>
                )}
                {!bannerSrc && (
                  <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-[#FACC15]/10 blur-3xl pointer-events-none" />
                )}

                {/* Top-Right Change Banner Button */}
                {isCoachSignedIn && (
                  <button
                    onClick={() => setBrandingModalOpen(true)}
                    className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-xl bg-[#07152E]/85 hover:bg-[#FACC15] text-[#FDE047] hover:text-[#0A1F44] border border-[#FACC15]/40 backdrop-blur-sm text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{bannerSrc ? 'Change Banner Photo' : 'Upload Team Photo'}</span>
                    <span className="sm:hidden">Banner</span>
                  </button>
                )}

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pt-6 sm:pt-0">
                  <div className="max-w-3xl space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FACC15]/15 text-[#FDE047] border border-[#FACC15]/40 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                      <Sparkles className="w-3.5 h-3.5" />
                      {roleFilter === 'Coach'
                        ? 'Coach Command View'
                        : roleFilter === 'Parent'
                        ? 'Parent & Family Hub'
                        : roleFilter === 'Player'
                        ? 'Player Training Center'
                        : 'Official Program Portal'}
                    </span>
                    <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white drop-shadow">
                      Lady Hornet Softball <span className="text-[#FDE047]">Diamond Hub</span>
                    </h1>
                    <p className="text-sm sm:text-base text-slate-200 leading-relaxed drop-shadow-sm">
                      Access step-by-step practice drills, coaching cues, and vertical video reels across all 10 core softball skills—optimized for the dugout on your phone or film study at home.
                    </p>
                  </div>
                  {isCoachSignedIn && (
                    <div className="flex flex-wrap gap-3 shrink-0">
                      <button
                        onClick={() => openUploadForSpace('pitching', 'reel')}
                        className="px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm flex items-center gap-2 shadow-lg shadow-[#FACC15]/25 transition-all"
                      >
                        <Upload className="w-4 h-4" />
                        Upload Video Reel
                      </button>
                      <button
                        onClick={() => openUploadForSpace('pitching', 'drill')}
                        className="px-5 py-3 rounded-xl bg-[#0A1F44]/90 hover:bg-[#14336E] text-white border border-[#FACC15]/40 backdrop-blur-sm font-bold text-sm flex items-center gap-2 transition-all"
                      >
                        <BookOpen className="w-4 h-4 text-[#FDE047]" />
                        Add Drill Guide
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Stats Row */}
                <div className="relative z-10 grid grid-cols-3 gap-3 sm:gap-4 mt-6 pt-6 border-t border-[#17356E]/80">
                  <div className="p-3 sm:p-4 rounded-2xl bg-[#07152E]/85 backdrop-blur-sm border border-[#17356E]">
                    <p className="text-xl sm:text-2xl font-black text-[#FDE047]">{SKILL_SPACES.length}</p>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-300">Skill Spaces</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-2xl bg-[#07152E]/85 backdrop-blur-sm border border-[#17356E]">
                    <p className="text-xl sm:text-2xl font-black text-[#FDE047]">{drills.length}</p>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-300">Team Drills</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-2xl bg-[#07152E]/85 backdrop-blur-sm border border-[#17356E]">
                    <p className="text-xl sm:text-2xl font-black text-[#FDE047]">{reels.length}</p>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-300">Video Reels</p>
                  </div>
                </div>
              </section>

              {/* Latest Video Reels Carousel */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="w-5 h-5 text-[#FACC15]" />
                    <h3 className="text-lg font-extrabold text-white">Latest Video Reels</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {reels.length} reels uploaded
                  </span>
                </div>

                <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
                  {reels.slice(0, 6).map((reel) => {
                    const space = SKILL_SPACES.find((s) => s.id === reel.skillId);
                    return (
                      <button
                        key={reel.id}
                        onClick={() => setSelectedReel(reel)}
                        className="group relative snap-start shrink-0 w-44 sm:w-48 aspect-[9/15] rounded-2xl overflow-hidden border border-[#17356E] bg-[#0A1F44] text-left shadow-lg hover:border-[#FACC15]/60 transition-all"
                      >
                        {reel.videoUrl ? (
                          <video
                            src={reel.videoUrl}
                            className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                            muted
                            playsInline
                          />
                        ) : (
                          <div className={`absolute inset-0 bg-gradient-to-b ${reel.accent} group-hover:scale-105 transition-transform duration-300`} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#07152E] via-[#07152E]/30 to-transparent" />

                        {/* Duration badge */}
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[10px] font-bold text-white flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#FACC15]" />
                          {reel.duration}
                        </span>

                        {/* Center Play Button */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-[#FACC15]/90 text-[#0A1F44] flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>

                        {/* Bottom Info */}
                        <div className="absolute bottom-0 inset-x-0 p-3.5 space-y-1">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#FDE047]">
                            {space?.name}
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
                            {reel.title}
                          </h4>
                          <p className="text-[11px] text-slate-300">{reel.author}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 10 Skill Spaces Quick Grid */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="w-5 h-5 text-[#FACC15]" />
                    <h3 className="text-lg font-extrabold text-white">Explore Skill Spaces</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">10 categories</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {SKILL_SPACES.map((space) => {
                    const Icon = space.icon;
                    const { rCount, dCount } = getSpaceItemCount(space.id);
                    return (
                      <button
                        key={space.id}
                        onClick={() => setActiveView(space.id)}
                        className="group p-4 rounded-2xl bg-[#0A1F44] border border-[#17356E] hover:border-[#FACC15]/60 hover:bg-[#0F295C] text-left transition-all flex flex-col justify-between gap-4 shadow-md"
                      >
                        <div className="flex items-start justify-between">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${space.color} flex items-center justify-center text-[#0A1F44] shadow-md`}>
                            <Icon className="w-5 h-5 stroke-[2.2]" />
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-[#FACC15] group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm group-hover:text-[#FDE047] transition-colors">
                            {space.name}
                          </h4>
                          <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                            {space.desc}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-300 pt-2 border-t border-[#17356E]">
                          <span className="px-2 py-0.5 rounded-md bg-[#07152E] text-[#FDE047]">
                            {rCount} reels
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#07152E] text-slate-300">
                            {dCount} drills
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Coach Announcements */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-[#FACC15]" />
                    <h3 className="text-lg font-extrabold text-white">Program Announcements</h3>
                  </div>
                  {isCoachSignedIn && (
                    <button
                      type="button"
                      onClick={() => setAnnouncementModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-bold text-xs flex items-center gap-1.5 shadow-md transition-all"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      New Announcement
                    </button>
                  )}
                </div>
                {announcements.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-[#17356E] bg-[#0A1F44]/50 text-center text-sm text-slate-400">
                    No announcements posted yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="p-5 rounded-2xl bg-[#0A1F44] border border-[#17356E] space-y-2 relative group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FACC15]/15 text-[#FDE047] text-[11px] font-bold">
                            {ann.tag}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">{ann.date}</span>
                            {isCoachSignedIn && (
                              <button
                                type="button"
                                onClick={() => deleteAnnouncement(ann)}
                                title="Delete announcement"
                                className="p-1 rounded-lg text-slate-500 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <h4 className="font-bold text-white">{ann.title}</h4>
                        <p className="text-sm text-slate-300 leading-relaxed">{ann.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Upcoming Schedule Preview on Home Dashboard */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#FACC15]" />
                    <h3 className="text-lg font-extrabold text-white">Upcoming Schedule</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('schedule')}
                    className="text-xs font-bold text-[#FDE047] hover:underline flex items-center gap-1"
                  >
                    View Full Calendar <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {schedule.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="p-4 rounded-2xl bg-[#0A1F44] border border-[#17356E] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          ev.type === 'Game'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : ev.type === 'Bullpen'
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-[#FACC15]/15 text-[#FDE047]'
                        }`}>
                          {ev.type}
                        </span>
                        <span className="text-xs font-semibold text-slate-300">{ev.date}</span>
                      </div>
                      <h4 className="font-bold text-white text-sm">{ev.title}</h4>
                      <div className="flex flex-col gap-1 text-xs text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#FACC15]" /> {ev.time}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FACC15]" /> {ev.location}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Team Photos Gallery Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-[#FACC15]" />
                    <h3 className="text-lg font-extrabold text-white">Team Photos ({teamPhotos.length})</h3>
                  </div>
                  <div>
                    <input
                      ref={teamPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleTeamPhotoUpload}
                      className="hidden"
                    />
                    {isCoachSignedIn && (
                      <button
                        type="button"
                        onClick={() => teamPhotoInputRef.current?.click()}
                        className="px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-bold text-xs flex items-center gap-1.5 shadow-md transition-all"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Photo
                      </button>
                    )}
                  </div>
                </div>

                {teamPhotos.length === 0 && !isCoachSignedIn ? (
                  <div className="p-6 rounded-2xl border border-dashed border-[#17356E] bg-[#0A1F44]/50 text-center text-sm text-slate-400">
                    No team photos posted yet.
                  </div>
                ) : teamPhotos.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => teamPhotoInputRef.current?.click()}
                    className="w-full p-8 rounded-2xl border-2 border-dashed border-[#17356E] hover:border-[#FACC15]/60 bg-[#0A1F44]/50 text-center space-y-2 transition-colors"
                  >
                    <ImageIcon className="w-8 h-8 text-[#FACC15]/70 mx-auto" />
                    <p className="text-sm font-semibold text-white">Tap to upload team photos</p>
                    <p className="text-xs text-slate-400">Share game action shots, practice moments, or team pictures</p>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {teamPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-square rounded-2xl overflow-hidden border border-[#17356E] bg-[#0A1F44] shadow-md hover:border-[#FACC15]/60 transition-all"
                      >
                        <img
                          src={photo.src}
                          alt={photo.name}
                          onClick={() => setSelectedPhoto(photo)}
                          className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#07152E] via-[#07152E]/60 to-transparent flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{photo.name}</p>
                            <p className="text-[10px] text-slate-300">{photo.author} • {photo.date}</p>
                          </div>
                          {isCoachSignedIn && (
                            <button
                              type="button"
                              onClick={() => deleteTeamPhoto(photo)}
                              className="p-1.5 rounded-lg bg-black/60 hover:bg-rose-600 text-white transition-colors shrink-0"
                              title="Delete photo"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* ==========================================
              PRACTICE SCHEDULE & CALENDAR VIEW
              ========================================== */}
          {teamStatus === 'ready' && activeView === 'schedule' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-br from-[#0A1F44] to-[#0F295C] border border-[#17356E]">
                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
                    <Calendar className="w-6 h-6 text-[#FACC15]" />
                    Team Schedule & Practice Calendar
                  </h3>
                  <p className="text-sm text-slate-300">
                    Keep coaches, players, and parents synced on practices, bullpens, scrimmages, and game days.
                  </p>
                </div>
                {isCoachSignedIn && (
                  <button
                    type="button"
                    onClick={() => setEventModalOpen(true)}
                    className="px-5 py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm flex items-center justify-center gap-2 shadow-lg shrink-0"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Add Event
                  </button>
                )}
              </div>

              {schedule.length === 0 ? (
                <div className="p-10 rounded-2xl border-2 border-dashed border-[#17356E] bg-[#0A1F44]/50 text-center space-y-2">
                  <Calendar className="w-8 h-8 text-[#FACC15]/70 mx-auto" />
                  <p className="text-sm font-semibold text-white">No events scheduled yet</p>
                  {isCoachSignedIn && (
                    <p className="text-xs text-slate-400">Tap "Add Event" to post your first practice or game.</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {schedule.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-5 rounded-2xl bg-[#0A1F44] border border-[#17356E] hover:border-[#FACC15]/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            ev.type === 'Game'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : ev.type === 'Bullpen'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'bg-[#FACC15]/15 text-[#FDE047] border border-[#FACC15]/30'
                          }`}>
                            {ev.type}
                          </span>
                          <span className="text-xs font-bold text-slate-200">{ev.date}</span>
                        </div>
                        <h4 className="text-lg font-bold text-white">{ev.title}</h4>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#FACC15]" /> {ev.time}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#FACC15]" /> {ev.location}
                          </span>
                        </div>
                        {ev.notes && (
                          <p className="text-sm text-slate-300 pt-1">{ev.notes}</p>
                        )}
                      </div>
                      {isCoachSignedIn && (
                        <button
                          type="button"
                          onClick={() => deleteEvent(ev)}
                          className="self-start sm:self-center p-2 rounded-xl bg-[#07152E] hover:bg-rose-600 text-slate-400 hover:text-white border border-[#17356E] transition-colors shrink-0"
                          title="Delete event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              SKILL SPACE VIEW (ALL 10 SKILLS)
              ========================================== */}
          {teamStatus === 'ready' && activeSpace && (
            <div className="space-y-8">
              {/* Space Header Banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-br from-[#0A1F44] to-[#0F295C] border border-[#17356E] flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xl">
                <div className="flex items-start gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeSpace.color} flex items-center justify-center text-[#0A1F44] shadow-lg shrink-0`}>
                    <activeSpace.icon className="w-7 h-7 stroke-[2.2]" />
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setActiveView('home')}
                      className="text-xs font-bold text-[#FDE047] hover:underline flex items-center gap-1"
                    >
                      &larr; Back to Home
                    </button>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {activeSpace.name}
                    </h3>
                    <p className="text-sm text-slate-300 max-w-2xl">
                      {activeSpace.desc}
                    </p>
                  </div>
                </div>
                {isCoachSignedIn && (
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openUploadForSpace(activeSpace.id, 'reel')}
                      className="px-4 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-lg transition-all"
                    >
                      <Upload className="w-4 h-4" />
                      Upload Reel
                    </button>
                    <button
                      type="button"
                      onClick={() => openUploadForSpace(activeSpace.id, 'drill')}
                      className="px-4 py-2.5 rounded-xl bg-[#07152E] hover:bg-[#14336E] text-white border border-[#FACC15]/40 font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all"
                    >
                      <BookOpen className="w-4 h-4 text-[#FDE047]" />
                      Add Drill
                    </button>
                  </div>
                )}
              </div>

              {/* Search & Difficulty Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeSpace.name.toLowerCase()} drills & reels...`}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0A1F44] border border-[#17356E] text-sm text-white placeholder:text-slate-400 focus:border-[#FACC15] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  <Filter className="w-4 h-4 text-[#FACC15] mr-1 shrink-0" />
                  {['All', 'Beginner', 'Intermediate', 'Advanced'].map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficultyFilter(level)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 border transition-all ${
                        difficultyFilter === level
                          ? 'bg-[#FACC15] text-[#0A1F44] border-[#FACC15]'
                          : 'bg-[#0A1F44] text-slate-300 border-[#17356E] hover:text-white'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Video Reels Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Video className="w-5 h-5 text-[#FACC15]" />
                    Video Reels ({spaceReels.length})
                  </h4>
                </div>
                {spaceReels.length === 0 ? (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-[#17356E] bg-[#0A1F44]/50 text-center space-y-2">
                    <Video className="w-7 h-7 text-[#FACC15]/70 mx-auto" />
                    <p className="text-sm font-semibold text-white">No video reels here yet</p>
                    <p className="text-xs text-slate-400">
                      {isCoachSignedIn
                        ? `Tap "Upload Reel" to share a training video for ${activeSpace.name}.`
                        : 'Check back soon.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {spaceReels.map((reel) => (
                      <button
                        key={reel.id}
                        type="button"
                        onClick={() => setSelectedReel(reel)}
                        className="group relative aspect-[9/14] rounded-2xl overflow-hidden border border-[#17356E] bg-[#0A1F44] text-left shadow-lg hover:border-[#FACC15]/60 transition-all"
                      >
                        {reel.videoUrl ? (
                          <video
                            src={reel.videoUrl}
                            className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                            muted
                            playsInline
                          />
                        ) : (
                          <div className={`absolute inset-0 bg-gradient-to-b ${reel.accent} group-hover:scale-105 transition-transform duration-300`} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#07152E] via-[#07152E]/30 to-transparent" />
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[10px] font-bold text-white flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#FACC15]" />
                          {reel.duration}
                        </span>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-[#FACC15]/90 text-[#0A1F44] flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                        <div className="absolute bottom-0 inset-x-0 p-3.5 space-y-1">
                          <h5 className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
                            {reel.title}
                          </h5>
                          <p className="text-[11px] text-slate-300">{reel.author} • {reel.date}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Step-by-Step Drills Section */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#FACC15]" />
                    Drill Guides ({spaceDrills.length})
                  </h4>
                </div>
                {spaceDrills.length === 0 ? (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-[#17356E] bg-[#0A1F44]/50 text-center space-y-2">
                    <BookOpen className="w-7 h-7 text-[#FACC15]/70 mx-auto" />
                    <p className="text-sm font-semibold text-white">No drills match your current filter</p>
                    <p className="text-xs text-slate-400">
                      {isCoachSignedIn ? 'Try clearing your search or tap "Add Drill" to create one.' : 'Try clearing your search or filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {spaceDrills.map((drill) => (
                      <div
                        key={drill.id}
                        className="p-5 rounded-2xl bg-[#0A1F44] border border-[#17356E] hover:border-[#FACC15]/50 transition-all space-y-4 shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h5 className="text-base sm:text-lg font-bold text-white">{drill.title}</h5>
                            <p className="text-xs text-slate-300 mt-1">
                              Equipment: <span className="text-slate-200 font-medium">{drill.equipment}</span>
                            </p>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                            drill.difficulty === 'Beginner'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : drill.difficulty === 'Advanced'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-[#FACC15]/15 text-[#FDE047]'
                          }`}>
                            {drill.difficulty}
                          </span>
                          {isCoachSignedIn && (
                            <button
                              type="button"
                              onClick={() => deleteDrill(drill)}
                              title="Delete drill"
                              className="p-1 rounded-lg text-slate-500 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {drill.steps?.length > 0 && (
                          <ol className="space-y-2">
                            {drill.steps.map((step, idx) => (
                              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                                <span className="w-5 h-5 rounded-full bg-[#07152E] border border-[#FACC15]/40 text-[#FDE047] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        )}

                        {drill.cues && (
                          <div className="p-3 rounded-xl bg-[#07152E] border border-[#17356E] flex items-start gap-2">
                            <Info className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                            <p className="text-xs text-slate-200 leading-relaxed">
                              <strong className="text-[#FDE047]">Coach's Cue:</strong> {drill.cues}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {/* ==========================================
          MOBILE BOTTOM NAVIGATION BAR
          ========================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0A1F44]/95 backdrop-blur-md border-t border-[#17356E] px-2 py-2 flex items-center justify-around">
        <button
          onClick={() => setActiveView('home')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${
            activeView === 'home' ? 'text-[#FDE047]' : 'text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-bold">Home</span>
        </button>
        {isCoachSignedIn && (
          <button
            onClick={() => openUploadForSpace(activeView, 'reel')}
            className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl bg-[#FACC15] text-[#0A1F44] font-bold shadow-lg"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span className="text-[10px] font-black">Upload</span>
          </button>
        )}
        <button
          onClick={() => setActiveView('schedule')}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${
            activeView === 'schedule' ? 'text-[#FDE047]' : 'text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-bold">Schedule</span>
        </button>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${
            activeView !== 'home' && activeView !== 'schedule' ? 'text-[#FDE047]' : 'text-slate-400'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-bold">Skills</span>
        </button>
      </nav>

      {/* ==========================================
          TEAM BANNER PHOTO MODAL
          ========================================== */}
      {brandingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#17356E] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ImageIcon className="w-5 h-5 text-[#FACC15]" />
                <h3 className="text-lg font-black text-white">Team Banner Photo</h3>
              </div>
              <button
                onClick={() => setBrandingModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-[#0F295C] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Team Banner Photo Upload Section */}
              <div className="space-y-3 p-4 rounded-2xl bg-[#07152E] border border-[#17356E]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white">Hero Team Banner Photo</h4>
                    <p className="text-xs text-slate-400">Displayed behind the Home Dashboard welcome card</p>
                  </div>
                  {bannerSrc && (
                    <button
                      onClick={resetBanner}
                      className="text-xs text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset
                    </button>
                  )}
                </div>

                <div className="w-full h-28 rounded-xl bg-gradient-to-r from-[#0A1F44] to-[#0F295C] border border-[#17356E] overflow-hidden relative flex items-center justify-center">
                  {bannerSrc ? (
                    <img src={bannerSrc} alt="Team Banner Preview" className="w-full h-full object-cover object-center" />
                  ) : (
                    <div className="text-center text-slate-400 text-xs flex flex-col items-center gap-1">
                      <ImageIcon className="w-6 h-6 text-[#FACC15]/60" />
                      <span>No custom team photo uploaded</span>
                    </div>
                  )}
                </div>

                <input
                  ref={bannerFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => bannerFileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Team Photo from Device
                </button>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={bannerUrlInput}
                      onChange={(e) => setBannerUrlInput(e.target.value)}
                      placeholder="Or paste team photo URL..."
                      className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-[#0A1F44] border border-[#17356E] text-xs text-white focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={applyBannerUrl}
                    className="px-3 py-1.5 rounded-lg bg-[#0F295C] hover:bg-[#17356E] text-xs font-bold text-[#FDE047]"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <button
                onClick={() => setBrandingModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-[#0F295C] hover:bg-[#17356E] text-white font-bold text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          VIDEO REEL LIGHTBOX MODAL
          ========================================== */}
      {selectedReel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] shadow-2xl">
            <button
              onClick={() => setSelectedReel(null)}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 text-white hover:bg-[#FACC15] hover:text-[#0A1F44] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left: Vertical Reel Video Player */}
            <div className="relative md:w-[340px] lg:w-[380px] aspect-[9/14] md:aspect-auto md:min-h-[540px] bg-black flex items-center justify-center shrink-0">
              {selectedReel.videoUrl ? (
                <video
                  src={selectedReel.videoUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <div className={`w-full h-full bg-gradient-to-b ${selectedReel.accent} flex flex-col items-center justify-center p-6 text-center space-y-4`}>
                  <div className="w-16 h-16 rounded-full bg-[#FACC15]/20 border-2 border-[#FACC15] flex items-center justify-center text-[#FACC15]">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </div>
                  <p className="text-sm font-semibold text-white">Sample Reel Preview</p>
                  <p className="text-xs text-slate-300 max-w-[220px]">
                    This sample has no video. Coaches can upload an MP4 or MOV to replace it.
                  </p>
                </div>
              )}
            </div>

            {/* Right: Coaching Notes */}
            <div className="flex-1 p-6 overflow-y-auto space-y-5">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FACC15]/15 text-[#FDE047] text-xs font-bold mb-2">
                  {SKILL_SPACES.find((s) => s.id === selectedReel.skillId)?.name}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-white">{selectedReel.title}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Uploaded by <span className="text-slate-200 font-semibold">{selectedReel.author}</span> • {selectedReel.date} • {selectedReel.duration}
                </p>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{selectedReel.description}</p>

              {selectedReel.cues?.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                    Key Coaching Points
                  </h4>
                  <ul className="space-y-2">
                    {selectedReel.cues.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                        <span>{cue}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {isCoachSignedIn && (
                <button
                  type="button"
                  onClick={() => deleteReel(selectedReel)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold transition-colors"
                >
                  Delete Reel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          UPLOAD REEL / DRILL MODAL
          ========================================== */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#17356E] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Upload className="w-5 h-5 text-[#FACC15]" />
                <h3 className="text-lg font-black text-white">
                  {uploadType === 'reel' ? 'Upload Video Reel' : 'Add Drill Guide'}
                </h3>
              </div>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-[#0F295C] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Toggle Reel / Drill */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#07152E] rounded-xl border border-[#17356E]">
                <button
                  type="button"
                  onClick={() => setUploadType('reel')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    uploadType === 'reel'
                      ? 'bg-[#FACC15] text-[#0A1F44]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Video Reel
                </button>
                <button
                  type="button"
                  onClick={() => setUploadType('drill')}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${
                    uploadType === 'drill'
                      ? 'bg-[#FACC15] text-[#0A1F44]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Drill Guide
                </button>
              </div>

              {/* Skill Space Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Skill Space</label>
                <select
                  value={formSkillId}
                  onChange={(e) => setFormSkillId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                >
                  {SKILL_SPACES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {uploadType === 'reel' ? 'Reel Title' : 'Drill Title'}
                </label>
                <input
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={uploadType === 'reel' ? 'e.g., Quick Release Catcher Transfer' : 'e.g., Two-Knee Tee Isolation'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>

              {uploadType === 'reel' ? (
                <>
                  {/* File Picker */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Upload Local Video (MP4 / MOV)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-4 px-4 rounded-xl border-2 border-dashed border-[#17356E] hover:border-[#FACC15] bg-[#07152E] text-center transition-colors"
                    >
                      <Upload className="w-5 h-5 text-[#FACC15] mx-auto mb-1" />
                      <p className="text-xs font-semibold text-white">
                        {formVideoFile ? formVideoFile.name : 'Tap to choose video from phone or computer'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Up to 200 MB. Everyone on the site can watch it.</p>
                    </button>
                  </div>

                  {/* Duration & Description */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Or Video Link (Optional)</label>
                      <input
                        type="url"
                        value={formVideoFile ? '' : formVideoUrl}
                        onChange={(e) => {
                          setFormVideoFile(null);
                          setFormVideoUrl(e.target.value);
                        }}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-xs text-white focus:border-[#FACC15] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Duration</label>
                      <input
                        type="text"
                        value={formDuration}
                        onChange={(e) => setFormDuration(e.target.value)}
                        placeholder="0:45"
                        className="w-full px-3 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-xs text-white focus:border-[#FACC15] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Description</label>
                    <textarea
                      rows={2}
                      value={formDesc}
                      onChange={(e) => setFormDesc(e.target.value)}
                      placeholder="What does this reel teach?"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Key Coaching Points (comma separated)
                    </label>
                    <input
                      type="text"
                      value={formCues}
                      onChange={(e) => setFormCues(e.target.value)}
                      placeholder="Eyes on ball, Soft hands, Follow through"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Difficulty</label>
                      <select
                        value={formDifficulty}
                        onChange={(e) => setFormDifficulty(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">Equipment</label>
                      <input
                        type="text"
                        value={formEquipment}
                        onChange={(e) => setFormEquipment(e.target.value)}
                        placeholder="Tee, Net, Balls"
                        className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      Steps (one per line)
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={formSteps}
                      onChange={(e) => setFormSteps(e.target.value)}
                      placeholder={"Set up in athletic stance...\nPerform 10 slow reps...\nFinish balanced..."}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">Coach's Key Cue</label>
                    <input
                      type="text"
                      value={formCues}
                      onChange={(e) => setFormCues(e.target.value)}
                      placeholder="Keep head quiet through contact"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm shadow-lg shadow-[#FACC15]/20 transition-all"
              >
                {uploadType === 'reel' ? 'Publish Video Reel' : 'Save Drill Guide'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastMessage.kind === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-20 md:bottom-6 right-6 left-6 sm:left-auto z-[60] px-4 py-3 rounded-xl font-bold text-sm shadow-2xl flex items-center gap-2 ${
            toastMessage.kind === 'error' ? 'bg-rose-600 text-white' : 'bg-[#FACC15] text-[#0A1F44]'
          }`}
        >
          {toastMessage.kind === 'error' ? <Info className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {toastMessage.text}
        </div>
      )}

      {/* Full-Size Photo Viewer Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-[#FACC15] hover:text-[#0A1F44] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedPhoto.src}
              alt={selectedPhoto.name}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-white">{selectedPhoto.name}</h4>
                <p className="text-xs text-slate-400">{selectedPhoto.author} • {selectedPhoto.date}</p>
              </div>
              {isCoachSignedIn && (
                <button
                  onClick={() => deleteTeamPhoto(selectedPhoto)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-bold transition-colors"
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          ADD SCHEDULE EVENT MODAL
          ========================================== */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#17356E] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#FACC15]" />
                <h3 className="text-lg font-black text-white">Add Schedule Event</h3>
              </div>
              <button
                onClick={() => setEventModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-[#0F295C] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddEvent} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Event Title</label>
                <input
                  required
                  type="text"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  placeholder="e.g., Full Team Practice"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Type</label>
                  <select
                    value={newEventType}
                    onChange={(e) => setNewEventType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  >
                    <option value="Practice">Practice</option>
                    <option value="Bullpen">Bullpen</option>
                    <option value="Game">Game</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Date</label>
                  <input
                    required
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Time</label>
                  <input
                    type="text"
                    value={newEventTime}
                    onChange={(e) => setNewEventTime(e.target.value)}
                    placeholder="4:30 PM – 6:00 PM"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Location</label>
                  <input
                    type="text"
                    value={newEventLocation}
                    onChange={(e) => setNewEventLocation(e.target.value)}
                    placeholder="Main Field"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={newEventNotes}
                  onChange={(e) => setNewEventNotes(e.target.value)}
                  placeholder="Uniform colors, gear needed, or practice focus..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm shadow-lg transition-all"
              >
                Save to Schedule
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          NEW ANNOUNCEMENT MODAL
          ========================================== */}
      {announcementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-[#0A1F44] border border-[#17356E] rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#17356E] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#FACC15]" />
                <h3 className="text-lg font-black text-white">Post Announcement</h3>
              </div>
              <button
                onClick={() => setAnnouncementModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-[#0F295C] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddAnnouncement} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Title</label>
                <input
                  required
                  type="text"
                  value={newAnnTitle}
                  onChange={(e) => setNewAnnTitle(e.target.value)}
                  placeholder="e.g., Weather Update: Indoor Practice"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Audience Tag</label>
                  <select
                    value={newAnnTag}
                    onChange={(e) => setNewAnnTag(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  >
                    <option value="Parents & Players">Parents & Players</option>
                    <option value="Coaches Notice">Coaches Notice</option>
                    <option value="Game Day">Game Day</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Date / Time Label</label>
                  <input
                    type="text"
                    value={newAnnDate}
                    onChange={(e) => setNewAnnDate(e.target.value)}
                    placeholder="Today • 5:00 PM"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Message</label>
                <textarea
                  required
                  rows={3}
                  value={newAnnBody}
                  onChange={(e) => setNewAnnBody(e.target.value)}
                  placeholder="Share details with coaches, players, and parents..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#07152E] border border-[#17356E] text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>
              <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0A1F44] font-black text-sm shadow-lg transition-all"
            >
              Post Announcement
            </button>
          </form>
        </div>
      </div>
      )}

      {signInMode && (
        <CoachSignIn
          mode={signInMode}
          onModeChange={setSignInMode}
          onClose={() => setSignInMode(null)}
          onSignedIn={async (message) => {
            setSignInMode(null);
            const isCoach = await refreshTeam();
            if (isCoach === false) showToast("This account isn't a coach account, so it can only view.", 'error');
            else showToast(message);
          }}
        />
      )}

      {/* Shown while something is being saved, so it isn't sent twice */}
      {busyMessage && (
        <div role="status" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
          <p className="px-6 py-4 rounded-2xl bg-[#0A1F44] border border-[#FACC15]/40 text-sm font-bold text-white shadow-2xl">
            {busyMessage}
          </p>
        </div>
      )}
    </div>
  );
}
