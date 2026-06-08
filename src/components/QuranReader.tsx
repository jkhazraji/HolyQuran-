import { useEffect, useRef, useState, useMemo } from "react";
import { Surah, Ayah, Bookmark, AppSettings } from "../types";
import { 
  Play, Pause, Heart, Copy, Check, 
  BookOpen, Volume2, Search, Info, HelpCircle, Sparkles, ChevronDown, ChevronUp
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface QuranReaderProps {
  surah: Surah;
  ayahs: Ayah[];
  isLoading: boolean;
  error: string | null;
  playingAyahNumber: number | null;
  isPlaying: boolean;
  onPlayAyah: (ayahNumberInSurah: number) => void;
  onPauseAyah: () => void;
  bookmarks: Bookmark[];
  onToggleBookmark: (ayahNumberInSurah: number) => void;
  settings: AppSettings;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
}

export default function QuranReader({
  surah,
  ayahs,
  isLoading,
  error,
  playingAyahNumber,
  isPlaying,
  onPlayAyah,
  onPauseAyah,
  bookmarks,
  onToggleBookmark,
  settings,
  onUpdateSettings
}: QuranReaderProps) {
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);
  const [readerSearchQuery, setReaderSearchQuery] = useState("");
  const activeAyahRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to active playing Ayah
  useEffect(() => {
    if (settings.autoScroll && playingAyahNumber !== null && activeAyahRef.current) {
      activeAyahRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }
  }, [playingAyahNumber, settings.autoScroll]);

  // Handle Copy Ayah Text
  const handleCopyAyah = (ayah: Ayah) => {
    const textToCopy = `${ayah.text}\n\n${ayah.translation ? ayah.translation : ""}\n\n(Surah ${surah.englishName}, ${surah.number}:${ayah.numberInSurah})`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopiedAyah(ayah.numberInSurah);
      setTimeout(() => setCopiedAyah(null), 2000);
    });
  };

  // Determine if Bismillah is needed as a header
  // Surah 9 (At-Tawbah) does not require Bismillah, and for Surah 1, Bismillah is already the first ayah.
  const showBismillahHeader = surah.number !== 1 && surah.number !== 9;

  // Search inside currently displayed Surah verses
  const filteredAyahs = useMemo(() => {
    if (!readerSearchQuery.trim()) return ayahs;
    const q = readerSearchQuery.toLowerCase().trim();
    return ayahs.filter(
      (ayah) =>
        ayah.text.includes(q) ||
        (ayah.translation && ayah.translation.toLowerCase().includes(q)) ||
        (ayah.transliteration && ayah.transliteration.toLowerCase().includes(q)) ||
        ayah.numberInSurah.toString() === q
    );
  }, [ayahs, readerSearchQuery]);

  return (
    <div id="quran-reader-pane" className="flex flex-col h-full bg-[#fdfcf7] text-stone-800">
      {/* Top Banner Toolbar */}
      <div className="px-6 py-4 border-b border-stone-200 bg-white/95 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-10 shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
        <div>
          {/* Surah Title Cards */}
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-100 flex items-center justify-center font-bold text-xs">
              {surah.number}
            </span>
            <h2 className="text-xl font-bold font-serif tracking-tight text-stone-900">
              Surah {surah.englishName}
            </h2>
            <span className="text-stone-400 font-light font-sans text-xs">|</span>
            <p className="text-emerald-800 font-serif font-semibold text-lg">
              {surah.name}
            </p>
          </div>
          <p className="text-xs text-stone-500 mt-0.5 font-sans">
            {surah.englishNameTranslation} • {surah.numberOfAyahs} Verses • {surah.revelationType}
          </p>
        </div>

        {/* Floating Settings & Font Tuner Bar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Quick Find In Surah */}
          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="reader-search"
              type="text"
              placeholder="Find inside Surah..."
              value={readerSearchQuery}
              onChange={(e) => setReaderSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-600 w-36 lg:w-48 placeholder:text-stone-400"
            />
            {readerSearchQuery && (
              <button
                onClick={() => setReaderSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs font-semibold cursor-pointer"
              >
                ×
              </button>
            )}
          </div>

          <div className="h-4 w-px bg-stone-200 hidden sm:block"></div>

          {/* FontSize Selectors */}
          <div className="flex items-center gap-1.5 bg-stone-50 rounded-lg p-1 border border-stone-200">
            <span className="text-[10px] text-stone-500 font-semibold px-1 uppercase tracking-wider">
              Font size
            </span>
            <button
              id="decrease-font"
              title="Decrease Font Size"
              onClick={() => onUpdateSettings({ arabicFontSize: Math.max(20, settings.arabicFontSize - 3) })}
              className="w-7 h-7 rounded bg-white hover:bg-stone-100 flex items-center justify-center border border-stone-200 shadow-sm cursor-pointer text-xs"
            >
              A-
            </button>
            <span className="text-xs font-bold text-stone-700 font-mono w-7 text-center">
              {settings.arabicFontSize}
            </span>
            <button
              id="increase-font"
              title="Increase Font Size"
              onClick={() => onUpdateSettings({ arabicFontSize: Math.min(50, settings.arabicFontSize + 3) })}
              className="w-7 h-7 rounded bg-white hover:bg-stone-100 flex items-center justify-center border border-stone-200 shadow-sm cursor-pointer text-xs"
            >
              A+
            </button>
          </div>

          <div className="h-4 w-px bg-stone-200 hidden sm:block"></div>

          {/* Quick Toggle Overlays */}
          <div className="flex items-center gap-1">
            <button
              id="toggle-translation"
              onClick={() => onUpdateSettings({ showTranslation: !settings.showTranslation })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                settings.showTranslation
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-white text-stone-500 border-stone-200 hover:bg-stone-100"
              }`}
            >
              Translation
            </button>
            <button
              id="toggle-transliteration"
              onClick={() => onUpdateSettings({ showTransliteration: !settings.showTransliteration })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                settings.showTransliteration
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-white text-stone-500 border-stone-200 hover:bg-stone-100"
              }`}
            >
              Translip
            </button>
          </div>
        </div>
      </div>

      {/* Primary Content Scroll-Frame */}
      <div className="flex-1 overflow-y-auto px-6 py-8 md:px-12 space-y-8 scrollbar-thin">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="relative flex items-center justify-center">
              <div className="animate-spin rounded-full h-14 w-14 border-4 border-emerald-600/20 border-t-emerald-700"></div>
              <Sparkles className="w-5 h-5 text-emerald-600 absolute animate-pulse" />
            </div>
            <div className="text-center">
              <p className="text-stone-700 font-semibold font-serif text-base">Loading Qur'an Wisdom</p>
              <p className="text-stone-500 text-xs mt-1 font-sans">
                Connecting to reliable servers to retrieve authentic Holy texts...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-16 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto border border-rose-100 mb-3">
              <HelpCircle className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-stone-900 text-base">Unable to load Surah</h3>
            <p className="text-stone-500 text-xs mt-1.5 leading-relaxed">
              {error}. We are playing via initial offline fallback. Please verify your connection or click retry below.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer transition-colors"
            >
              Reload Sandbox
            </button>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Center Bismillah Calligraphy Heading */}
            {showBismillahHeader && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-10 text-center select-none"
              >
                <div className="text-emerald-900 font-serif text-3xl font-bold tracking-widest leading-loose max-w-sm mx-auto">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </div>
                <div className="text-[11px] text-stone-400 mt-2 font-serif uppercase tracking-widest font-semibold">
                  In the name of Allah, the Entirely Merciful, the Especially Merciful
                </div>
                <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-emerald-800/25 to-transparent mx-auto mt-4"></div>
              </motion.div>
            )}

            {/* Verses Map */}
            <div className="space-y-4">
              {filteredAyahs.map((ayah, index) => {
                const isActive = playingAyahNumber === ayah.numberInSurah;
                const isBookmarked = bookmarks.some(
                  (b) => b.surahNumber === surah.number && b.ayahNumber === ayah.numberInSurah
                );

                // For some Surahs (except Surah 1 and 9), the Alquran cloud API embeds the "Bismillah"
                // into the first verse of Arabic. We should cleanly slice it off visually if we are rendering it,
                // so we don't repeat the header text!
                let processedText = ayah.text;
                const bismillahPrefix = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
                if (
                  surah.number !== 1 &&
                  surah.number !== 9 &&
                  ayah.numberInSurah === 1 &&
                  processedText.startsWith(bismillahPrefix)
                ) {
                  processedText = processedText.slice(bismillahPrefix.length).trim();
                }

                return (
                  <div
                    key={ayah.numberInSurah}
                    ref={isActive ? activeAyahRef : null}
                    className={`p-5 rounded-2xl border transition-all duration-300 relative group ${
                      isActive
                        ? "bg-[#faf6e9] border-[#e8dcc4] shadow-[0_4px_24px_rgba(217,119,6,0.06)]"
                        : "bg-white border-stone-200/90 hover:border-emerald-600/20"
                    }`}
                  >
                    {/* Verse Controls Action Row */}
                    <div className="flex items-center justify-between gap-4 mb-4 pb-2 border-b border-stone-100 text-stone-400 text-xs">
                      {/* Left: Ayah reference details */}
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100/60">
                          {surah.number}:{ayah.numberInSurah}
                        </span>
                        {ayah.juz && (
                          <span className="text-[10px] text-stone-500 font-mono">
                            Juz {ayah.juz} • Page {ayah.page}
                          </span>
                        )}
                      </div>

                      {/* Right: Quick actions (Play, Bookmark, Copy) */}
                      <div className="flex items-center gap-1 bg-stone-100/50 p-0.5 rounded-lg border border-stone-200/20">
                        {/* Play Ayah Audio Direct */}
                        <button
                          id={`play-ayah-${ayah.numberInSurah}`}
                          title={isActive && isPlaying ? "Pause Audio" : "Play Recitation from here"}
                          onClick={() => {
                            if (isActive && isPlaying) {
                              onPauseAyah();
                            } else {
                              onPlayAyah(ayah.numberInSurah);
                            }
                          }}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isActive && isPlaying
                              ? "bg-emerald-600 text-white"
                              : "hover:bg-stone-200 hover:text-stone-700"
                          }`}
                        >
                          {isActive && isPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Toggle Favorite/Bookmark */}
                        <button
                          id={`bookmark-ayah-${ayah.numberInSurah}`}
                          title="Bookmark this verse"
                          onClick={() => onToggleBookmark(ayah.numberInSurah)}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isBookmarked
                              ? "text-rose-600 bg-rose-50 hover:bg-rose-100"
                              : "hover:bg-stone-200 hover:text-stone-700"
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isBookmarked ? "fill-current" : ""}`} />
                        </button>

                        {/* Copy Verses */}
                        <button
                          id={`copy-ayah-${ayah.numberInSurah}`}
                          title="Copy verse and translation"
                          onClick={() => handleCopyAyah(ayah)}
                          className="p-1.5 rounded-md hover:bg-stone-200 hover:text-stone-700 transition-colors cursor-pointer"
                        >
                          {copiedAyah === ayah.numberInSurah ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Arabic scripture display */}
                    <div
                      id={`arabic-text-${ayah.numberInSurah}`}
                      className="text-right text-stone-900 font-serif leading-loose font-medium select-all"
                      style={{
                        fontSize: `${settings.arabicFontSize}px`,
                        direction: "rtl",
                        lineHeight: "2.3"
                      }}
                    >
                      {/* Show first Ayah trimmed text + custom Arabic Ayah end symbol */}
                      {processedText}
                      <span className="inline-flex items-center justify-center font-mono text-[14px] leading-none bg-stone-100 border border-stone-200 font-bold rounded-full w-8 h-8 mr-2 select-none text-emerald-800 align-middle">
                        {ayah.numberInSurah}
                      </span>
                    </div>

                    {/* Transliteration wrapper */}
                    {settings.showTransliteration && ayah.transliteration && (
                      <div className="mt-4 text-xs italic text-stone-500 font-sans tracking-tight leading-relaxed max-w-3xl">
                        {ayah.transliteration}
                      </div>
                    )}

                    {/* Translation text */}
                    {settings.showTranslation && ayah.translation && (
                      <div
                        id={`translation-${ayah.numberInSurah}`}
                        className="mt-3 text-stone-700 font-sans leading-relaxed max-w-3xl border-t border-dotted border-stone-100 pt-3"
                        style={{ fontSize: `${settings.translationFontSize}rem` }}
                      >
                        {ayah.translation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty list search matches helper */}
        {!isLoading && filteredAyahs.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-stone-200 p-6 max-w-md mx-auto">
            <Search className="w-7 h-7 mx-auto text-stone-300 mb-2" />
            <p className="text-sm font-semibold text-stone-700">No matching verses</p>
            <p className="text-xs text-stone-500 mt-1">
              "{"_query"}". Make sure your query is correct or clear filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
