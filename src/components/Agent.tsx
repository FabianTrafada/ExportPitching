"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, PhoneOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { getTranslatedFirstMessage, createFeedback } from "@/actions/general.actions";
import { cn } from "@/lib/utils";
import { vapi } from "@/lib/vapi.sdk";
import type { AgentProps } from "@/types/type";
import { useEEIUser } from "@/hooks/use-eei-auth";

// Types and Enums
enum CallStatus {
  INACTIVE = "INACTIVE",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
}

interface Message {
  type: string;
  transcriptType?: string;
  role: "user" | "system" | "assistant";
  transcript: string;
}

// Custom Hooks

const useTimer = (duration: number, callStatus: CallStatus, setCallStatus: (status: CallStatus) => void) => {
  const [sessionDuration, setSessionDuration] = useState(duration * 60);
  const [timeRemaining, setTimeRemaining] = useState(duration * 60);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const resetTimer = () => {
    const initialDuration = duration * 60;
    setSessionDuration(initialDuration);
    setTimeRemaining(initialDuration);
  };

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearTimer(); // Clear any existing timer

    if (callStatus === CallStatus.ACTIVE) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            setCallStatus(CallStatus.FINISHED);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return clearTimer;
  }, [callStatus, setCallStatus, clearTimer]);

  return {
    sessionDuration,
    timeRemaining,
    formatTime,
    resetTimer,
    clearTimer
  };
};

export default function Agent({
  username,
  userId,
  pitchingId,
  feedbackId,
  questions,
  language,
  duration,
}: AgentProps) {
  const { user } = useEEIUser();
  const router = useRouter();
  
  // State
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastMessage, setLastMessage] = useState("");

  // Custom hooks
  const { 
    sessionDuration, 
    timeRemaining, 
    formatTime, 
    resetTimer,
    clearTimer
  } = useTimer(duration, callStatus, setCallStatus);

  const handleCall = async () => {
    try {
      setCallStatus(CallStatus.CONNECTING);
      resetTimer();

      const formattedQuestions = Array.isArray(questions) && questions.length > 0
        ? questions.map((question) => `- ${question}`).join("\n")
        : "";

      const firstMessage = await getTranslatedFirstMessage(language);

      await vapi.start('a3d354a2-9816-4f37-b97c-cd6de6bfea0e', {
        firstMessage,
        variableValues: {
          questions: formattedQuestions,
          language: language || "English",
        },
        maxDurationSeconds: sessionDuration,
      });
    } catch (error) {
      console.error("Error starting call:", error);
      setCallStatus(CallStatus.INACTIVE);
      toast.error(`Gagal memulai panggilan: ${error instanceof Error ? error.message : 'Unknown error'}. Silakan coba lagi nanti.`);
    }
  };

  const handleDisconnect = () => {
    clearTimer();
    setCallStatus(CallStatus.INACTIVE);
    resetTimer();
    vapi.stop();
  };

  // Vapi Event Listeners
  useEffect(() => {
    const vapiEventHandlers = {
      onCallStart: () => {
        setCallStatus(CallStatus.ACTIVE);
      },
      onCallEnd: () => {
        setCallStatus(CallStatus.FINISHED);
        vapi.stop();
      },
      onMessage: (message: Message) => {
        if (message.type === "transcript" && message.transcriptType === "final") {
          const newMessage = { role: message.role, content: message.transcript };
          setMessages((prev) => [...prev, newMessage]);
        }
      },
      onSpeechStart: () => setIsSpeaking(true),
      onSpeechEnd: () => setIsSpeaking(false),
      onError: (error: Error) => {
        setCallStatus(CallStatus.INACTIVE);
        if (error.message === "undefined") {
          return;
        }
        toast.error(`Terjadi kesalahan. Silakan coba lagi nanti.`);
      }
    };

    // Register event listeners
    vapi.on("call-start", vapiEventHandlers.onCallStart);
    vapi.on("call-end", vapiEventHandlers.onCallEnd);
    vapi.on("message", vapiEventHandlers.onMessage);
    vapi.on("speech-start", vapiEventHandlers.onSpeechStart);
    vapi.on("speech-end", vapiEventHandlers.onSpeechEnd);
    vapi.on("error", vapiEventHandlers.onError);

    return () => {
      // Cleanup event listeners
      vapi.off("call-start", vapiEventHandlers.onCallStart);
      vapi.off("call-end", vapiEventHandlers.onCallEnd);
      vapi.off("message", vapiEventHandlers.onMessage);
      vapi.off("speech-start", vapiEventHandlers.onSpeechStart);
      vapi.off("speech-end", vapiEventHandlers.onSpeechEnd);
      vapi.off("error", vapiEventHandlers.onError);
    };
  }, []);

  // Handle messages and feedback generation
  useEffect(() => {
    if (messages.length > 0) {
      setLastMessage(messages[messages.length - 1].content);
    }
  }, [messages]);

  useEffect(() => {
    const generateFeedback = async () => {
      if (callStatus !== CallStatus.FINISHED || messages.length === 0) return;

      try {
        if (!pitchingId || !userId) {
          throw new Error("Data yang diperlukan tidak lengkap");
        }

        const params = {
          pitchingId,
          userId,
          transcript: messages,
          ...(feedbackId && feedbackId !== "$undefined" ? { feedbackId } : {})
        };

        const { success, feedbackId: id, message } = await createFeedback(params);

        if (!success || !id) {
          throw new Error(message || "Gagal menghasilkan feedback");
        }

        router.push(`/practice/${pitchingId}/feedback`);
      } catch {
        toast.error("Maaf, terjadi kesalahan saat menghasilkan feedback. Silakan coba lagi nanti.");
        router.push("/dashboard");
      }
    };

    generateFeedback();
  }, [callStatus, messages, feedbackId, userId, pitchingId, router]);

  // Render Components
  const TimerDisplay = () => (
    <div className="bg-white rounded-xl shadow-md p-4 border border-gray-100">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-600">Time Remaining:</span>
        <span className={cn(
          "text-lg font-bold",
          timeRemaining <= 60 ? "text-red-500" : "text-green-500"
        )}>
          {formatTime(timeRemaining)}
        </span>
      </div>
      <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
        <div 
          className={cn(
            "h-2 rounded-full transition-all duration-1000",
            timeRemaining <= 60 ? "bg-red-500" : "bg-green-500"
          )}
          style={{ width: `${(timeRemaining / sessionDuration) * 100}%` }}
        />
      </div>
    </div>
  );

  const ParticipantAvatars = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* AI Agent Avatar */}
      <div className="bg-yellow-400 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-8 flex flex-col items-center">
          <div className="relative">
            <div className="bg-white rounded-full p-8 shadow-lg">
              <div className="relative size-24">
                <div className="absolute size-full rounded-full bg-yellow-400" 
                     style={{ clipPath: "polygon(0 0, 100% 0, 100% 50%, 0 100%)" }} />
                {isSpeaking && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="inline-flex size-full animate-ping rounded-full bg-white opacity-75"></span>
                  </div>
                )}
              </div>
            </div>
            {isSpeaking && (
              <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                Speaking
              </div>
            )}
          </div>
          <h3 className="text-2xl font-bold text-white mt-4">Pitcher</h3>
          <p className="text-white text-sm mt-1 font-medium">AI Interview Practice</p>
        </div>
      </div>

      {/* User Avatar */}
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200 max-md:hidden">
        <div className="px-6 py-8 flex flex-col items-center">
          <div className="relative">
            <div className="bg-yellow-400 rounded-full p-8 shadow-lg">
              <div className="relative size-24">
                <div className="absolute size-full rounded-full bg-white flex items-center justify-center">
                  <span className="text-4xl font-bold text-yellow-400">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mt-4">{username || "User"}</h3>
          <p className="text-sm mt-1 font-medium text-gray-600">Participant</p>
        </div>
      </div>
    </div>
  );

  const TranscriptDisplay = () => {
    if (messages.length === 0) return null;
    
    return (
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <h3 className="text-lg font-medium text-gray-700 mb-3">Current Transcript</h3>
        <div className="bg-gray-50 rounded-lg p-4">
          <p
            key={lastMessage}
            className={cn(
              "text-lg text-gray-700 transition-opacity duration-500 opacity-0",
              "animate-fadeIn opacity-100"
            )}
          >
            &quot;{lastMessage}&quot;
          </p>
        </div>
      </div>
    );
  };

  const CallControls = () => (
    <div className="w-full flex justify-center mt-6">
      {callStatus !== CallStatus.ACTIVE ? (
        <button
          className={cn(
            "relative flex items-center gap-2 px-8 py-3 font-bold text-white rounded-full shadow-lg transition-all duration-200",
            callStatus === CallStatus.CONNECTING 
              ? "bg-yellow-500 hover:bg-yellow-600" 
              : "bg-green-500 hover:bg-green-600"
          )}
          onClick={handleCall}
          disabled={callStatus === CallStatus.CONNECTING}
        >
          {callStatus === CallStatus.CONNECTING ? (
            <>
              <Loader2 className="size-5 animate-spin" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <Phone className="size-5" />
              <span>Start Call</span>
            </>
          )}
        </button>
      ) : (
        <button
          className="flex items-center gap-2 px-8 py-3 font-bold text-white bg-red-500 hover:bg-red-600 rounded-full shadow-lg transition-all duration-200"
          onClick={handleDisconnect}
        >
          <PhoneOff className="size-5" />
          <span>End Call</span>
        </button>
      )}
    </div>
  );

  const QuestionsList = () => {
    if (!questions || questions.length === 0) return null;
    
    return (
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 mt-6">
        <h3 className="text-lg font-medium text-gray-700 mb-3">Questions for this Session</h3>
        <ul className="space-y-2">
          {questions.map((question, index) => (
            <li key={index} className="flex gap-2">
              <span className="inline-flex items-center justify-center size-6 rounded-full bg-yellow-100 text-yellow-600 text-sm font-medium">
                {index + 1}
              </span>
              <span className="text-gray-700">{question}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {callStatus === CallStatus.ACTIVE && <TimerDisplay />}

      <ParticipantAvatars />
      <TranscriptDisplay />
      <CallControls />
      <QuestionsList />
    </div>
  );
}