"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Toaster, toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import '../i18n';
import { storage } from '../utils/storage';
import { applyTheme, nextTheme, normalizeTheme, THEME_META } from '../utils/theme';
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
import { MotionDiv, MotionButton } from '../components/ui/Motion';
import Skeleton, { SkeletonVocabCard } from '../components/ui/Skeleton';

const INITIAL_VISIBLE_CARDS = 24;
const LOAD_MORE_STEP = 24;

// Loading Component
const ModeLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#020617] transition-colors duration-200">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-[3px] border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Loading mode...</p>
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

  // Debounce search query without delaying controlled input display
  const searchDebounceRef = useRef(null);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_CARDS);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => setDebouncedSearchTerm(searchTerm), 150);
    return () => clearTimeout(searchDebounceRef.current);
  }, [searchTerm]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_CARDS);
  }, [debouncedSearchTerm, currentSet?.id]);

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
    if (userProfile?.theme) setTheme(normalizeTheme(userProfile.theme));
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
    applyTheme(theme);
    if (session) storage.setTheme(theme);
  }, [theme, session]);

  const toggleTheme = () => {
    setTheme(prev => nextTheme(prev));
  };

  const currentThemeMeta = THEME_META[normalizeTheme(theme)];
  const nextThemeMeta = THEME_META[nextTheme(theme)];

  const handleLogout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast.error(error.message);
    else toast.success(i18n.language === 'vi' ? 'Đã đăng xuất' : 'Logged out');
  }, [i18n.language, toast]);

  const toggleLanguage = useCallback(() => {
    const newLang = i18n.language === 'vi' ? 'en' : 'vi';
    i18n.changeLanguage(newLang);
  }, [i18n.language]);

  const handleSelectSet = useCallback(async (setId) => {
    await storage.setCurrentSet(setId);
    await loadData();
  }, [loadData]);

  const handleCreateSet = useCallback(async (name, description) => {
    const toastId = toast.loading(t('common.creatingSet'));
    const newSet = await storage.createSet(name, description);

    if (newSet) {
      await storage.setCurrentSet(newSet.id);
      await loadData();
      toast.success(`${t('common.setCreated')} "${name}"!`, { id: toastId });
    } else {
      toast.error(t('common.createSetError'), { id: toastId });
    }
  }, [loadData, t, toast]);

  const handleDeleteSet = useCallback((setId) => {
    const set = sets.find(s => s.id === setId);
    setDeleteConfirm({
      isOpen: true,
      type: 'set',
      id: setId,
      title: t('common.deleteSet'),
      message: `${t('common.confirmDeleteSet')} "${set?.name}"?`
    });
  }, [sets, t]);

  const confirmDelete = useCallback(async () => {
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
  }, [deleteConfirm, loadData, t, toast]);

  const handleAddWord = useCallback(async (wordData) => {
    if (editWord) {
      await storage.updateWord(editWord.id, wordData);
      setEditWord(null);
    } else {
      await storage.addWord(wordData);
    }
    await loadData();
  }, [editWord, loadData]);

  const handleSaveSelectedWord = useCallback((word) => {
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
  }, []);

  const handleAutoFill = useCallback(() => {
    const missingCount = vocabulary.filter(w => !w.image).length;
    if (missingCount === 0) {
      toast.success(t('common.allImagesExist'));
      return;
    }

    setAutoFillConfirm({
      isOpen: true,
      count: missingCount
    });
  }, [vocabulary, t, toast]);

  const processAutoFill = useCallback(async () => {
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
  }, [vocabulary, loadData, t, toast]);

  const handleDeleteImages = useCallback(async (sources) => {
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
  }, [vocabulary, loadData, t, toast]);

  const handleToggleStar = useCallback(async (id) => {
    await storage.toggleStar(id);
    await loadData();
  }, [loadData]);

  const handleEditWord = useCallback((word) => {
    setEditWord(word);
    setShowAddModal(true);
  }, []);

  const handleUpdateStats = useCallback(async (id, isCorrect, mode) => {
    await storage.updateStats(id, isCorrect, mode);
    await loadData();
  }, [loadData]);

  const handleSRSUpdate = useCallback(async (id, rating) => {
    await storage.updateSRS(id, rating);
    await loadData();
  }, [loadData]);

  const handleDeleteWord = useCallback((id) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'word',
      id: id,
      title: t('common.deleteWord'),
      message: t('common.confirmDeleteWord')
    });
  }, [t]);

  const handleImport = useCallback(async (words) => {
    await storage.importWords(words);
    await loadData();
    setShowImportModal(false);
    toast.success(t('common.importSuccess'));
  }, [loadData, toast]);

  const handleImportExcel = useCallback(async (words) => {
    await storage.importWords(words);
    await loadData();
    setShowImportExportModal(false);
    toast.success(`${t('common.importedWords')} ${words.length}!`);
  }, [loadData, t, toast]);

  const handleExport = useCallback(() => {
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
  }, [currentSet, t, toast, vocabulary]);

  // Chế độ Ôn tập: Chỉ lấy những từ đến hạn
  const dueWords = useMemo(() => {
    const now = new Date();
    return vocabulary.filter(w => !w.nextReview || new Date(w.nextReview) <= now);
  }, [vocabulary]);

  // Filter vocabulary based on debounced search
  const filteredVocabulary = useMemo(() => {
    const q = debouncedSearchTerm.trim().toLowerCase();
    if (!q) return vocabulary;
    return vocabulary.filter(w =>
      w.term.toLowerCase().includes(q) ||
      (w.definition && w.definition.toLowerCase().includes(q))
    );
  }, [vocabulary, debouncedSearchTerm]);

  const visibleVocabulary = useMemo(
    () => filteredVocabulary.slice(0, visibleCount),
    [filteredVocabulary, visibleCount]
  );

  const hasMoreCards = visibleCount < filteredVocabulary.length;

  useEffect(() => {
    if (!session || !hasMoreCards || currentMode !== 'browse') return;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount(prev => prev + LOAD_MORE_STEP);
        }
      },
      { rootMargin: '300px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [session, hasMoreCards, currentMode]);

  if (!session) {
    return (
      <>
        <Auth />
        <Toaster position="top-center" />
      </>
    );
  }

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

  // Show skeleton while loading
  if (isLoading && mounted) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#020617] transition-colors duration-200">
        <header className="bg-gradient-to-b from-primary-100/50 dark:from-primary-900/20 to-transparent border-b border-gray-200 dark:border-white/5 pt-8 pb-10">
          <div className="max-w-7xl mx-auto px-4 md:px-8">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-1">
                  <div className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                    {t('common.welcome')}, <span className="text-primary-600 dark:text-primary-400">{profile?.username || (i18n.language === 'vi' ? 'Bạn' : 'Guest')}</span>
                  </div>
                  <p className="text-gray-500 font-medium text-sm md:text-base">{t('common.syncText')}</p>
                </div>
                <Skeleton variant="button" width="140px" height="44px" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="glass-effect rounded-2xl p-5 space-y-2">
                    <Skeleton variant="text" width="45%" />
                    <Skeleton variant="heading" width="35%" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 md:px-8 pb-24">
          <div className="my-8 flex md:grid md:grid-cols-4 lg:grid-cols-8 gap-3 pb-2 overflow-x-auto no-scrollbar">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((mode) => (
              <div key={mode} className="min-w-[130px] md:min-w-0 p-4 glass-effect rounded-2xl text-center">
                <Skeleton variant="circle" width="40px" height="40px" className="mx-auto mb-2" />
                <Skeleton variant="text" width="65%" className="mx-auto" />
              </div>
            ))}
          </div>
          <div className="flex flex-col md:flex-row gap-3 mb-8">
            <Skeleton variant="input" height="48px" />
            <div className="flex items-center gap-2">
              <Skeleton variant="button" width="130px" height="48px" />
              <Skeleton variant="button" width="130px" height="48px" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonVocabCard key={i} />
            ))}
          </div>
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
    <div className="min-h-screen bg-gray-50 dark:bg-[#020617] transition-colors duration-200">
      <header className="bg-gradient-to-b from-primary-100/40 dark:from-primary-900/15 to-transparent border-b border-gray-200/80 dark:border-white/5 pt-7 pb-9 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-mesh opacity-40 pointer-events-none" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 md:px-8 relative">
          <div className="flex flex-col gap-6">
            <MotionDiv variant="fade" className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
              <div className="space-y-1">
                <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                  {t('common.welcome')}, <span className="text-primary-600 dark:text-primary-400">{profile?.username || (i18n.language === 'vi' ? 'Bạn' : 'Guest')}</span>
                </h1>
                <p className="text-gray-500 dark:text-gray-400 font-medium text-sm md:text-base">{t('common.syncText')}</p>
              </div>

              <div className="flex items-center gap-2.5 md:gap-3 w-full md:w-auto">
                <MotionButton
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3.5 py-2.5 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-200 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-600 dark:text-red-400 shadow-sm font-semibold text-sm"
                  title={t('common.logout')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span className="hidden sm:inline">{t('common.logout')}</span>
                </MotionButton>
                <MotionButton
                  onClick={toggleLanguage}
                  className="px-3.5 py-2.5 bg-white dark:bg-white/[0.06] text-gray-700 dark:text-gray-200 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 shadow-sm font-bold text-xs"
                  title={t('common.language')}
                >
                  {i18n.language === 'vi' ? 'VN' : 'EN'}
                </MotionButton>
                <MotionButton
                  onClick={toggleTheme}
                  className="p-2.5 bg-white dark:bg-white/[0.06] rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 shadow-sm"
                  aria-label={t('common.switchTo', { mode: t(nextThemeMeta.labelKey) })}
                  title={t('common.switchTo', { mode: t(nextThemeMeta.labelKey) })}
                >
                  <span className="inline-block transition-transform duration-200">
                    {currentThemeMeta.icon}
                  </span>
                </MotionButton>
                <div className="flex-1 md:flex-none">
                  <SetSelector
                    sets={sets}
                    currentSet={currentSet}
                    onSelectSet={handleSelectSet}
                    onCreateSet={handleCreateSet}
                    onDeleteSet={handleDeleteSet}
                  />
                </div>
              </div>
            </MotionDiv>

            {/* Stats Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4 w-full">
              {[
                { label: t('common.notLearned'), val: statusCounts.notLearned, icon: '🆕', bg: 'bg-blue-500/[0.07] dark:bg-blue-500/10', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/20' },
                { label: t('common.learning'), val: statusCounts.learning, icon: '⚡', bg: 'bg-amber-500/[0.07] dark:bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/20' },
                { label: t('common.mastered'), val: statusCounts.learned, icon: '🎓', bg: 'bg-emerald-500/[0.07] dark:bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/20' },
                { label: t('common.due'), val: statusCounts.due, icon: '📅', bg: 'bg-rose-500/[0.07] dark:bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/20' }
              ].map((stat, i) => (
                <div
                  key={i}
                  className={`rounded-2xl p-4 md:p-5 border ${stat.border} ${stat.bg} shadow-sm transition-transform duration-200 ease-out hover:-translate-y-0.5`}
                >
                  <div className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">{stat.label}</div>
                  <div className={`text-2xl md:text-3xl font-extrabold ${stat.text} flex items-center justify-between`}>
                    <span>{stat.val}</span>
                    <span className="text-xl md:text-2xl opacity-35">{stat.icon}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 pb-24">
        {/* Study Modes Horizontal Scroll on Mobile, Grid on Desktop */}
        <div className="my-7 md:my-9 flex md:grid md:grid-cols-4 lg:grid-cols-8 gap-3 pb-2 overflow-x-auto no-scrollbar snap-x snap-mandatory">
          {studyModes.map((mode) => (
            <MotionButton
              key={mode.id}
              onClick={() => setCurrentMode(mode.id)}
              className="group min-w-[126px] md:min-w-0 p-4 md:p-5 glass-effect rounded-2xl hover:bg-white dark:hover:bg-white/[0.08] hover:border-primary-500/30 hover:-translate-y-0.5 text-center snap-center"
            >
              <div className="text-2xl md:text-3xl mb-2 transition-transform duration-200 group-hover:scale-110">
                {mode.icon}
              </div>
              <div className="font-bold text-gray-900 dark:text-white text-xs md:text-sm">{mode.label}</div>
              {mode.desc && (
                <div className="text-[10px] text-gray-500 dark:text-gray-400 font-semibold uppercase mt-0.5 line-clamp-1">{mode.desc}</div>
              )}
            </MotionButton>
          ))}
        </div>

        {/* Action Bar */}
        <div className="flex flex-col md:flex-row gap-3 md:gap-4 mb-8 md:mb-10">
          <div className="relative w-full md:flex-1">
            <input
              type="text"
              placeholder={t('common.search')}
              className="input w-full px-5 md:px-6 py-3.5 md:py-4 pr-11 rounded-2xl text-gray-900 dark:text-white text-sm md:text-base"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label={t('common.search')}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-gray-200/80 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-white/20 flex items-center justify-center text-xs transition-colors"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <div className="flex items-center overflow-x-auto no-scrollbar gap-2 md:gap-3 pb-1 md:pb-0">
            <MotionButton
              onClick={() => setShowAddModal(true)}
              className="px-5 md:px-7 py-3.5 md:py-4 bg-gradient-primary text-white rounded-2xl font-bold hover:shadow-lg hover:shadow-primary-500/25 hover:-translate-y-0.5 flex items-center justify-center gap-2 text-sm md:text-base whitespace-nowrap shrink-0"
            >
              <span>+</span>
              <span>{t('common.addWord')}</span>
            </MotionButton>
            <MotionButton
              onClick={handleAutoFill}
              disabled={isAutoFilling}
              className="px-4 md:px-6 py-3.5 md:py-4 glass-effect rounded-2xl font-bold hover:bg-white dark:hover:bg-white/10 text-gray-800 dark:text-white flex items-center justify-center gap-2 group text-sm md:text-base whitespace-nowrap shrink-0"
            >
              {isAutoFilling ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
                  <span>{Math.round((autoFillProgress.current / autoFillProgress.total) * 100) || 0}%</span>
                </>
              ) : (
                <>
                  <span>🖼️</span>
                  <span>{t('common.autoFill')}</span>
                </>
              )}
            </MotionButton>
            <MotionButton
              onClick={() => setShowDeleteImagesModal(true)}
              className="px-4 py-3.5 md:py-4 glass-effect rounded-2xl font-bold hover:bg-white dark:hover:bg-white/10 text-gray-800 dark:text-white flex items-center justify-center text-sm md:text-base whitespace-nowrap shrink-0"
              title={t('common.deleteImages') || 'Xóa ảnh'}
            >
              🗑️
            </MotionButton>
            <MotionButton
              onClick={() => setShowImportModal(true)}
              className="px-4 md:px-6 py-3.5 md:py-4 glass-effect rounded-2xl font-bold hover:bg-white dark:hover:bg-white/10 text-gray-800 dark:text-white text-sm md:text-base whitespace-nowrap shrink-0"
              title="Nhập dữ liệu"
            >
              📥 <span className="hidden md:inline">{t('common.import')}</span>
            </MotionButton>
            <MotionButton
              onClick={() => setShowImportExportModal(true)}
              className="px-4 md:px-6 py-3.5 md:py-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-2xl font-bold hover:bg-emerald-500/20 text-sm md:text-base whitespace-nowrap shrink-0"
              title="Import/Export Excel"
            >
              📊 <span className="hidden md:inline">Excel</span>
            </MotionButton>
          </div>
        </div>

        {/* Vocabulary Grid - Natural smooth scroll + progressive rendering */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-7">
          {visibleVocabulary.length > 0 ? (
            visibleVocabulary.map((word) => (
              <VocabCard
                key={word.id}
                word={word}
                onEdit={handleEditWord}
                onDelete={handleDeleteWord}
                onToggleStar={handleToggleStar}
              />
            ))
          ) : (
            <div className="col-span-full py-16 text-center glass-effect rounded-[2rem]">
              <div className="text-5xl mb-3">🔍</div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('common.noWords')}</h3>
              <p className="text-gray-500 dark:text-gray-400 mt-1.5 text-sm">{t('common.trySearch')}</p>
            </div>
          )}
        </div>

        {hasMoreCards && (
          <div ref={loadMoreRef} className="mt-8 flex justify-center">
            <MotionButton
              onClick={() => setVisibleCount(prev => prev + LOAD_MORE_STEP)}
              className="px-6 py-3 glass-effect rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10"
            >
              {`${filteredVocabulary.length - visibleCount} +`}
            </MotionButton>
          </div>
        )}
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
