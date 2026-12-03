import { useEffect, useRef, useState } from "react";
import { Button } from "../ui/button";
import { motion } from "framer-motion";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface VoiceInputButtonProps {
  /**
   * Called with the final transcript when the user stops dictating.
   * Implementation should append (or set) the text into the chat input.
   */
  onTranscript: (text: string) => void;
  isMobile?: boolean;
  disabled?: boolean;
}

/**
 * Voice input button — browser-native dictation using the Web Speech API.
 *
 * Click to start, click again (or pause for >2s) to stop. The final transcript
 * is delivered to `onTranscript`. We never POST audio to a server: the browser
 * does the recognition locally and we only handle text. Graceful fallback when
 * the browser doesn't support SpeechRecognition.
 */
export function VoiceInputButton({ onTranscript, isMobile, disabled }: VoiceInputButtonProps) {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const interimRef = useRef<string>("");

  useEffect(() => {
    const SR: any =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";

    recognition.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interimText += r[0].transcript;
      }
      if (finalText) {
        interimRef.current = "";
        onTranscript(finalText.trim());
      } else {
        interimRef.current = interimText;
      }
    };

    recognition.onerror = (event: any) => {
      setListening(false);
      const msg =
        event.error === "not-allowed"
          ? "Microphone permission denied. Allow mic access to dictate."
          : event.error === "no-speech"
          ? "Didn't catch that — try speaking again."
          : `Voice error: ${event.error}`;
      toast({ title: "Voice input", description: msg, variant: "destructive" });
    };

    recognition.onend = () => {
      setListening(false);
      if (interimRef.current.trim()) {
        onTranscript(interimRef.current.trim());
        interimRef.current = "";
      }
    };

    recognitionRef.current = recognition;
    return () => {
      try {
        recognition.stop();
      } catch {}
    };
  }, [onTranscript]);

  const toggle = () => {
    if (!recognitionRef.current) return;
    if (listening) {
      recognitionRef.current.stop();
      return;
    }
    try {
      interimRef.current = "";
      recognitionRef.current.start();
      setListening(true);
    } catch (e) {
      // start() throws if already started — flip state to recover
      setListening(false);
    }
  };

  if (!supported) return null;

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="py-1"
      title={listening ? "Stop dictating" : "Dictate with microphone"}
    >
      <Button
        type="button"
        size="icon"
        onClick={toggle}
        disabled={disabled}
        className={`${
          listening
            ? "bg-gradient-to-r from-red-500/90 to-pink-500/90 animate-pulse"
            : "bg-gradient-to-r from-indigo-500/80 to-purple-500/80"
        } text-white font-medium shadow-[inset_1px_1px_6px_rgba(255,255,255,0.6),inset_-2px_-2px_6px_rgba(0,0,0,0.15)] hover:shadow-[0_0_12px_rgba(131,113,243,0.8),inset_1px_1px_6px_rgba(255,255,255,0.6)] border-[3px] border-white/50 backdrop-blur-3xl rounded-full ${
          isMobile ? "h-9 w-9" : "h-10 w-10"
        }`}
      >
        {listening ? (
          <MicOff className={isMobile ? "h-4 w-4" : "h-5 w-5"} />
        ) : (
          <Mic className={isMobile ? "h-4 w-4" : "h-5 w-5"} />
        )}
      </Button>
    </motion.div>
  );
}
