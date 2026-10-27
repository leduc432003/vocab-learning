// Tối ưu hóa: Sử dụng memo để ngăn re-render không cần thiết
import { useState, memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';

function VocabCard({ word, onEdit, onDelete, onToggleStar, index = 0 }) {
    const { t, i18n } = useTranslation();
    const [isFlipped, setIsFlipped] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        setPrefersReducedMotion(mediaQuery.matches);
        const handler = (e) => setPrefersReducedMotion(e.matches);
        mediaQuery.addEventListener('change', handler);
        return () => mediaQuery.removeEventListener('change', handler);
    }, []);

    const speak = (e, text) => {
        e.stopPropagation();
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            utterance.rate = 0.9;
            speechSynthesis.speak(utterance);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        return date.toLocaleDateString(i18n.language === 'vi' ? 'vi-VN' : 'en-US', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const renderExampleWithBold = (text) => {
        if (!text) return null;
        const parts = text.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
            if (part && part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i} className="text-primary-400 font-black not-italic">{part.slice(2, -2)}</strong>;
            }
            return part;
        });
    };

    const getStatusColor = () => {
        switch (word.srsStage) {
            case 'review': return { text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' };
            case 'learning': return { text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' };
            default: return { text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/10' };
        }
    };

    const statusColor = getStatusColor();

    const handleFlip = () => {
        if (window.getSelection().toString().length > 0) return;
        setIsFlipped(prev => !prev);
    };

    const flipTransition = {
        duration: prefersReducedMotion ? 0.01 : 0.5,
        ease: [0.34, 1.56, 0.64, 1],
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ 
                duration: 0.4, 
                delay: index * 0.05,
                ease: [0.34, 1.56, 0.64, 1],
            }}
            className="group h-[340px] md:h-[400px] perspective-2000 cursor-pointer"
            onClick={handleFlip}
            whileHover={{ 
                y: prefersReducedMotion ? 0 : -4, 
                transition: { duration: 0.2 },
                boxShadow: '0 20px 40px -10px rgba(0,0,0,0.15)'
            }}
            whileTap={{ scale: 0.98 }}
            style={{ perspective: '2000px' }}
        >
            <AnimatePresence mode="wait">
                {isFlipped ? (
                    <motion.div
                        key="back"
                        initial={{ rotateY: 90, opacity: 0, scale: 0.9 }}
                        animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                        exit={{ rotateY: -90, opacity: 0, scale: 0.9 }}
                        transition={flipTransition}
                        className="absolute inset-0 backface-hidden w-full h-full"
                        style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
                    >
                        <div className="h-full bg-white dark:bg-[#0a0c16] text-gray-900 dark:text-white rounded-[2rem] md:rounded-[2.5rem] flex flex-col p-6 md:p-8 transition-colors shadow-2xl relative overflow-hidden border-2 border-transparent dark:border-white/10">
                            {/* Word Ref */}
                            <div className="flex justify-between items-center mb-4 md:mb-6 border-b border-gray-100 dark:border-white/10 pb-3 md:pb-4">
                                <span className="text-[10px] md:text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">{word.term}</span>
                                {word.nextReview && (
                                    <span className="text-[9px] md:text-[10px] font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-500/10 px-2 py-1 rounded-lg">
                                        {t('vocabCard.nextReview')}: {formatDate(word.nextReview)}
                                    </span>
                                )}
                            </div>

                            {/* Scrollable Definition & Details */}
                            <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 md:space-y-4">
                                <div>
                                    <h4
                                        className="text-lg md:text-2xl font-black text-gray-900 dark:text-white leading-tight cursor-text select-text"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {word.definition}
                                    </h4>
                                </div>

                                {word.example && (
                                    <div className="bg-gray-50 dark:bg-white/5 p-3 md:p-4 rounded-xl md:rounded-2xl border border-gray-100 dark:border-white/5 italic">
                                        <div className="text-[8px] md:text-[9px] font-black text-primary-600 dark:text-primary-500 uppercase tracking-widest mb-1">{t('vocabCard.example')}</div>
                                        <p className="text-gray-700 dark:text-gray-300 text-xs md:text-base leading-snug">
                                            "{renderExampleWithBold(word.example)}"
                                        </p>
                                        {word.exampleDefinition && (
                                            <p className="text-gray-500 dark:text-gray-400 text-[10px] md:text-xs mt-2 border-t border-gray-200 dark:border-white/10 pt-2">
                                                {renderExampleWithBold(word.exampleDefinition)}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {(word.synonym || word.antonym) && (
                                    <div className="grid grid-cols-2 gap-2">
                                        {word.synonym && (
                                            <div className="bg-emerald-50 dark:bg-emerald-500/10 p-2 md:p-3 rounded-lg border border-emerald-100 dark:border-transparent">
                                                <span className="block text-[7px] md:text-[8px] font-black text-emerald-600 dark:text-emerald-500 uppercase tracking-widest mb-1">{t('vocabCard.synonym')}</span>
                                                <span className="text-[10px] md:text-xs font-bold text-emerald-700 dark:text-emerald-400">{word.synonym}</span>
                                            </div>
                                        )}
                                        {word.antonym && (
                                            <div className="bg-rose-50 dark:bg-rose-500/10 p-2 md:p-3 rounded-lg border border-rose-100 dark:border-transparent">
                                                <span className="block text-[7px] md:text-[8px] font-black text-rose-600 dark:text-rose-500 uppercase tracking-widest mb-1">{t('vocabCard.antonym')}</span>
                                                <span className="text-[10px] md:text-xs font-bold text-rose-700 dark:text-rose-400">{word.antonym}</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {word.note && (
                                    <div className="p-2 md:p-3 bg-blue-50 dark:bg-blue-500/10 rounded-lg border border-blue-100 dark:border-transparent">
                                        <span className="block text-[8px] md:text-[9px] font-black text-blue-600 dark:text-blue-500 uppercase tracking-widest mb-1">{t('vocabCard.note')}</span>
                                        <p className="text-[10px] md:text-[11px] text-blue-800 dark:text-blue-200 leading-tight">{word.note}</p>
                                    </div>
                                )}
                            </div>

                            {/* Hint to Flip Back */}
                            <div className="mt-4 text-center">
                                <span className="text-[8px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest animate-pulse italic">{t('vocabCard.tapToFlip')}</span>
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="front"
                        initial={{ rotateY: 0, opacity: 1, scale: 1 }}
                        animate={{ rotateY: 0, opacity: 1, scale: 1 }}
                        exit={{ rotateY: 90, opacity: 0, scale: 0.9 }}
                        transition={flipTransition}
                        className="absolute inset-0 backface-hidden w-full h-full"
                        style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
                    >
                        <div className="h-full glass-effect rounded-[2rem] md:rounded-[2.5rem] border border-gray-200 dark:border-white/10 flex flex-col p-6 md:p-8 transition-all group-hover:bg-white dark:group-hover:bg-white/[0.07] group-hover:border-primary-500/30 shadow-xl overflow-hidden relative bg-white/80 dark:bg-white/5">
                            {/* Status Label */}
                            <div className="flex justify-between items-start mb-4">
                                <span className={`px-2 md:px-3 py-1 rounded-full text-[8px] md:text-[9px] font-black uppercase tracking-widest border ${statusColor.border} ${statusColor.text}`}>
                                    {word.srsStage === 'review' ? t('vocabCard.review') : word.srsStage === 'learning' ? t('vocabCard.learning') : t('vocabCard.new')}
                                </span>

                                <motion.button
                                    onClick={(e) => { e.stopPropagation(); onToggleStar(word.id); }}
                                    whileHover={{ scale: 1.25 }}
                                    whileTap={{ scale: 0.9 }}
                                    className={`${word.starred ? 'text-yellow-400' : 'text-gray-600 opacity-20 md:opacity-20 group-hover:opacity-100 opacity-100'} text-xl transition-transform`}
                                    aria-label={word.starred ? t('vocabCard.unstar') : t('vocabCard.star')}
                                >
                                    {word.starred ? '⭐' : '☆'}
                                </motion.button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 md:space-y-4">
                                {word.image && (
                                    <AnimatePresence mode="wait">
                                        {!imageError && (
                                            <motion.div
                                                key="image"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: imageLoaded ? 1 : 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.8 }}
                                                transition={{ duration: 0.3, ease: 'easeOut' }}
                                                className="relative w-20 h-20 md:w-32 md:h-32"
                                            >
                                                {!imageLoaded && (
                                                    <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-gray-700 dark:via-gray-800 dark:to-gray-700 bg-[length:200%_100%] animate-shimmer rounded-2xl" />
                                                )}
                                                <img
                                                    src={word.image}
                                                    alt={word.term}
                                                    loading="lazy"
                                                    decoding="async"
                                                    onLoad={() => setImageLoaded(true)}
                                                    onError={() => { setImageError(true); setImageLoaded(true); }}
                                                    className={`absolute inset-0 w-full h-full object-cover rounded-2xl shadow-2xl border border-white/10 transition-opacity duration-300 ${
                                                        imageLoaded ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />
                                            </motion.div>
                                        )}
                                        {imageError && (
                                            <motion.div
                                                key="image-fallback"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                className="w-20 h-20 md:w-32 md:h-32 rounded-2xl bg-gradient-primary flex items-center justify-center text-3xl md:text-5xl"
                                            >
                                                📷
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                )}

                                <div className="flex items-center justify-center gap-2 md:gap-3">
                                    <h3
                                        className="text-2xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight leading-tight line-clamp-2 cursor-text select-text"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {word.term}
                                    </h3>
                                    <motion.button
                                        onClick={(e) => speak(e, word.term)}
                                        whileHover={{ scale: 1.1, backgroundColor: 'rgba(102, 126, 234, 0.1)' }}
                                        whileTap={{ scale: 0.9 }}
                                        className="p-2 md:p-3 rounded-lg md:rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-primary-500/20 text-lg md:text-2xl transition-all active:scale-90 border border-gray-200 dark:border-white/5 hover:border-primary-500/30"
                                        title="Phát âm"
                                        aria-label={t('vocabCard.pronounce')}
                                    >
                                        🔊
                                    </motion.button>
                                </div>

                                <div className="flex flex-wrap justify-center gap-1.5 md:gap-2 opacity-80 dark:opacity-60">
                                    {word.phonetic && <span className="text-xs md:text-base text-primary-600 dark:text-primary-400 font-medium italic">{word.phonetic}</span>}
                                    {word.type && <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-white/10 rounded text-[8px] md:text-[9px] font-black text-gray-500 dark:text-gray-400 uppercase tracking-widest">{word.type}</span>}
                                </div>
                            </div>

                            {/* Quick Actions (Bottom) */}
                            <div className="flex justify-center gap-3 md:gap-4 mt-4 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <motion.button
                                    onClick={(e) => { e.stopPropagation(); onEdit(word); }}
                                    whileHover={{ scale: 1.15 }}
                                    whileTap={{ scale: 0.9 }}
                                    className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors border border-white/10 md:border-transparent"
                                    aria-label={t('vocabCard.edit')}
                                >✏️</motion.button>
                                <motion.button
                                    onClick={(e) => { e.stopPropagation(); onDelete(word.id); }}
                                    whileHover={{ scale: 1.15, backgroundColor: 'rgba(239, 68, 68, 0.2)' }}
                                    whileTap={{ scale: 0.9 }}
                                    className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-rose-500/10 flex items-center justify-center hover:bg-rose-500/20 text-rose-500 transition-colors border border-rose-500/20 md:border-transparent"
                                    aria-label={t('vocabCard.delete')}
                                >🗑️</motion.button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export default memo(VocabCard);
