"use client";

import * as React from "react";

/**
 * Microphone recording hook using the MediaRecorder API.
 * Returns controls plus the recorded audio as a base64 data URL once stopped.
 */
export function useVoiceInput() {
  const [isRecording, setIsRecording] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const streamRef = React.useRef<MediaStream | null>(null);

  const start = React.useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.start();
      recorderRef.current = mr;
      setIsRecording(true);
    } catch (err: any) {
      setError(
        err?.name === "NotAllowedError"
          ? "Izin mikrofon ditolak."
          : "Tidak dapat mengakses mikrofon."
      );
      setIsRecording(false);
    }
  }, []);

  const stop = React.useCallback((): Promise<string | null> => {
    return new Promise((resolve) => {
      const mr = recorderRef.current;
      if (!mr) {
        resolve(null);
        return;
      }
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          // Stop all tracks.
          streamRef.current?.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
          recorderRef.current = null;
          setIsRecording(false);
          resolve(reader.result as string);
        };
        reader.onerror = () => {
          setIsRecording(false);
          resolve(null);
        };
        reader.readAsDataURL(blob);
      };
      mr.stop();
    });
  }, []);

  const cancel = React.useCallback(() => {
    const mr = recorderRef.current;
    if (mr && mr.state !== "inactive") {
      try {
        mr.onstop = null;
        mr.stop();
      } catch {}
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
    chunksRef.current = [];
    setIsRecording(false);
  }, []);

  React.useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return { isRecording, error, start, stop, cancel };
}
