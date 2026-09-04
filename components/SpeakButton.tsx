"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Square, AlertTriangle, FileText } from "lucide-react";
import { clsx } from "clsx";

type Status = "idle" | "speaking" | "unavailable";

/** Deterministic hash matching the audio pre-generation script, so a script's
 *  pre-rendered MP3 can be found by content without threading a URL through. */
function scriptHash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) + s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

/** Speaks a Japanese script via the Web Speech API (spec §4).
 *  Enforces an optional replay limit, and — because many browsers (notably
 *  desktop Linux) ship no speech voices at all — detects silent failure and
 *  falls back to the on-screen transcript so the question stays answerable
 *  (spec §7 accessibility floor). */
export function SpeakButton({
  text,
  transcript,
  playLimit,
  variant = "solid",
  className,
}: {
  text: string;
  transcript?: string;
  playLimit?: number;
  variant?: "solid" | "soft";
  className?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [plays, setPlays] = useState(0);
  const [supported, setSupported] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [showFallback, setShowFallback] = useState(false);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioReady = useRef(false);
  const [hasAudio, setHasAudio] = useState(false);
  const audioSrc = `/audio/${scriptHash(text)}.mp3`;

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    let settle: ReturnType<typeof setTimeout> | null = null;
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
      if (v.length > 0 && settle) {
        clearTimeout(settle);
        settle = null;
      }
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    // Brave (and some hardened browsers) expose speechSynthesis but allow no
    // voices — getVoices() stays empty and voiceschanged never fires. If none
    // appear shortly, surface the transcript proactively so the listening
    // question is answerable without a dead "Play" click.
    settle = setTimeout(() => {
      if (window.speechSynthesis.getVoices().length === 0 && !audioReady.current) {
        setStatus("unavailable");
        setShowFallback(true);
      }
    }, 1600);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
      if (settle) clearTimeout(settle);
      if (watchdog.current) clearTimeout(watchdog.current);
    };
  }, []);

  // Pre-generated MP3 (Python TTS) — plays via <audio>, so it works even where
  // the Web Speech API is blocked (e.g. Brave's fingerprinting shield).
  useEffect(() => {
    audioReady.current = false;
    setHasAudio(false);
    const a = new Audio();
    a.preload = "auto";
    const ok = () => { audioReady.current = true; setHasAudio(true); };
    let triedTts = false;
    const bad = () => {
      // No pre-generated file (e.g. a teacher-authored script) — synthesize on
      // the fly from a TTS endpoint. Plays via <audio>, so it works in Brave.
      if (!triedTts) {
        triedTts = true;
        a.src = `/api/tts?q=${encodeURIComponent(text.slice(0, 200))}`;
        return;
      }
      audioReady.current = false;
      setHasAudio(false);
    };
    a.addEventListener("loadedmetadata", ok);
    a.addEventListener("canplaythrough", ok);
    a.addEventListener("error", bad);
    a.addEventListener("ended", () => setStatus("idle"));
    a.src = audioSrc;
    audioRef.current = a;
    return () => {
      a.pause();
      a.src = "";
      audioRef.current = null;
    };
  }, [audioSrc]);

  const jaVoice = voices.find((v) => v.lang?.toLowerCase().startsWith("ja"));
  const hasAnyVoice = voices.length > 0;
  const limitReached = false; // unlimited replays (temporary)

  const markUnavailable = useCallback(() => {
    setStatus("unavailable");
    setShowFallback(true);
  }, []);

  const speak = useCallback(() => {
    if (limitReached) return;
    const a = audioRef.current;
    if (hasAudio && a) {
      a.currentTime = 0;
      setStatus("speaking");
      setPlays((p) => p + 1);
      a.play().catch(() => setStatus("idle"));
      return;
    }
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    synth.resume(); // some engines start paused

    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    if (jaVoice) u.voice = jaVoice;
    u.rate = 0.95;

    let started = false;
    u.onstart = () => {
      started = true;
      setStatus("speaking");
    };
    u.onend = () => setStatus("idle");
    u.onerror = () => markUnavailable();

    setPlays((p) => p + 1);
    synth.speak(u);

    // If nothing actually starts, the browser has no usable voice engine.
    if (watchdog.current) clearTimeout(watchdog.current);
    watchdog.current = setTimeout(() => {
      if (!started && !synth.speaking) markUnavailable();
    }, 1100);
  }, [supported, limitReached, text, jaVoice, markUnavailable, hasAudio]);

  const stop = useCallback(() => {
    const a = audioRef.current;
    if (a) { a.pause(); a.currentTime = 0; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus("idle");
  }, []);

  // Hard-unsupported browser
  if ((!supported && !hasAudio) || (status === "unavailable" && !hasAnyVoice && !hasAudio)) {
    return (
      <div className={clsx("w-full", className)}>
        <div className="flex items-start gap-2 rounded-lg border border-line bg-washi-deep/50 px-3 py-2.5 text-sm text-secondary">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-hanko" />
          <span>
            No speech voice is available in this browser, so the clip can&rsquo;t
            be read aloud. Use the transcript below — the question is fully
            answerable from it.
          </span>
        </div>
        {transcript && (
          <p className="mt-2 rounded-lg border border-line bg-washi px-3 py-2.5 text-sm leading-loose text-sumi">
            {transcript}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={clsx("w-full", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={status === "speaking" ? stop : speak}
          disabled={limitReached && status !== "speaking"}
          className={clsx(
            "btn",
            variant === "solid" ? "btn-primary" : "btn-ghost"
          )}
        >
          {status === "speaking" ? (
            <>
              <Square size={15} /> Stop
            </>
          ) : (
            <>
              <Play size={15} /> {plays > 0 ? "Replay" : "Play audio"}
            </>
          )}
        </button>

        {false && playLimit != null && (
          <span className="font-[family-name:var(--font-mono)] text-xs text-tertiary">
            unlimited plays
          </span>
        )}

        {transcript && (
          <button
            type="button"
            onClick={() => setShowFallback((s) => !s)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo hover:text-indigo-ink"
          >
            <FileText size={14} />
            {showFallback ? "Hide transcript" : "Transcript"}
          </button>
        )}

        {!hasAudio && hasAnyVoice && !jaVoice && status !== "unavailable" && (
          <span className="text-xs text-tertiary" title="No Japanese voice is installed; a non-Japanese voice will read the script and pronunciation will be off.">
            no JP voice — quality varies
          </span>
        )}
      </div>

      {status === "unavailable" && (
        <div className="mt-2 flex items-start gap-2 text-xs text-hanko-deep">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          Audio didn&rsquo;t play on this device — the transcript is shown below.
        </div>
      )}

      {transcript && showFallback && (
        <p className="mt-2 rounded-lg border border-line bg-washi px-3 py-2.5 text-sm leading-loose text-sumi">
          {transcript}
        </p>
      )}
    </div>
  );
}
