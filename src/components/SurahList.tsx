import { useState, useMemo } from "react";
import { ALL_SURAHS } from "../utils";
import { Surah, Bookmark } from "../types";
import { Search, Compass, BookOpen, Clock, Heart, Award } from "lucide-react";
import { motion } from "motion/react";

interface SurahListProps {
  selectedSurahNumber: number;
  onSelectSurah: (number: number) => void;
  bookmarks: Bookmark[];
  lastRead: { surahNumber: number; ayahNumber: number } | null;
  onClearBookmarks: () => void;
}

export default function SurahList({
  selectedSurahNumber,
  onSelectSurah,
  bookmarks,
  lastRead,
  onClearBookmarks
}: SurahListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "meccan" | "medinan" | "bookmarks">("all");
  const [sortBy, setSortBy] = useState<"index" | "name" | "verses">("index");

  // Filter & sort list of Surahs
  const processedSurahs = useMemo(() => {
    let list = ALL_SURAHS;

    // Filter by type
    if (filterType === "meccan") {
      list = list.filter((s) => s.revelationType.toLowerCase() === "meccan");
    } else if (filterType === "medinan") {
      list = list.filter((s) => s.revelationType.toLowerCase() === "medinan");
    } else if (filterType === "bookmarks") {
      const bookmarkedIds = new Set(bookmarks.map((b) => b.surahNumber));
      list = list.filter((s) => bookmarkedIds.has(s.number));
    }

    // Filter by search query
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.englishName.toLowerCase().includes(q) ||
          s.englishNameTranslation.toLowerCase().includes(q) ||
          s.name.includes(q) ||
          s.number.toString() === q
      );
    }

    // Sort
    const sorted = [...list];
    if (sortBy === "name") {
      sorted.sort((a, b) => a.englishName.localeCompare(b.englishName));
    } else if (sortBy === "verses") {
      sorted.sort((a, b) => b.numberOfAyahs - a.numberOfAyahs);
    } // default is index, which is natural order of numbers

    return sorted;
  }, [searchQuery, filterType, sortBy, bookmarks]);

  const lastReadSurah = useMemo(() => {
    if (!lastRead) return null;
    return ALL_SURAHS.find((s) => s.number === lastRead.surahNumber);
  }, [lastRead]);

  return (
    <div id="surah-list-container" className="flex flex-col h-full bg-stone-50 border-r border-stone-200">
      {/* Dynamic Header Badge for Today */}
      <div className="p-4 bg-gradient-to-br from-emerald-800 to-teal-900 text-stone-100 shadow-sm">
        <div className="flex items-center justify-between mb-3 text-emerald-300">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
            <Compass className="w-3.5 h-3.5" />
            <span>Islamic Hub Explorer</span>
          </div>
          <span className="text-[10px] bg-emerald-700/50 text-emerald-200 px-2 py-0.5 rounded-full font-mono">
            Direct CDNs
          </span>
        </div>

        <h1 className="text-xl font-bold font-serif tracking-tight text-white mb-1">
          Al-Quran Al-Kareem
        </h1>
        <p className="text-xs text-stone-200 font-sans font-light">
          Read, Search, and Listen to Beautiful Recitations
        </p>

        {/* Last Read Quick-Card */}
        {lastReadSurah && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => onSelectSurah(lastRead.surahNumber)}
            className="mt-4 p-3 bg-stone-900/45 border border-emerald-500/20 rounded-lg flex items-center justify-between cursor-pointer hover:bg-stone-900/60 transition-all duration-200"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/30">
                <Clock className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <div className="text-[10px] text-emerald-300 font-semibold tracking-wider font-sans uppercase">
                  Last Read Code
                </div>
                <div className="text-sm font-semibold text-white font-serif">
                  {lastReadSurah.englishName} ({lastReadSurah.number}:{lastRead.ayahNumber})
                </div>
              </div>
            </div>
            <span className="text-[11px] font-sans text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded font-medium">
              Resume
            </span>
          </motion.div>
        )}
      </div>

      {/* Control Box: Search & Filters */}
      <div className="p-4 border-b border-stone-200 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4.5 h-4.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="surah-search-input"
            type="text"
            placeholder="Search Surah by name, number, meaning..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9.5 pr-4 py-2 text-stone-700 bg-stone-50 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all font-sans placeholder:text-stone-400"
          />
        </div>

        {/* Scrollable Filters */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-thin">
          <button
            id="filter-all"
            onClick={() => setFilterType("all")}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all shrink-0 ${
              filterType === "all"
                ? "bg-emerald-800 text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            All
          </button>
          <button
            id="filter-meccan"
            onClick={() => setFilterType("meccan")}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all shrink-0 flex items-center gap-1 ${
              filterType === "meccan"
                ? "bg-amber-600 text-white"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Meccan
          </button>
          <button
            id="filter-medinan"
            onClick={() => setFilterType("medinan")}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all shrink-0 flex items-center gap-1 ${
              filterType === "medinan"
                ? "bg-emerald-700 text-white"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Medinan
          </button>
          <button
            id="filter-bookmarks"
            onClick={() => setFilterType("bookmarks")}
            className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all shrink-0 flex items-center gap-1 ${
              filterType === "bookmarks"
                ? "bg-rose-600 text-white"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            <Heart className="w-3 h-3 fill-current shrink-0" />
            Bookmarks ({bookmarks.length})
          </button>
        </div>

        {/* Sorting Dropdowns */}
        <div className="flex items-center justify-between text-xs text-stone-500 pt-1 border-t border-stone-100">
          <span>Sort order:</span>
          <div className="flex gap-2">
            <button
              id="sort-index"
              onClick={() => setSortBy("index")}
              className={`font-medium pb-0.5 ${
                sortBy === "index" ? "text-emerald-700 border-b border-emerald-700" : "text-stone-400 hover:text-stone-600"
              }`}
            >
              Surah Order
            </button>
            <button
              id="sort-name"
              onClick={() => setSortBy("name")}
              className={`font-medium pb-0.5 ${
                sortBy === "name" ? "text-emerald-700 border-b border-emerald-700" : "text-stone-400 hover:text-stone-600"
              }`}
            >
              Alphabetical
            </button>
            <button
              id="sort-verses"
              onClick={() => setSortBy("verses")}
              className={`font-medium pb-0.5 ${
                sortBy === "verses" ? "text-emerald-700 border-b border-emerald-700" : "text-stone-400 hover:text-stone-600"
              }`}
            >
              Length
            </button>
          </div>
        </div>
      </div>

      {/* Main List of Surahs */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 bg-stone-100/50">
        {processedSurahs.length > 0 ? (
          processedSurahs.map((surah) => {
            const isSelected = surah.number === selectedSurahNumber;
            const hasBookmarks = bookmarks.some((b) => b.surahNumber === surah.number);
            const isMeccan = surah.revelationType.toLowerCase() === "meccan";

            return (
              <button
                key={surah.number}
                id={`surah-item-${surah.number}`}
                onClick={() => onSelectSurah(surah.number)}
                className={`w-full text-left p-3.5 rounded-lg border transition-all duration-200 cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? "bg-white border-emerald-600 shadow-[0_4px_12px_rgba(16,185,129,0.08)] ring-1 ring-emerald-600"
                    : "bg-white border-stone-200 hover:border-stone-300 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Surah Number Icon */}
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-sm transition-colors ${
                      isSelected
                        ? "bg-emerald-600 text-white"
                        : "bg-stone-100 text-stone-600 group-hover:bg-stone-200"
                    }`}
                  >
                    {surah.number}
                  </div>

                  {/* Core Details */}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-semibold text-stone-800 text-sm font-sans tracking-tight">
                        {surah.englishName}
                      </h4>
                      {/* Revelation Badge */}
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${
                          isMeccan
                            ? "bg-amber-100/80 text-amber-800"
                            : "bg-emerald-100/80 text-emerald-800"
                        }`}
                      >
                        {surah.revelationType}
                      </span>
                      {hasBookmarks && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" title="Bookmarked verses in this Surah"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 font-sans tracking-wide">
                      {surah.englishNameTranslation} • {surah.numberOfAyahs} Ayahs
                    </p>
                  </div>
                </div>

                {/* Arabic Calligraphy Indicator */}
                <div className="text-right">
                  <div className="font-serif text-lg font-bold text-emerald-800 tracking-wide">
                    {surah.name}
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="py-8 text-center text-stone-500 font-sans bg-white border border-stone-200 rounded-lg p-4">
            <BookOpen className="w-8 h-8 mx-auto text-stone-300 mb-2" />
            <p className="text-sm font-semibold">No Surahs found</p>
            <p className="text-xs text-stone-400 mt-1">
              Try updating files or changing search keywords
            </p>
          </div>
        )}
      </div>

      {/* Footer / Clear Settings */}
      {filterType === "bookmarks" && bookmarks.length > 0 && (
        <div className="p-3.5 bg-white border-t border-stone-200">
          <button
            id="clear-all-bookmarks"
            onClick={onClearBookmarks}
            className="w-full text-center text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 rounded-lg py-2 transition-colors cursor-pointer font-medium"
          >
            Clear Bookmarked List
          </button>
        </div>
      )}
    </div>
  );
}
