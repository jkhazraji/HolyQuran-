import React, { useEffect, useRef, useState } from "react";
import { Surah, Ayah, Reciter, AppSettings } from "../types";
import { RECITERS, getAyahAudioUrl } from "../utils";
import { 
  Play, Pause, SkipForward, SkipBack, RotateCcw, 
  Volume2, VolumeX, Settings, ListMusic, RefreshCw, AudioLines, Minimize2, Maximize2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AudioPlayerProps {
  surah: Surah;
  ayahs: Ayah[];
  playingAyahNumber: number | null;
  isPlaying: boolean;
  onSetPlayingAyah: (ayahNumberInSurah: number | null) => void;
  onSetIsPlaying: (isPlaying: boolean) => void;
  settings: AppSettings;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  onAdvanceSurah: (direction: 1 | -1) => void;
}

export default function AudioPlayer({
  surah,
  ayahs,
  playingAyahNumber,
  isPlaying,
  onSetPlayingAyah,
  onSetIsPlaying,
  settings,
  onUpdateSettings,
  onAdvanceSurah
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showReciterList, setShowReciterList] = useState(false);

  // Derive the active ayah object
  const activeAyah = ayahs.find((a) => a.numberInSurah === playingAyahNumber);

  // Calculate the global Ayah ID (e.g. Al-Fatihah 1-7, Al-Baqarah 8-293)
  // We can fetch the absolute globaAyahID from the Ayah database info
  const globalAyahNumber = activeAyah?.number || 1;

  // Active reciter
  const currentReciter = RECITERS.find((r) => r.id === settings.reciterId) || RECITERS[0];

  // Sync Audio src when Playing Ayah or Reciter changes
  useEffect(() => {
    if (audioRef.current && playingAyahNumber !== null) {
      const audioUrl = getAyahAudioUrl(globalAyahNumber, settings.reciterId);
      audioRef.current.src = audioUrl;
      audioRef.current.load();
      audioRef.current.playbackRate = playbackSpeed;

      if (isPlaying) {
        audioRef.current.play().catch((err) => {
          console.warn("Audio autoplay blocked or failed:", err);
          // Auto-resume state if browser blocks
        });
      }
    }
  }, [playingAyahNumber, settings.reciterId, globalAyahNumber]);

  // Handle Play/Pause
  useEffect(() => {
    if (!audioRef.current) return;

    if (isPlaying && playingAyahNumber !== null) {
      audioRef.current.play().catch((err) => {
        console.warn("Attempt to play audio failed:", err);
        onSetIsPlaying(false);
      });
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, playingAyahNumber]);

  // Playback speed rate changed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Volume changed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Audio Event Listeners
  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration || 0);
    }
  };

  // Audio Playback Ended -> Logic to advance next Ayah/Surah
  const handleEnded = () => {
    if (settings.repeatMode === "single" && playingAyahNumber !== null) {
      // Re-trigger same Ayah
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(console.error);
      }
    } else {
      // Advance to next verse
      handleSkipNext();
    }
  };

  const handleSkipNext = () => {
    if (playingAyahNumber === null) return;

    if (playingAyahNumber < surah.numberOfAyahs) {
      // Next Ayah in same Surah
      onSetPlayingAyah(playingAyahNumber + 1);
      onSetIsPlaying(true);
    } else {
      // Surah complete!
      if (settings.repeatMode === "surah") {
        // Repeat complete Surah from verse 1
        onSetPlayingAyah(1);
        onSetIsPlaying(true);
      } else {
        // Advance to NEXT Surah
        onAdvanceSurah(1);
      }
    }
  };

  const handleSkipBack = () => {
    if (playingAyahNumber === null) return;

    if (playingAyahNumber > 1) {
      // Previous Ayah in same Surah
      onSetPlayingAyah(playingAyahNumber - 1);
      onSetIsPlaying(true);
    } else {
      // Go to PREVIOUS Surah
      onAdvanceSurah(-1);
    }
  };

  // Format seconds to mm:ss
  const formatTime = (secs: number) => {
    if (isNaN(secs)) return "0:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Skip progress bar
  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  // Safe exit
  if (playingAyahNumber === null) return null;

  return (
    <div
      id="global-audio-deck"
      className="bg-stone-900 text-stone-100 border-t border-stone-800 shadow-[0_-10px_30px_rgba(0,0,0,0.3)] select-none px-6 py-4.5 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-4 z-20 relative"
    >
      {/* Hidden Native Audio Element */}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      {/* Column 1: Info display (Playing Surah & Ayah number) */}
      <div className="w-full md:w-1/4 flex items-center justify-between md:justify-start gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            {/* Pulsing animation when audio is playing */}
            {isPlaying && (
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-20 animate-ping"></span>
            )}
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-mono text-xs font-bold font-serif shadow-inner">
              <AudioLines className={`w-5 h-5 ${isPlaying ? "animate-pulse" : ""}`} />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 ">
              <span className="font-serif text-emerald-400 text-sm font-semibold tracking-wide">
                Surah {surah.englishName}
              </span>
              <span className="text-stone-500 font-light text-xs">•</span>
              <span className="text-[11px] font-mono font-bold bg-stone-800 text-stone-300 px-1.5 py-0.5 rounded border border-stone-750">
                Ayah {playingAyahNumber}
              </span>
            </div>
            <div className="text-[11px] text-stone-400 mt-0.5 font-sans flex items-center gap-1.5">
              <span>Reciter:</span>
              <button
                id="reciter-selector-trigger"
                onClick={() => setShowReciterList(!showReciterList)}
                className="text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
              >
                {currentReciter.name}
              </button>
            </div>
          </div>
        </div>

        {/* Reciters dropdown panel inside the flex wrapper */}
        <AnimatePresence>
          {showReciterList && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="absolute left-6 bottom-20 bg-stone-800 border border-stone-700 w-64 rounded-xl shadow-[0_4px_24px_rgba(0,0,0,0.5)] z-30 p-2 overflow-hidden"
            >
              <div className="px-3 py-1.5 text-[10px] text-stone-400 font-semibold tracking-wider uppercase border-b border-stone-700/60 mb-1">
                Choose Reciter Voice
              </div>
              <div className="space-y-0.5 max-h-60 overflow-y-auto scrollbar-thin">
                {RECITERS.map((r) => (
                  <button
                    key={r.id}
                    id={`select-reciter-${r.id}`}
                    onClick={() => {
                      onUpdateSettings({ reciterId: r.id });
                      setShowReciterList(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg flex flex-col transition-all cursor-pointer ${
                      settings.reciterId === r.id
                        ? "bg-emerald-805/45 text-white border-l-2 border-emerald-500"
                        : "text-stone-300 hover:bg-stone-700/60 hover:text-white"
                    }`}
                  >
                    <span className="text-xs font-semibold">{r.name}</span>
                    <span className="text-[10px] text-stone-400">{r.subname}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Column 2: Media playback controls (Play, slider, timing) */}
      <div className="w-full md:w-2/4 flex flex-col items-center gap-1.5">
        {/* Buttons */}
        <div className="flex items-center gap-4">
          {/* Previous Ayah button */}
          <button
            id="prev-ayah-btn"
            onClick={handleSkipBack}
            className="text-stone-400 hover:text-white p-1.5 rounded-full hover:bg-stone-800 transition-all cursor-pointer"
            title="Previous verse (or custom Surah)"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          {/* Core play/pause container */}
          <button
            id="main-play-pause-btn"
            onClick={() => onSetIsPlaying(!isPlaying)}
            className="w-11 h-11 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[0_2px_12px_rgba(16,185,129,0.3)]"
            title={isPlaying ? "Pause Ayah Recitation" : "Play Ayah Recitation"}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          {/* Next Ayah button */}
          <button
            id="next-ayah-btn"
            onClick={handleSkipNext}
            className="text-stone-400 hover:text-white p-1.5 rounded-full hover:bg-stone-800 transition-all cursor-pointer"
            title="Next verse (or advance Surah)"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          {/* Repeat Controls toggles */}
          <button
            id="toggle-repeat-mode"
            onClick={() => {
              const nextMode =
                settings.repeatMode === "none"
                  ? "single"
                  : settings.repeatMode === "single"
                  ? "surah"
                  : "none";
              onUpdateSettings({ repeatMode: nextMode });
            }}
            className={`p-1.5 rounded-md transition-colors cursor-pointer flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold ${
              settings.repeatMode !== "none"
                ? "bg-emerald-900/40 text-emerald-305 border border-emerald-800"
                : "text-stone-400 hover:text-stone-200"
            }`}
            title={`Repeat mode: ${
              settings.repeatMode === "single"
                ? "Repeat Single Verse"
                : settings.repeatMode === "surah"
                ? "Repeat Entire Surah"
                : "No Repeat / Auto Advance"
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {settings.repeatMode === "single"
                ? "Verse"
                : settings.repeatMode === "surah"
                ? "Surah"
                : "Off"}
            </span>
          </button>
        </div>

        {/* Timed Seeking Progress Slider */}
        <div className="w-full flex items-center gap-3">
          <span className="text-[10px] text-stone-400 font-mono w-8 text-right">
            {formatTime(currentTime)}
          </span>

          <input
            id="audio-progress-slider"
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleProgressChange}
            className="w-full h-1 bg-stone-750 accent-emerald-500 rounded-lg appearance-none cursor-pointer hover:accent-emerald-400 transition-all focus:outline-none"
          />

          <span className="text-[10px] text-stone-400 font-mono w-8">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Column 3: Volume & Playback tuning rates */}
      <div className="w-full md:w-1/4 flex items-center justify-between md:justify-end gap-5">
        {/* Playback speed rates selector */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-stone-400 font-semibold tracking-wider uppercase font-sans">
            Speed:
          </span>
          <select
            id="speed-selector"
            value={playbackSpeed}
            onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
            className="bg-stone-800 border border-stone-700 hover:border-stone-600 rounded text-xs text-stone-100 py-1 px-1.5 focus:outline-none cursor-pointer font-semibold"
          >
            <option value="0.75">0.75x</option>
            <option value="1.0">1.0x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
          </select>
        </div>

        {/* Volume adjusters */}
        <div className="flex items-center gap-2">
          <button
            id="volume-mute-btn"
            onClick={() => setIsMuted(!isMuted)}
            className="text-stone-400 hover:text-white transition-all cursor-pointer"
            title={isMuted ? "Unmute Volume" : "Mute Volume"}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <input
            id="volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={volume}
            onChange={(e) => {
              setVolume(parseFloat(e.target.value));
              if (isMuted) setIsMuted(false);
            }}
            className="w-16 h-1 bg-stone-750 accent-emerald-500 rounded-lg appearance-none cursor-pointer focus:outline-none"
            title={`Volume: ${Math.round(volume * 100)}%`}
          />
        </div>

        {/* Dynamic button to stop playing audio deck entirely */}
        <button
          id="close-player-and-gains"
          title="Dismiss Audio Player"
          onClick={() => {
            onSetPlayingAyah(null);
            onSetIsPlaying(false);
          }}
          className="text-stone-400 hover:text-stone-200 hover:bg-stone-800 p-1 rounded-md transition-all cursor-pointer hidden md:block"
        >
          <Minimize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
