import React, { useState } from "react";
import { Search, BookOpen, Volume2, ArrowRight, HelpCircle } from "lucide-react";
import { motion } from "motion/react";

interface SearchMatch {
  number: number;
  text: string;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    numberOfAyahs: number;
    revelationType: string;
  };
}

interface GlobalSearchProps {
  onSelectVerse: (surahNumber: number, ayahNumber: number) => void;
}

export default function GlobalSearch({ onSelectVerse }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      // Find matching verses using the English Sahih International edition
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(query.trim())}/all/en.sahih`);
      if (!res.ok) {
        throw new Error("Unable to search Quranic texts at the moment.");
      }
      const data = await res.json();
      if (data.code === 200 && data.status === "OK") {
        setResults(data.data?.matches || []);
      } else {
        setError("Invalid response received from the database.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Something went wrong while executing the search.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="global-search-container" className="flex flex-col h-full bg-[#fdfcf7] text-stone-800 p-6 md:p-10 select-none">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        {/* Calligraphy Banner */}
        <div className="text-center space-y-2">
          <span className="text-xs font-semibold tracking-wider bg-emerald-50 text-emerald-850 px-3 py-1 rounded-full border border-emerald-150 inline-block font-sans">
            DEEP SEARCH BAR
          </span>
          <h2 className="text-2xl font-bold font-serif text-stone-900">
            Search the Holy Qur'an
          </h2>
          <p className="text-xs text-stone-500 max-w-md mx-auto font-sans">
            Find verses by keywords, topics, or English translation meanings (using the standard Sahih International translation).
          </p>
        </div>

        {/* Input box */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="global-search-input"
              type="text"
              placeholder="e.g. mercy, patience, paradise, mountain, heart..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-stone-800 bg-white border border-stone-250 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent transition-all font-sans placeholder:text-stone-405"
            />
          </div>
          <button
            id="global-search-submit-btn"
            type="submit"
            disabled={isLoading || !query.trim()}
            className="bg-emerald-800 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-sm px-6 rounded-xl transition-all cursor-pointer shadow-sm flex items-center justify-center min-w-24 disabled:opacity-50"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4.5 w-4.5 border-2 border-white/20 border-t-white"></div>
            ) : (
              "Search"
            )}
          </button>
        </form>

        {/* Results space */}
        <div className="pt-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-600/20 border-t-emerald-700"></div>
              <p className="text-xs text-stone-500 font-sans">Searching 6,236 verses across 114 Surahs...</p>
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-center text-xs text-rose-800">
              {error}
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3.5 max-h-[55vh] overflow-y-auto pr-1 scrollbar-thin">
              <div className="text-xs text-stone-500 font-medium px-1 flex items-center justify-between">
                <span>Returned {results.length} Verse matches</span>
                <span className="text-[10px] bg-stone-100 px-2 py-0.5 rounded text-stone-400 font-mono">
                  Sahih Int.
                </span>
              </div>

              {results.slice(0, 100).map((match, idx) => {
                return (
                  <div
                    key={`${match.number}-${idx}`}
                    className="p-4 bg-white border border-stone-200/80 rounded-xl hover:border-emerald-600/30 hover:shadow-sm transition-all text-left flex justify-between gap-4"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100/60 font-sans">
                          {match.surah.englishName} ({match.surah.number}:{match.numberInSurah})
                        </span>
                        <span className="text-[10px] text-stone-400">
                          {match.surah.revelationType}
                        </span>
                      </div>

                      {/* Content block */}
                      <p className="text-stone-700 text-xs font-sans leading-relaxed">
                        {match.text}
                      </p>
                    </div>

                    {/* Launch viewer button */}
                    <button
                      id={`go-to-verse-${match.surah.number}-${match.numberInSurah}`}
                      onClick={() => onSelectVerse(match.surah.number, match.numberInSurah)}
                      className="shrink-0 w-8 h-8 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200 hover:border-emerald-200 hover:text-emerald-700 flex items-center justify-center transition-colors cursor-pointer self-center"
                      title="Open in Viewer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}

              {results.length > 100 && (
                <p className="text-center text-[10px] text-stone-400 font-sans pt-2">
                  Showing first 100 matches. Please focus your search words if needed.
                </p>
              )}
            </div>
          ) : hasSearched ? (
            <div className="text-center py-12 border border-dashed border-stone-200 rounded-xl p-6 bg-white max-w-sm mx-auto">
              <HelpCircle className="w-8 h-8 mx-auto text-stone-300 mb-2" />
              <p className="text-sm font-semibold text-stone-700">No results found</p>
              <p className="text-xs text-stone-500 mt-1">
                Try searching for other words like "recompense", "heavens", "creation", or "guided".
              </p>
            </div>
          ) : (
            <div className="text-center py-10 text-stone-400 font-sans border border-dotted border-stone-200 p-6 rounded-xl bg-white/50">
              <BookOpen className="w-8 h-8 mx-auto text-stone-300 mb-2" />
              <p className="text-xs">Type a keyword above to start exploring verses across all 114 Surahs.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
