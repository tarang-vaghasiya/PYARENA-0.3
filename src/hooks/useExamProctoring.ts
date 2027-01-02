import { useCallback, useEffect, useRef } from 'react';
import { api, type ViolationReportResponse } from '../services/api';
import type { ExamSettings, ViolationType } from '../types';

interface UseExamProctoringOptions {
  enabled: boolean;
  sessionId: string | null;
  questionId?: string;
  settings: ExamSettings | null;
  onViolationResult: (result: ViolationReportResponse) => void;
  onNetworkWarning?: (message: string) => void;
}

export function useExamProctoring({
  enabled,
  sessionId,
  questionId,
  settings,
  onViolationResult,
  onNetworkWarning,
}: UseExamProctoringOptions) {
  const lastVisibilityHiddenAt = useRef<number>(0);
  const lastTypeSentAt = useRef<Record<string, number>>({});
  const blurTimerRef = useRef<number | null>(null);
  const mountedAtRef = useRef<number>(Date.now());

  const onViolationResultRef = useRef(onViolationResult);
  const onNetworkWarningRef = useRef(onNetworkWarning);
  onViolationResultRef.current = onViolationResult;
  onNetworkWarningRef.current = onNetworkWarning;

  useEffect(() => {
    mountedAtRef.current = Date.now();
  }, [sessionId]);

  const emitViolation = useCallback(
    async (
      violationType: ViolationType,
      metadata: Record<string, string | number | boolean> = {}
    ) => {
      if (!enabled || !sessionId || !settings?.antiCheatingEnabled) return;

      const now = Date.now();
      const prevAt = lastTypeSentAt.current[violationType] ?? 0;
      // Prevent duplicate dispatch for the same browser action (e.g. keydown + clipboard event)
      if (now - prevAt < 450) return;
      lastTypeSentAt.current[violationType] = now;

      const eventId = `${violationType}-${now}-${Math.random().toString(36).slice(2, 8)}`;
      try {
        const res = await api.reportViolation(sessionId, {
          violationType,
          questionId,
          eventId,
          metadata,
        });
        onViolationResultRef.current(res);
      } catch (err) {
        onNetworkWarningRef.current?.(
          err instanceof Error
            ? err.message
            : 'Unable to sync proctoring event with server.'
        );
      }
    },
    [enabled, sessionId, questionId, settings?.antiCheatingEnabled]
  );

  useEffect(() => {
    if (!enabled || !sessionId || !settings?.antiCheatingEnabled) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && settings.tabSwitchDetection) {
        lastVisibilityHiddenAt.current = Date.now();
        if (blurTimerRef.current !== null) {
          window.clearTimeout(blurTimerRef.current);
          blurTimerRef.current = null;
        }
        void emitViolation('TAB_SWITCH', { source: 'visibilitychange' });
      }
    };

    const handleWindowBlur = () => {
      if (!settings.windowFocusDetection) return;
      // Ignore initial focus settle in first 1s after opening exam
      if (Date.now() - mountedAtRef.current < 1000) return;
      // Deduplicate against visibilitychange when user switches browser tabs
      if (Date.now() - lastVisibilityHiddenAt.current < 900) return;

      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        if (Date.now() - lastVisibilityHiddenAt.current < 900) return;
        if (document.visibilityState === 'hidden') return;
        if (!document.hasFocus()) {
          void emitViolation('WINDOW_BLUR', { source: 'window.blur' });
        }
      }, 150);
    };

    const handleWindowFocus = () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
        blurTimerRef.current = null;
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      if (!settings.copyDetection) return;
      e.preventDefault();
      void emitViolation('COPY_ATTEMPT', { source: 'document.copy' });
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (!settings.pasteDetection) return;
      e.preventDefault();
      void emitViolation('PASTE_ATTEMPT', { source: 'document.paste' });
    };

    const handleCut = (e: ClipboardEvent) => {
      if (!settings.shortcutDetection) return;
      e.preventDefault();
      void emitViolation('CUT_ATTEMPT', { source: 'document.cut' });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'c' && settings.copyDetection) {
        e.preventDefault();
        void emitViolation('COPY_ATTEMPT', { shortcut: 'Ctrl/Cmd+C' });
      } else if (mod && key === 'v' && settings.pasteDetection) {
        e.preventDefault();
        void emitViolation('PASTE_ATTEMPT', { shortcut: 'Ctrl/Cmd+V' });
      } else if (mod && key === 'x' && settings.shortcutDetection) {
        e.preventDefault();
        void emitViolation('CUT_ATTEMPT', { shortcut: 'Ctrl/Cmd+X' });
      } else if (
        settings.shortcutDetection &&
        (e.key === 'F12' || (mod && e.shiftKey && key === 'i'))
      ) {
        e.preventDefault();
        void emitViolation('RESTRICTED_SHORTCUT', {
          shortcut: e.key === 'F12' ? 'F12' : 'Ctrl/Cmd+Shift+I',
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('copy', handleCopy, true);
    document.addEventListener('paste', handlePaste, true);
    document.addEventListener('cut', handleCut, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('copy', handleCopy, true);
      document.removeEventListener('paste', handlePaste, true);
      document.removeEventListener('cut', handleCut, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [enabled, sessionId, settings, emitViolation]);

  return { emitViolation };
}
