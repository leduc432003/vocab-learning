// Tối ưu hóa: Sử dụng memo + pure CSS 3D transform (GPU-composited) thay cho Framer Motion trên từng thẻ
import { useState, memo } from 'react';
import { useTranslation } from 'react-i18next';

const STATUS_STYLES = {
    review: { text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
    learning: { text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' },
    default: { text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/10' },
};

function renderExampleWithBold(text) {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
        if (part && part.startsWith('**') && part.endsWith('**')) {
            return <strong key={i} className="text-primary-500 dark:text-primary-400 font-bold not-italic">{part.slice(2, -2)}</strong>;
        }
        return part;
    });
}

function VocabCardImage({ src, alt }) {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    if (error) {
        return (
            <div className="w-20 h-20 md:w-28 md:h-28 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-3xl md:text-4xl">
                📷
            </div>
        );
    }

    return (
        <div className="relative w-20 h-20 md:w-28 md:h-28 rounded-2xl overflow-hidden bg-gray-100 dark:bg-white/5 border border-gray-200/70 dark:border-white/10 shadow-sm">
            {!loaded && <div className="absolute inset-0 skeleton" />}
            <img
                src={src}
                alt={alt}
                loading="lazy"
                decoding="async"
                onLoad={() => setLoaded(true)}
                onError={() => { setError(true); setLoaded(true); }}
                className={`w-full h-full object-cover transition-opacity duration-200 ${
                    loaded ? 'opacity-100' : 'opacity-0'
                }`}
            />
        </div>
    );
}

function VocabCard({ word, onEdit, onDelete, onToggleStar }) {
    const { t, i18n } = useTranslation();
    const [isFlipped, setIsFlipped] = useState(false);

    const speak = (e, text) => {
        e.stopPropagation();
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'en-US';
            utterance.rate = 0.9;
            speechSynthesis.speak(utterance);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        return date.toLocaleDateString(i18n.language === 'vi' ? 'vi-VN' : 'en-US', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });
    };

    const statusColor = STATUS_STYLES[word.srsStage] || STATUS_STYLES.default;

    const handleFlip = () => {
        if (window.getSelection()?.toString().length > 0) return;
        setIsFlipped(prev => !prev);
    };

    return (
        <div
            className="group h-[340px] md:h-[400px] perspective-2000 cursor-pointer card-visibility select-none transition-transform duration-200 ease-out hover:-translate-y-1 active:scale-[0.985]"
            onClick={handleFlip}
        >
            <div
                className={`relative w-full h-full preserve-3d transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isFlipped ? 'rotate-y-180' : ''
                }`}
            >
                {/* FRONT SIDE */}
                <div className="absolute inset-0 backface-hidden w-full h-full">
                    <div className="h-full glass-effect rounded-[2rem] md:rounded-[2.5rem] flex flex-col p-6 md:p-8 transition-[background-color,border-color,box-shadow] duration-200 group-hover:bg-white dark:group-hover:bg-white/[0.07] group-hover:border-primary-500/30 group-hover:shadow-md overflow-hidden relative">
                        {/* Status Label & Star */}
                        <div className="flex justify-between items-start mb-4">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${statusColor.border} ${statusColor.bg} ${statusColor.text}`}>
                                {word.srsStage === 'review' ? t('vocabCard.review') : word.srsStage === 'learning' ? t('vocabCard.learning') : t('vocabCard.new')}
                            </span>

                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onToggleStar(word.id); }}
                                className={`${word.starred ? 'text-yellow-400 opacity-100' : 'text-gray-400 dark:text-gray-500 opacity-40 md:opacity-25 group-hover:opacity-100'} text-xl transition-[transform,opacity] duration-150 hover:scale-125 active:scale-90`}
                                aria-label={word.starred ? t('vocabCard.unstar') : t('vocabCard.star')}
                            >
                                {word.starred ? '⭐' : '☆'}
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 md:space-y-4">
                            {word.image && (
                                <VocabCardImage key={word.image} src={word.image} alt={word.term} />
                            )}

                            <div className="flex items-center justify-center gap-2 md:gap-3">
                                <h3
                                    className="text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight line-clamp-2 cursor-text select-text"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {word.term}
                                </h3>
                                <button
                                    type="button"
                                    onClick={(e) => speak(e, word.term)}
                                    className="p-2 md:p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-primary-500/10 dark:hover:bg-primary-500/20 text-lg md:text-xl transition-[transform,background-color,border-color] duration-150 hover:scale-105 active:scale-90 border border-gray-200/80 dark:border-white/10 hover:border-primary-500/30"
                                    title="Phát âm"
                                    aria-label={t('vocabCard.pronounce')}
                                >
                                    🔊
                                </button>
                            </div>

                            <div className="flex flex-wrap justify-center items-center gap-1.5 md:gap-2">
                                {word.phonetic && (
                                    <span className="text-xs md:text-sm text-primary-600 dark:text-primary-400 font-medium italic">
                                        {word.phonetic}
                                    </span>
                                )}
                                {word.type && (
                                    <span className="px-2 py-0.5 bg-gray-100 dark:bg-white/10 rounded-md text-[9px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        {word.type}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Quick Actions (Bottom) */}
                        <div className="flex justify-center gap-3 md:gap-4 mt-4 md:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onEdit(word); }}
                                className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-white/15 transition-[transform,background-color] duration-150 hover:scale-110 active:scale-90 border border-gray-200/70 dark:border-white/10"
                                aria-label={t('vocabCard.edit')}
                            >
                                ✏️
                            </button>
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onDelete(word.id); }}
                                className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-rose-500/10 flex items-center justify-center hover:bg-rose-500/20 text-rose-500 transition-[transform,background-color] duration-150 hover:scale-110 active:scale-90 border border-rose-500/20"
                                aria-label={t('vocabCard.delete')}
                            >
                                🗑️
                            </button>
                        </div>
                    </div>
                </div>

                {/* BACK SIDE */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 w-full h-full">
                    <div className="h-full bg-white dark:bg-[#0c1020] text-gray-900 dark:text-white rounded-[2rem] md:rounded-[2.5rem] flex flex-col p-6 md:p-8 shadow-md dark:shadow-xl relative overflow-hidden border border-gray-200 dark:border-white/10">
                        {/* Word Ref */}
                        <div className="flex justify-between items-center mb-4 md:mb-5 border-b border-gray-100 dark:border-white/10 pb-3">
                            <span className="text-[10px] md:text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest truncate max-w-[50%]">
                                {word.term}
                            </span>
                            {word.nextReview && (
                                <span className="text-[10px] font-semibold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-500/10 px-2 py-0.5 rounded-lg">
                                    {t('vocabCard.nextReview')}: {formatDate(word.nextReview)}
                                </span>
                            )}
                        </div>

                        {/* Scrollable Definition & Details */}
                        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 md:space-y-4">
                            <h4
                                className="text-lg md:text-2xl font-bold text-gray-900 dark:text-white leading-snug cursor-text select-text"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {word.definition}
                            </h4>

                            {word.example && (
                                <div className="bg-gray-50 dark:bg-white/[0.04] p-3 md:p-4 rounded-xl md:rounded-2xl border border-gray-100 dark:border-white/[0.06] italic">
                                    <div className="text-[9px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-widest mb-1">
                                        {t('vocabCard.example')}
                                    </div>
                                    <p className="text-gray-700 dark:text-gray-300 text-xs md:text-sm leading-relaxed">
                                        "{renderExampleWithBold(word.example)}"
                                    </p>
                                    {word.exampleDefinition && (
                                        <p className="text-gray-500 dark:text-gray-400 text-[11px] md:text-xs mt-2 border-t border-gray-200 dark:border-white/10 pt-2">
                                            {renderExampleWithBold(word.exampleDefinition)}
                                        </p>
                                    )}
                                </div>
                            )}

                            {(word.synonym || word.antonym) && (
                                <div className="grid grid-cols-2 gap-2">
                                    {word.synonym && (
                                        <div className="bg-emerald-50 dark:bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-500/10">
                                            <span className="block text-[8px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-0.5">
                                                {t('vocabCard.synonym')}
                                            </span>
                                            <span className="text-[11px] md:text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                                {word.synonym}
                                            </span>
                                        </div>
                                    )}
                                    {word.antonym && (
                                        <div className="bg-rose-50 dark:bg-rose-500/10 p-2.5 rounded-xl border border-rose-100 dark:border-rose-500/10">
                                            <span className="block text-[8px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-0.5">
                                                {t('vocabCard.antonym')}
                                            </span>
                                            <span className="text-[11px] md:text-xs font-semibold text-rose-700 dark:text-rose-300">
                                                {word.antonym}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {word.note && (
                                <div className="p-2.5 md:p-3 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-100 dark:border-blue-500/10">
                                    <span className="block text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-0.5">
                                        {t('vocabCard.note')}
                                    </span>
                                    <p className="text-[11px] md:text-xs text-blue-800 dark:text-blue-200 leading-snug">
                                        {word.note}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Hint to Flip Back */}
                        <div className="mt-3 text-center">
                            <span className="text-[9px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                {t('vocabCard.tapToFlip')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default memo(VocabCard);
