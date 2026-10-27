"use client";

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Toaster, toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import '../i18n';
import { storage } from '../utils/storage';
import { supabase } from '../utils/supabaseClient';
import { fillMissingImages } from '../utils/imageService';
import Auth from '../components/Auth';
import VocabCard from '../components/VocabCard';
import AddWordModal from '../components/AddWordModal';
import ImportModal from '../components/ImportModal';
import ImportExportModal from '../components/ImportExportModal';
import SetSelector from '../components/SetSelector';
import ConfirmDialog from '../components/ConfirmDialog';
import DeleteImagesModal from '../components/DeleteImagesModal';
import DictionaryPopup from '../components/DictionaryPopup';
import { MotionDiv, MotionButton, motion } from '../components/ui/Motion';
import Skeleton, { SkeletonVocabCard } from '../components/ui/Skeleton';

// Loading Component
const ModeLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-950">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-400 font-medium animate-pulse">Loading mode...</p>
    </div>
  </div>
);

// Dynamic Imports (Lazy load when needed)
const FlashcardsMode = dynamic(() => import('../components/FlashcardsMode'), { loading: () => <ModeLoading />, ssr: false });
const LearnMode = dynamic(() => import('../components/LearnMode'), { loading: () => <ModeLoading />, ssr: false });
const WriteMode = dynamic(() => import('../components/WriteMode'), { loading: () => <ModeLoading />, ssr: false });
const SpellMode = dynamic(() => import('../components/SpellMode'), { loading: () => <ModeLoading />, ssr: false });
const MatchMode = dynamic(() => import('../components/MatchMode'), { loading: () => <ModeLoading />, ssr: false });
const TestMode = dynamic(() => import('../components/TestMode'), { loading: () => <ModeLoading />, ssr: false });
const YoutubeDictation = dynamic(() => import('../components/YoutubeDictation'), { loading: () => <ModeLoading />, ssr: false });
const SpeakingMode = dynamic(() => import('../components/SpeakingMode'), { loading: () => <ModeLoading />, ssr: false });

export default function Page() {
  const { t, i18n } = useTranslation();
  const [session, setSession] = useState(null);
  const [vocabulary, setVocabulary] = useState([]);
  const [sets, setSets] = useState([]);
  const [currentSet, setCurrentSet] = useState(null);
  const [statusCounts, setStatusCounts] = useState({ notLearned: 0, learning: 0, learned: 0, due: 0 });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportExportModal, setShowImportExportModal] = useState(false);
  const [editWord, setEditWord] = useState(null);
  const [highlightedWord, setHighlightedWord] = useState('');
  const [currentMode, setCurrentMode] = useState('browse');
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, type: null, id: null, title: '', message: '' });
  const [showDeleteImagesModal, setShowDeleteImagesModal] = useState(false);
  const [autoFillConfirm, setAutoFillConfirm] = useState({ isOpen: false, count: 0 });
  const [theme, setTheme] = useState('dark');
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillProgress, setAutoFillProgress] = useState({ current: 0, total: 0 });
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Check for reduced motion preference
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Mount check for SSR
  useEffect(() => {
    setMounted(true);
  }, []);

  // Quản lý Authentication
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.access_token) {
        localStorage.setItem('vocab_ext_token', session.access_token);
        window.dispatchEvent(new CustomEvent('vocab_token_updated', { detail: { token: session.access_token } }));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.access_token) {
        localStorage.setItem('vocab_ext_token', session.access_token);
        window.dispatchEvent(new CustomEvent('vocab_token_updated', { detail: { token: session.access_token } }));
      } else {
        localStorage.removeItem('vocab_ext_token');
        window.dispatchEvent(new CustomEvent('vocab_token_updated', { detail: { token: null } }));
        setSets([]);
        setVocabulary([]);
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Khởi tạo dữ liệu khi có session
  useEffect(() => {
    if (session) {
      loadInitialData();
    } else {
      setIsLoading(false);
    }
  }, [session]);

  const loadInitialData = async () => {
    setIsLoading(true);
    const userProfile = await storage.getProfile();
    setProfile(userProfile);
    if (userProfile?.theme) setTheme(userProfile.theme);
    await loadData();
    setIsLoading(false);
  };

  const loadData = useCallback(async () => {
    const allSets = await storage.getSets();
    const current = await storage.getCurrentSet();
    const counts = await storage.getStatusCounts(current?.id);

    setSets(allSets);
    setCurrentSet(current);
    setVocabulary(current?.words || []);
    setStatusCounts(counts);
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (session) storage.setTheme(theme);
  }, [theme, session]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast.error(error.message);
    else toast.success(i18n.language === 'vi' ? 'Đã đăng xuất' : 'Logged out');
  };

  const toggleLanguage = () => {
    const newLang = i18n.language === 'vi' ? 'en' : 'vi';
    i18n.changeLanguage(newLang);
  };

  const handleSelectSet = async (setId) => {
    await storage.setCurrentSet(setId);
    await loadData();
  };

  const handleCreateSet = async (name, description) => {
    const toastId = toast.loading(t('common.creatingSet'));
    const newSet = await storage.createSet(name, description);

    if (newSet) {
      await storage.setCurrentSet(newSet.id);
      await loadData();
      toast.success(`${t('common.setCreated')} "${name}"!`, { id: toastId });
    } else {
      toast.error(t('common.createSetError'), { id: toastId });
    }
  };

  const handleDeleteSet = (setId) => {
    const set = sets.find(s => s.id === setId);
    setDeleteConfirm({
      isOpen: true,
      type: 'set',
      id: setId,
      title: t('common.deleteSet'),
      message: `${t('common.confirmDeleteSet')} "${set?.name}"?`
    });
  };

  const confirmDelete = async () => {
    const toastId = toast.loading('Đang xử lý...');
    try {
      let success = false;
      if (deleteConfirm.type === 'word') {
        success = await storage.deleteWord(deleteConfirm.id);
      } else if (deleteConfirm.type === 'set') {
        success = await storage.deleteSet(deleteConfirm.id);
      }

      if (success) {
        toast.success(`${deleteConfirm.type === 'word' ? t('common.wordDeleted') : t('common.setDeleted')}!`, { id: toastId });
      } else {
        toast.error(`${deleteConfirm.type === 'word' ? t('common.deleteWordError') : t('common.deleteSetError')}!`, { id: toastId });
      }
    } catch (error) {
      toast.error('Lỗi hệ thống khi xóa dữ liệu', { id: toastId });
    } finally {
      setDeleteConfirm({ isOpen: false, type: null, id: null, title: '', message: '' });
      await loadData();
    }
  };

  const handleAddWord = async (wordData) => {
    if (editWord) {
      await storage.updateWord(editWord.id, wordData);
      setEditWord(null);
    } else {
      await storage.addWord(wordData);
    }
    await loadData();
  };

  const handleSaveSelectedWord = (word) => {
    const cleanedWord = word.trim();
    if (!cleanedWord) return;
    setEditWord(null);
    setHighlightedWord(cleanedWord);
    setShowAddModal(true);
    setTimeout(() => {
      const termInput = document.getElementById('term');
      if (termInput) {
        termInput.focus();
        termInput.select();
      }
    }, 0);
  };

  const handleAutoFill = () => {
    const missingCount = vocabulary.filter(w => !w.image).length;
    if (missingCount === 0) {
      toast.success(t('common.allImagesExist'));
      return;
    }

    setAutoFillConfirm({
      isOpen: true,
      count: missingCount
    });
  };

  const processAutoFill = async () => {
    setIsAutoFilling(true);
    const toastId = toast.loading(t('common.autoFillingImages'));

    try {
      const { updated, failed } = await fillMissingImages(
        vocabulary,
        (current, total) => setAutoFillProgress({ current, total })
      );

      if (updated.length > 0) {
        await storage.saveVocabulary(updated);
        await loadData();
        toast.success(`${t('common.addedImages')} ${updated.length}!`, { id: toastId });
      } else {
        toast(t('common.noNewImages'), { id: toastId });
      }
    } catch (error) {
      console.error(error);
      toast.error(t('common.autoFillError'), { id: toastId });
    } finally {
      setIsAutoFilling(false);
      setAutoFillProgress({ current: 0, total: 0 });
    }
  };

  const handleDeleteImages = async (sources) => {
    const toastId = toast.loading('Đang xóa ảnh...');
    try {
      const updates = [];
      vocabulary.forEach(word => {
        if (!word.image) return;
        const url = word.image.toLowerCase();
        let shouldDelete = false;

        if (sources.includes('pexels') && url.includes('pexels.com')) shouldDelete = true;
        if (sources.includes('pixabay') && url.includes('pixabay.com')) shouldDelete = true;
        if (sources.includes('unsplash') && url.includes('unsplash.com')) shouldDelete = true;

        if (shouldDelete) {
          updates.push({ id: word.id, image: null });
        }
      });

      if (updates.length > 0) {
        await storage.saveVocabulary(updates);
        await loadData();
        toast.success(`${t('common.deletedImages')} ${updates.length}!`, { id: toastId });
      } else {
        toast.success(t('common.noImagesToDelete'), { id: toastId });
      }
    } catch (error) {
      console.error(error);
      toast.error('Lỗi khi xóa ảnh', { id: toastId });
    }
  };

  const handleToggleStar = async (id) => {
    await storage.toggleStar(id);
    await loadData();
  };

  const handleUpdateStats = async (id, isCorrect, mode) => {
    await storage.updateStats(id, isCorrect, mode);
    await loadData();
  };

  const handleSRSUpdate = async (id, rating) => {
    await storage.updateSRS(id, rating);
    await loadData();
  };

  const handleDeleteWord = (id) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'word',
      id: id,
      title: t('common.deleteWord'),
      message: t('common.confirmDeleteWord')
    });
  };

  const handleImport = async (words) => {
    await storage.importWords(words);
    await loadData();
    setShowImportModal(false);
    toast.success(t('common.importSuccess'));
  };

  const handleImportExcel = async (words) => {
    await storage.importWords(words);
    await loadData();
    toast.success(`${t('common.importedWords')} ${words.length}!`);
  };

  const handleExport = () => {
    if (vocabulary.length === 0) {
      toast.error(t('common.noWordsToExport'));
      return;
    }

    const exportText = vocabulary.map(word => {
      const parts = [
        word.term || '',
        word.definition || '',
        word.phonetic || '',
        word.type || '',
        word.level || '',
        word.topic || '',
        word.example || '',
        word.example_definition || '',
        word.synonym || '',
        word.antonym || '',
        word.collocation || '',
        word.note || '',
        word.image || ''
      ];
      return parts.join(' | ');
    }).join('\n');

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentSet?.name || 'vocabulary'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(t('common.exportSuccess'));
  };

  if (!session) {
    return (
      <>
        <Auth />
        <Toaster position="top-center" />
      </>
    );
  }

  // Chế độ Ôn tập: Chỉ lấy những từ đến hạn
  const dueWords = vocabulary.filter(w => !w.nextReview || new Date(w.nextReview) <= new Date());

  // Mode components render
  if (currentMode === 'flashcards' || currentMode === 'review') {
    return (
      <FlashcardsMode
        vocabulary={dueWords}
        statusCounts={statusCounts}
        onUpdateSRS={handleSRSUpdate}
        onToggleStar={handleToggleStar}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'learn') {
    return (
      <LearnMode
        vocabulary={vocabulary}
        statusCounts={statusCounts}
        onUpdateStats={handleUpdateStats}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'write') {
    return (
      <WriteMode
        vocabulary={vocabulary}
        statusCounts={statusCounts}
        onUpdateStats={handleUpdateStats}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'spell') {
    return (
      <SpellMode
        vocabulary={vocabulary}
        statusCounts={statusCounts}
        onUpdateStats={handleUpdateStats}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'test') {
    return (
      <TestMode
        vocabulary={vocabulary}
        statusCounts={statusCounts}
        onUpdateStats={handleUpdateStats}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'match') {
    return (
      <MatchMode
        vocabulary={vocabulary}
        statusCounts={statusCounts}
        onUpdateStats={handleUpdateStats}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (currentMode === 'dictation') {
    return (
      <YoutubeDictation
        user={session.user}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
      />
    );
  }

  if (currentMode === 'speaking') {
    return (
      <SpeakingMode
        vocabulary={vocabulary}
        onExit={() => { loadData(); setCurrentMode('browse'); }}
        theme={theme}
      />
    );
  }

  // Filter vocabulary based on search
  const filteredVocabulary = vocabulary.filter(w => 
    w.term.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Show skeleton while loading
  if (isLoading && mounted) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#020617] transition-colors duration-300">
        <header className="bg-gradient-to-b from-primary-100/50 dark:from-primary-900/20 to-transparent border-b border-gray-200 dark:border-white/5 pt-8 pb-12">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-1">
                  <MotionDiv variant="slide-up" delay={100} className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tighter">
                    {t('common.welcome')}, <span className="text-primary-600 dark:text-primary-500">{profile?.username || (i18n.language === 'vi' ? 'Bạn' : 'Guest')}</span>
                  </MotionDiv>
                  <p className="text-gray-500 font-medium text-sm md:text-base">{t('common.syncText')}</p>
                </div>
                <Skeleton variant="button" width="120px" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                {[1,2,3,4].map((stat, i) => (
                  <MotionDiv key={i} variant="slide-up" delay={200 + i * 50} className="glass-effect rounded-3xl p-6 border border-white/10 bg-white/5 shadow-xl">
                    <Skeleton variant="text" width="40%" className="text-xs font-black text-gray-500 uppercase tracking-widest" />
                    <Skeleton variant="heading" width="30%" className="text-3xl font-black" />
                  </MotionDiv>
                ))}
              </div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 md:px-8 pb-32">
          <MotionDiv variant="slide-up" delay={300} className="my-8 md:my-12 flex md:grid md:grid-cols-3 lg:grid-cols-6 gap-4 pb-4 overflow-x-auto no-scrollbar snap-x snap-mandatory">
            {[1,2,3,4,5,6,7,8].map((mode, i) => (
              <MotionDiv key={mode} variant="slide-up" delay={350 + i * 30} className="group min-w-[140px] md:min-w-0 p-6 glass-effect rounded-[2rem] hover:bg-white/10 transition-all border border-white/5 text-center relative overflow-hidden snap-center">
                <Skeleton variant="circle" width="48px" height="48px" className="mx-auto mb-3" />
                <Skeleton variant="text" width="60%" className="mx-auto font-black text-white text-sm" />
                <Skeleton variant="text" width="40%" className="mx-auto text-[10px] text-gray-500 font-bold uppercase mt-1" />
              </MotionDiv>
            ))}
          </MotionDiv>
          <div className="flex flex-col md:flex-row gap-4 mb-12 md:mb-20">
            <Skeleton variant="input" />
            <div className="flex items-center overflow-x-auto no-scrollbar gap-2 md:gap-4 pb-2 md:pb-0">
              <Skeleton variant="button" width="140px" />
              <Skeleton variant="button" width="140px" />
              <Skeleton variant="button" width="48px" />
              <Skeleton variant="button" width="100px" />
              <Skeleton variant="button" width="80px" />
            </div>
          </div>
          <MotionDiv variant="slide-up" delay={400} className="relative">
            <div className="max-h-[calc(100vh-320px)] md:max-h-[850px] overflow-y-auto no-scrollbar pb-10">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 stagger-1">
                {[1,2,3,4,5,6].map((i) => (
                  <SkeletonVocabCard key={i} />
                ))}
              </div>
            </div>
          </MotionDiv>
        </main>
        <Toaster position="top-center" />
      </div>
    );
  }

  const studyModes = [
    { id: 'flashcards', label: t('modes.flashcards'), icon: '🎴', desc: t('modes.flashcardsDesc') },
    { id: 'learn', label: t('modes.learn'), icon: '🎓', desc: t('modes.learnDesc') },
    { id: 'write', label: t('modes.write'), icon: '✍️', desc: t('modes.writeDesc') },
    { id: 'review', label: t('modes.review'), icon: '🔄', desc: t('modes.reviewDesc') },
    { id: 'spell', label: t('modes.spell'), icon: '🎧', desc: t('modes.spellDesc') },
    { id: 'speaking', label: t('modes.speaking'), icon: '🎙️', desc: t('modes.speakingDesc') },
    { id: 'dictation', label: t('modes.video'), icon: '📺', desc: t('modes.videoDesc') },
    { id: 'test', label: t('modes.test'), icon: '📝', desc: t('modes.testDesc') }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#020617] transition-colors duration-300">
      <header className="bg-gradient-to-b from-primary-100/50 dark:from-primary-900/20 to-transparent border-b border-gray-200 dark:border-white/5 pt-8 pb-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-mesh opacity-50" aria-hidden="true" />
        <div className="absolute inset-0 bg-noise opacity-[0.02]" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 md:px-8 relative">
          <div className="flex flex-col gap-8">
            <MotionDiv variant="slide-up" delay={0} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <MotionDiv variant="slide-up" delay={100} className="space-y-1">
                <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tighter">
                  {t('common.welcome')}, <span className="text-primary-600 dark:text-primary-500">{profile?.username || (i18n.language === 'vi' ? 'Bạn' : 'Guest')}</span>
                </h1>
                <p className="text-gray-500 font-medium text-sm md:text-base">{t('common.syncText')}</p>
              </MotionDiv>

              <MotionDiv variant="slide-up" delay={150} className="flex items-center gap-4 w-full md:w-auto">
                <MotionButton
                  onClick={handleLogout}
                  variant="scale"
                  className="flex items-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 transition-all shadow-sm font-semibold text-sm group"
                  title={t('common.logout')}
                >
                  <motion.svg className="w-4 h-4" animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 0.5 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </motion.svg>
                  <span className="hidden sm:inline">{t('common.logout')}</span>
                </MotionButton>
                <MotionButton
                  onClick={toggleLanguage}
                  variant="scale"
                  className="p-3 bg-white dark:bg-white/10 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/20 transition-all shadow-sm font-bold text-xs"
                  title={t('common.language')}
                >
                  {i18n.language === 'vi' ? 'VN' : 'EN'}
                </MotionButton>
                <MotionButton
                  onClick={toggleTheme}
                  variant="scale"
                  className="p-3 bg-white dark:bg-white/10 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/20 transition-all shadow-sm"
                  aria-label={theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}
                >
                  <motion.span
                    animate={{ rotate: theme === 'dark' ? 180 : 0, scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.3 }}
                  >
                    {theme === 'dark' ? '☀️' : '🌙'}
                  </motion.span>
                </MotionButton>
                <MotionDiv variant="slide-up" delay={200} className="flex-1 md:flex-none">
                  <SetSelector
                    sets={sets}
                    currentSet={currentSet}
                    onSelectSet={handleSelectSet}
                    onCreateSet={handleCreateSet}
                    onDeleteSet={handleDeleteSet}
                  />
                </MotionDiv>
              </MotionDiv>
            </MotionDiv>

            {/* Stats Dashboard */}
            <MotionDiv variant="slide-up" delay={200} stagger={80} className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
              {[
                { label: t('common.notLearned'), val: statusCounts.notLearned, color: 'blue', icon: '🆕', bg: 'bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/20' },
                { label: t('common.learning'), val: statusCounts.learning, color: 'amber', icon: '⚡', bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/20' },
                { label: t('common.mastered'), val: statusCounts.learned, color: 'emerald', icon: '🎓', bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/20' },
                { label: t('common.due'), val: statusCounts.due, color: 'rose', icon: '📅', bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/20' }
              ].map((stat, i) => (
                <MotionDiv key={i} variant="slide-up" className={`glass-effect rounded-3xl p-6 border ${stat.border} ${stat.bg} shadow-xl group`} whileHover={{ y: -2, boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)' }}>
                  <div className="text-xs font-black text-gray-500 uppercase tracking-widest mb-1">{stat.label}</div>
                  <div className={`text-3xl font-black ${stat.text} flex items-center justify-between`}>
                    <motion.span 
                      animate={{ scale: [1, 1.05, 1] }} 
                      transition={{ delay: i * 0.1, duration: 0.8, repeat: Infinity, repeatDelay: 2 }}
                    >
                      {stat.val}
                    </motion.span>
                    <span className="text-2xl opacity-30">{stat.icon}</span>
                  </div>
                </MotionDiv>
              ))}
            </MotionDiv>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 pb-32">
        {/* Study Modes Horizontal Scroll on Mobile, Grid on Desktop */}
        <MotionDiv 
          variant="slide-up" 
          delay={300} 
          stagger={40}
          className="my-8 md:my-12 flex md:grid md:grid-cols-3 lg:grid-cols-6 gap-4 pb-4 overflow-x-auto no-scrollbar snap-x snap-mandatory"
        >
          {studyModes.map((mode, i) => (
            <MotionButton
              key={mode.id}
              onClick={() => setCurrentMode(mode.id)}
              variant="scale"
              className="group min-w-[140px] md:min-w-0 p-6 glass-effect rounded-[2rem] hover:bg-white/10 transition-all border border-white/5 text-center relative overflow-hidden snap-center"
              whileHover={{ y: -2, boxShadow: '0 16px 32px -8px rgba(0,0,0,0.12)' }}
            >
              <motion.div 
                className="text-3xl mb-3" 
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ delay: i * 0.1, duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
              >
                {mode.icon}
              </motion.div>
              <div className="font-black text-white text-sm">{mode.label}</div>
              <div className="text-[10px] text-gray-500 font-bold uppercase mt-1">{mode.desc}</div>
            </MotionButton>
          ))}
        </MotionDiv>

        {/* Action Bar */}
        <MotionDiv variant="slide-up" delay={400} className="flex flex-col md:flex-row gap-4 mb-12 md:mb-20">
          <MotionDiv variant="slide-left" className="w-full md:flex-1">
            <input
              type="text"
              placeholder={t('common.search')}
              className="input w-full md:flex-1 px-6 md:px-8 py-4 md:py-5 rounded-2xl md:rounded-3xl text-white outline-none focus:border-primary-500 transition-all text-sm md:text-base"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label={t('common.search')}
            />
          </MotionDiv>
          <MotionDiv variant="slide-right" stagger={50} className="flex items-center overflow-x-auto no-scrollbar gap-2 md:gap-4 pb-2 md:pb-0">
            <MotionButton
              onClick={() => setShowAddModal(true)}
              variant="scale"
              className="px-6 md:px-10 py-4 md:py-5 bg-white text-black rounded-2xl md:rounded-3xl font-black hover:scale-105 transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-2 text-sm md:text-base whitespace-nowrap shrink-0"
            >
              <motion.span animate={{ rotate: [0, 90, 0] }} transition={{ duration: 1, repeat: Infinity, repeatDelay: 3 }}>+</motion.span>
              <span>{t('common.addWord')}</span>
            </MotionButton>
            <MotionButton
              onClick={handleAutoFill}
              disabled={isAutoFilling}
              variant="scale"
              className="px-6 md:px-8 py-4 md:py-5 glass-effect rounded-2xl md:rounded-3xl font-black hover:bg-white/10 transition-all border border-white/10 text-white flex items-center justify-center gap-2 group text-sm md:text-base whitespace-nowrap shrink-0"
            >
              {isAutoFilling ? (
                <>
                  <motion.div className="w-4 h-4 md:w-5 md:h-5 border-[3px] md:border-4 border-white/20 border-t-white rounded-full animate-spin" />
                  <span>{Math.round((autoFillProgress.current / autoFillProgress.total) * 100) || 0}%</span>
                </>
              ) : (
                <>
                  <motion.span className="group-hover:rotate-12 transition-transform">🖼️</motion.span>
                  <span className="md:inline">{t('common.autoFill')}</span>
                </>
              )}
            </MotionButton>
            <MotionButton
              onClick={() => setShowDeleteImagesModal(true)}
              variant="scale"
              className="px-4 py-4 md:py-5 glass-effect rounded-2xl md:rounded-3xl font-black hover:bg-white/10 transition-all border border-white/10 text-white flex items-center justify-center gap-2 text-sm md:text-base whitespace-nowrap shrink-0"
              title={t('common.deleteImages') || 'Xóa ảnh'}
            >
              🗑️
            </MotionButton>
            <MotionButton
              onClick={() => setShowImportModal(true)}
              variant="scale"
              className="px-4 md:px-8 py-4 md:py-5 glass-effect rounded-2xl md:rounded-3xl font-black hover:bg-white/10 transition-all border border-white/10 text-white text-sm md:text-base whitespace-nowrap shrink-0"
              title="Nhập dữ liệu"
            >
              📥 <span className="hidden md:inline">{t('common.import')}</span>
            </MotionButton>
            <MotionButton
              onClick={() => setShowImportExportModal(true)}
              variant="scale"
              className="px-4 md:px-8 py-4 md:py-5 bg-green-500/10 border border-green-500/20 text-green-400 rounded-2xl md:rounded-3xl font-black hover:bg-green-500/20 transition-all text-sm md:text-base whitespace-nowrap shrink-0"
              title="Import/Export Excel"
            >
              📊 <span className="hidden md:inline">Excel</span>
            </MotionButton>
          </MotionDiv>
        </MotionDiv>

        {/* Vocabulary Grid - Restricted Height with Scroll */}
        <MotionDiv variant="slide-up" delay={500} className="relative">
          <div className="max-h-[calc(100vh-320px)] md:max-h-[850px] overflow-y-auto no-scrollbar pb-10">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 stagger-1">
              {filteredVocabulary.length > 0 ? (
                filteredVocabulary.map((word, index) => (
                  <VocabCard
                    key={word.id}
                    word={word}
                    index={index}
                    onEdit={(w) => { setEditWord(w); setShowAddModal(true); }}
                    onDelete={(id) => handleDeleteWord(id)}
                    onToggleStar={handleToggleStar}
                  />
                ))
              ) : (
                <MotionDiv variant="scale" className="col-span-full py-20 text-center glass-effect rounded-[2.5rem] border border-white/5">
                  <motion.div 
                    className="text-5xl mb-4" 
                    animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  >
                    🔍
                  </motion.div>
                  <h3 className="text-xl font-bold text-white">{t('common.noWords')}</h3>
                  <p className="text-gray-500 mt-2">{t('common.trySearch')}</p>
                </MotionDiv>
              )}
            </div>
          </div>
          {/* Fading overlay at the bottom to indicate more content */}
          <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-gray-50 dark:from-[#020617] to-transparent pointer-events-none z-10" />
        </MotionDiv>
      </main>

      <AddWordModal isOpen={showAddModal} onClose={() => { setShowAddModal(false); setEditWord(null); setHighlightedWord(''); }} onSave={handleAddWord} editWord={editWord} initialTerm={highlightedWord} />
      <ImportModal isOpen={showImportModal} onClose={() => setShowImportModal(false)} onImport={handleImport} />
      <ImportExportModal
        isOpen={showImportExportModal}
        onClose={() => setShowImportExportModal(false)}
        vocabulary={vocabulary}
        currentSet={currentSet}
        onImport={handleImportExcel}
      />
      <ConfirmDialog isOpen={deleteConfirm.isOpen} title={deleteConfirm.title} message={deleteConfirm.message} onConfirm={confirmDelete} onCancel={() => setDeleteConfirm({ ...deleteConfirm, isOpen: false })} />

      <ConfirmDialog
        isOpen={autoFillConfirm.isOpen}
        title={t('common.autoFillTitle')}
        message={`${t('common.autoFillMessage', { count: autoFillConfirm.count })}`}
        confirmText={t('common.autoFillConfirm')}
        onConfirm={() => {
          setAutoFillConfirm({ ...autoFillConfirm, isOpen: false });
          processAutoFill();
        }}
        onCancel={() => setAutoFillConfirm({ ...autoFillConfirm, isOpen: false })}
      />

      <DeleteImagesModal
        isOpen={showDeleteImagesModal}
        onClose={() => setShowDeleteImagesModal(false)}
        onConfirm={handleDeleteImages}
        vocabulary={vocabulary}
      />

      <DictionaryPopup onSaveWord={handleSaveSelectedWord} />
      <Toaster position="top-center" />
    </div>
  );
}
