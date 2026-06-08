import { useState, useEffect, useRef, useMemo } from "react";
import { ALL_SURAHS, FALLBACK_AYAH_FATIHAH, getAyahAudioUrl } from "./utils";
import { Surah, Ayah, Bookmark, AppSettings } from "./types";
import SurahList from "./components/SurahList";
import QuranReader from "./components/QuranReader";
import AudioPlayer from "./components/AudioPlayer";
import GlobalSearch from "./components/GlobalSearch";
import { 
  BookOpen, Heart, Search, HelpCircle, Flame, Sparkles, ChevronLeft, Volume2, ShieldAlert
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  // Navigation & Screen selection state
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<"reader" | "search">("reader");
  const [showMobileReader, setShowMobileReader] = useState<boolean>(false);

  // Core verses data state
  const [ayahs, setAyahs] = useState<Ayah[]>(FALLBACK_AYAH_FATIHAH);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Audio Playback state
  const [playingAyahNumber, setPlayingAyahNumber] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // Settings & Customizations (saved in localStorage)
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem("quran_reciter_settings");
    return saved
      ? JSON.parse(saved)
      : {
          arabicFontSize: 28,
          translationFontSize: 1.0,
          showTranslation: true,
          showTransliteration: true,
          reciterId: "ar.alafasy",
          autoScroll: true,
          repeatMode: "none"
        };
  });

  // Bookmarks & Favorites state (saved in localStorage)
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem("quran_reciter_bookmarks");
    return saved ? JSON.parse(saved) : [];
  });

  // Last read tracker
  const [lastRead, setLastRead] = useState<{ surahNumber: number; ayahNumber: number } | null>(() => {
    const saved = localStorage.getItem("quran_reciter_last_read");
    return saved ? JSON.parse(saved) : null;
  });

  // In-memory caching layer to prevent duplicate API fetches
  const surahCache = useRef<Record<number, Ayah[]>>({
    1: FALLBACK_AYAH_FATIHAH // Pre-load Surah Fatihah in cache
  });

  // Auto-save Settings and Bookmarks to LocalStorage
  useEffect(() => {
    localStorage.setItem("quran_reciter_settings", JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem("quran_reciter_bookmarks", JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Derive currently active Surah metadata
  const activeSurah = useMemo(() => {
    return ALL_SURAHS.find((s) => s.number === selectedSurahNumber) || ALL_SURAHS[0];
  }, [selectedSurahNumber]);

  // Fetch Full Surah details (Arabic text, audio links, translations)
  useEffect(() => {
    let active = true;

    async function loadSurah() {
      // Check cache first
      if (surahCache.current[selectedSurahNumber]) {
        setAyahs(surahCache.current[selectedSurahNumber]);
        setError(null);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        // Fetch Arabic text + Translation + Transliteration in parallel
        const [arRes, enRes, transRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${selectedSurahNumber}/ar.alafasy`),
          fetch(`https://api.alquran.cloud/v1/surah/${selectedSurahNumber}/en.sahih`),
          fetch(`https://api.alquran.cloud/v1/surah/${selectedSurahNumber}/en.transliteration`).catch(() => null)
        ]);

        if (!arRes.ok || !enRes.ok) {
          throw new Error("Unable to retrieve Surah text. Check your network connection.");
        }

        const arData = await arRes.json();
        const enData = await enRes.json();

        let transData = null;
        if (transRes && transRes.ok) {
          transData = await transRes.json();
        }

        if (arData.code === 200 && enData.code === 200) {
          const mergedAyahs: Ayah[] = arData.data.ayahs.map((arabicAyah: any, index: number) => ({
            number: arabicAyah.number,
            numberInSurah: arabicAyah.numberInSurah,
            text: arabicAyah.text,
            audio: arabicAyah.audio,
            juz: arabicAyah.juz,
            page: arabicAyah.page,
            manzil: arabicAyah.manzil,
            ruku: arabicAyah.ruku,
            hizbQuarter: arabicAyah.hizbQuarter,
            sajda: arabicAyah.sajda,
            translation: enData.data.ayahs[index]?.text || "",
            transliteration: transData?.data?.ayahs[index]?.text || ""
          }));

          if (active) {
            // Save to memory cache
            surahCache.current[selectedSurahNumber] = mergedAyahs;
            setAyahs(mergedAyahs);
          }
        } else {
          throw new Error("Received incorrect response parsing from Alquran DB.");
        }
      } catch (err: any) {
        console.error("API error loading Surah, fallback active:", err);
        if (active) {
          setError(err.message || "Failed to connect to the global server.");
          // If Fatihah has failed, use fallback; otherwise, clear elements
          if (selectedSurahNumber === 1) {
            setAyahs(FALLBACK_AYAH_FATIHAH);
          } else {
            setAyahs([]);
          }
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadSurah();

    return () => {
      active = false;
    };
  }, [selectedSurahNumber]);

  // Update Last Read whenever the user views an Ayah or switches active play
  useEffect(() => {
    if (playingAyahNumber !== null) {
      const trackerObj = { surahNumber: selectedSurahNumber, ayahNumber: playingAyahNumber };
      setLastRead(trackerObj);
      localStorage.setItem("quran_reciter_last_read", JSON.stringify(trackerObj));
    }
  }, [playingAyahNumber, selectedSurahNumber]);

  // Handle Surah Choice
  const handleSelectSurah = (surahNumber: number) => {
    setSelectedSurahNumber(surahNumber);
    setPlayingAyahNumber(null); // Reset playing verses
    setIsPlaying(false);
    setActiveTab("reader"); // Change view back to Quran Reader
    setShowMobileReader(true); // Open reader panel on phone
  };

  // Direct Selection of a specific Verse (e.g., from Search page)
  const handleSelectVerse = (surahNumber: number, ayahNumber: number) => {
    setSelectedSurahNumber(surahNumber);
    setPlayingAyahNumber(ayahNumber);
    setIsPlaying(true);
    setActiveTab("reader");
    setShowMobileReader(true);
  };

  // Toggle Bookmark for certain Ayah
  const handleToggleBookmark = (ayahNumberInSurah: number) => {
    const alreadySavedIdx = bookmarks.findIndex(
      (b) => b.surahNumber === selectedSurahNumber && b.ayahNumber === ayahNumberInSurah
    );

    if (alreadySavedIdx > -1) {
      // Remove it
      const updated = [...bookmarks];
      updated.splice(alreadySavedIdx, 1);
      setBookmarks(updated);
    } else {
      // Add it
      const newBookmark: Bookmark = {
        surahNumber: selectedSurahNumber,
        ayahNumber: ayahNumberInSurah,
        surahName: activeSurah.englishName,
        timestamp: Date.now()
      };
      setBookmarks([newBookmark, ...bookmarks]);
    }
  };

  const handleClearBookmarks = () => {
    if (window.confirm("Are you sure you want to clear your bookmarks list?")) {
      setBookmarks([]);
    }
  };

  // Skip Surahs
  const handleAdvanceSurah = (direction: 1 | -1) => {
    const currentIndex = ALL_SURAHS.findIndex((s) => s.number === selectedSurahNumber);
    const nextIndex = currentIndex + direction;

    if (nextIndex >= 0 && nextIndex < ALL_SURAHS.length) {
      const nextSurah = ALL_SURAHS[nextIndex];
      setSelectedSurahNumber(nextSurah.number);
      setPlayingAyahNumber(1); // Start from verse 1
      setIsPlaying(true);
    } else {
      // Turn off at limits
      setIsPlaying(false);
      setPlayingAyahNumber(null);
    }
  };

  // Quick settings update proxy
  const handleUpdateSettings = (updated: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  return (
    <div id="app-root-container" className="flex flex-col h-screen overflow-hidden bg-stone-100 font-sans antialiased text-stone-800">
      {/* Top Application Ribbon bar */}
      <header className="h-14 bg-white border-b border-stone-200.90 px-4 md:px-6 flex items-center justify-between shrink-0 select-none shadow-[0_1px_4px_rgba(0,0,0,0.01)] z-15">
        <div className="flex items-center gap-2.5">
          {/* Logo */}
          <div className="w-8 h-8 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold tracking-tight shadow-sm border border-emerald-700">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <span className="font-serif font-bold text-stone-900 tracking-tight text-sm">Al-Huda</span>
            <span className="text-[10px] text-emerald-700 bg-emerald-50 ml-1.5 px-1.5 py-0.5 rounded font-semibold font-mono tracking-wide uppercase">
              Reciter
            </span>
          </div>
        </div>

        {/* Global center switch controls */}
        <div className="flex items-center gap-1.5 bg-stone-100 rounded-lg p-1 border border-stone-200/50">
          <button
            id="tab-reader"
            onClick={() => {
              setActiveTab("reader");
              setShowMobileReader(true);
            }}
            className={`px-3.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "reader"
                ? "bg-white text-stone-900 shadow-sm font-bold"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Quran Reader</span>
          </button>
          <button
            id="tab-search"
            onClick={() => {
              setActiveTab("search");
              setShowMobileReader(true);
            }}
            className={`px-3.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "search"
                ? "bg-white text-stone-900 shadow-sm font-bold"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search Verses</span>
          </button>
        </div>

        {/* Top Right Quick Stats */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-1 text-[11px] text-stone-500 font-medium">
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>{bookmarks.length} Bookmarks</span>
          </div>
          <a
            href="https://alquran.cloud"
            target="_blank"
            referrerPolicy="no-referrer"
            className="text-[10px] text-stone-400 hover:text-stone-600 underline font-mono"
          >
            Alquran.cloud API
          </a>
        </div>
      </header>

      {/* Main Container Panes */}
      <main className="flex-1 flex relative overflow-hidden">
        {/* Left Side: Directory navigation pane */}
        <div
          id="sidebar-pane"
          className={`w-full md:w-[350px] lg:w-[380px] shrink-0 h-full transition-transform duration-300 md:translate-x-0 z-10 ${
            showMobileReader ? "hidden md:flex" : "flex"
          }`}
        >
          <SurahList
            selectedSurahNumber={selectedSurahNumber}
            onSelectSurah={handleSelectSurah}
            bookmarks={bookmarks}
            lastRead={lastRead}
            onClearBookmarks={handleClearBookmarks}
          />
        </div>

        {/* Right Side: Active Workspace Card */}
        <div
          id="main-workspace"
          className={`flex-1 h-full flex flex-col transition-all duration-300 ${
            !showMobileReader ? "hidden md:flex" : "flex"
          }`}
        >
          {/* Mobile Navigator Action bar */}
          {showMobileReader && (
            <div className="md:hidden bg-white border-b border-stone-200 p-2 flex items-center justify-between shrink-0">
              <button
                id="mobile-back'btn"
                onClick={() => setShowMobileReader(false)}
                className="inline-flex items-center gap-1.5 text-xs text-stone-600 bg-stone-100 hover:bg-stone-150 px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Surahs List</span>
              </button>
              <div className="text-right">
                <span className="text-xs font-serif font-bold text-emerald-800">
                  Surah {activeSurah.englishName}
                </span>
              </div>
            </div>
          )}

          {/* Active component choice */}
          <div className="flex-1 overflow-hidden relative">
            {activeTab === "reader" ? (
              <QuranReader
                surah={activeSurah}
                ayahs={ayahs}
                isLoading={isLoading}
                error={error}
                playingAyahNumber={playingAyahNumber}
                isPlaying={isPlaying}
                onPlayAyah={(num) => {
                  setPlayingAyahNumber(num);
                  setIsPlaying(true);
                }}
                onPauseAyah={() => setIsPlaying(false)}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
              />
            ) : (
              <GlobalSearch onSelectVerse={handleSelectVerse} />
            )}
          </div>
        </div>
      </main>

      {/* Persistent Audio reciting controls bar */}
      <AnimatePresence>
        {playingAyahNumber !== null && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="shrink-0"
          >
            <AudioPlayer
              surah={activeSurah}
              ayahs={ayahs}
              playingAyahNumber={playingAyahNumber}
              isPlaying={isPlaying}
              onSetPlayingAyah={setPlayingAyahNumber}
              onSetIsPlaying={setIsPlaying}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onAdvanceSurah={handleAdvanceSurah}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
