import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Video, X } from 'lucide-react';
import { Project } from '../../shared/schema';
import { slugifyFilename } from '../../shared/escape';
import { AssetMap } from '../../assets/assetStore';
import { buildPreviewSrcDocAsync } from '../../exporter/exportZip';

interface PreviewModalProps {
  project: Project;
  assets: AssetMap;
  onClose: () => void;
}

interface CropTargetStatic {
  fromElement(element: Element): Promise<object>;
}

interface CroppableVideoTrack extends MediaStreamTrack {
  cropTo?: (target: object) => Promise<void>;
}

const PACE_OPTIONS = [
  { label: 'Fast (2s)', value: 2000 },
  { label: 'Smooth (3.5s)', value: 3500 },
  { label: 'Slow (5s)', value: 5000 },
];

function pickRecorderMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: string }> = [
    { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function PreviewModal({ project, assets, onClose }: PreviewModalProps) {
  const [srcDoc, setSrcDoc] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [slideHoldMs, setSlideHoldMs] = useState(3500);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const extRef = useRef('webm');
  const shouldDownloadRef = useRef(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    void buildPreviewSrcDocAsync(project, assets).then((html) => {
      if (cancelled) return;
      setSrcDoc(html);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [project, assets]);

  const stopTracks = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      streamRef.current = null;
    }
  }, []);

  const stopAutoplay = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'pc-autoplay-stop' }, '*');
    setIsAutoPlaying(false);
    setProgressText('');
  }, []);

  const finishRecording = useCallback(
    (download: boolean) => {
      shouldDownloadRef.current = download;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          stopTracks();
          setIsRecording(false);
          setIsAutoPlaying(false);
        }
      } else {
        stopTracks();
        setIsRecording(false);
        setIsAutoPlaying(false);
      }
    },
    [stopTracks]
  );

  // Listen for progress / completion messages from the sandboxed preview iframe.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const data = e.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'pc-slide-progress') {
        const current = Number(data.current);
        const total = Number(data.total);
        if (current === 0) {
          setProgressText('Opening cover…');
        } else if (Number.isFinite(current) && Number.isFinite(total) && total > 0) {
          setProgressText(`Slide ${current} / ${total}`);
        }
      } else if (data.type === 'pc-autoplay-done') {
        setIsAutoPlaying(false);
        setProgressText('');
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          finishRecording(true);
        }
      } else if (data.type === 'pc-autoplay-stopped') {
        setIsAutoPlaying(false);
        setProgressText('');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [finishRecording]);

  // Escape stops recording first; otherwise closes the preview modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isRecording) {
        stopAutoplay();
        finishRecording(true);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isRecording, stopAutoplay, finishRecording, onClose]);

  // Cleanup active streams on unmount.
  useEffect(() => {
    return () => {
      shouldDownloadRef.current = false;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopTracks();
    };
  }, [stopTracks]);

  const startAutoplay = useCallback(() => {
    if (!iframeRef.current?.contentWindow) return;
    setStatusNote('');
    setIsAutoPlaying(true);
    setProgressText('Starting…');
    iframeRef.current.contentWindow.postMessage(
      { type: 'pc-autoplay-start', slideHoldMs },
      '*'
    );
  }, [slideHoldMs]);

  const handleToggleAutoplay = () => {
    if (isAutoPlaying) stopAutoplay();
    else startAutoplay();
  };

  const handleExportVideo = async () => {
    if (isRecording) return;
    setStatusNote('');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setStatusNote(
        'Video recording is not supported in this browser. Try Chrome or Edge on desktop, or use Auto-Play to view the smooth showcase.'
      );
      return;
    }

    let stream: MediaStream;
    try {
      const displayOpts = {
        video: {
          displaySurface: 'browser',
          frameRate: { ideal: 60, max: 60 },
        },
        audio: false,
        preferCurrentTab: true,
        selfBrowserSurface: 'include',
      } as DisplayMediaStreamOptions;
      stream = await navigator.mediaDevices.getDisplayMedia(displayOpts);
    } catch {
      setStatusNote('Recording cancelled. Pick this browser tab to export a clean video.');
      return;
    }

    streamRef.current = stream;
    const videoTrack = stream.getVideoTracks()[0] as CroppableVideoTrack | undefined;

    // Region Capture crops the recorded video strictly to the preview iframe on Chromium browsers.
    const cropGlobal = (globalThis as unknown as { CropTarget?: CropTargetStatic }).CropTarget;
    if (videoTrack?.cropTo && cropGlobal && iframeRef.current) {
      try {
        const target = await cropGlobal.fromElement(iframeRef.current);
        await videoTrack.cropTo(target);
      } catch {
        // Fallback: preview bar is hidden during recording so the whole tab is the clean preview.
      }
    }

    const { mimeType, ext } = pickRecorderMime();
    extRef.current = ext;
    chunksRef.current = [];
    shouldDownloadRef.current = true;

    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 })
        : new MediaRecorder(stream);
    } catch {
      stopTracks();
      setStatusNote('Could not start video recorder in this browser.');
      return;
    }

    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };

    recorder.onstop = () => {
      stopTracks();
      recorderRef.current = null;
      setIsRecording(false);
      setIsAutoPlaying(false);
      setProgressText('');

      const shouldSave = shouldDownloadRef.current && chunksRef.current.length > 0;
      if (shouldSave) {
        const blobType = mimeType || chunksRef.current[0]?.type || 'video/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        const url = URL.createObjectURL(blob);
        const baseSlug = slugifyFilename(project.meta.title || 'pagecraft-preview').replace(
          /\.[^.]+$/,
          ''
        );
        const filename = `${baseSlug || 'pagecraft-preview'}-video.${extRef.current}`;
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        setStatusNote(`Saved ${filename} — all slides captured cleanly.`);
      }
      chunksRef.current = [];
    };

    if (videoTrack) {
      videoTrack.onended = () => {
        stopAutoplay();
        finishRecording(true);
      };
    }

    // Hide studio bar so the captured video is clean edge-to-edge, then start auto-play.
    setIsRecording(true);
    recorder.start(200);
    setTimeout(() => {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        startAutoplay();
      }
    }, 350);
  };

  return (
    <div
      className={`st-preview-shell${isRecording ? ' is-recording' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Live preview"
    >
      {!isRecording && (
        <div className="st-preview-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
              Live Preview — {project.meta.playbackMode === 'deck' ? 'Slide Deck' : 'Scroll Story'}
            </span>
            {progressText && (
              <span className="st-preview-pill">{progressText}</span>
            )}
          </div>

          <div className="st-preview-controls">
            <select
              aria-label="Auto-play pace"
              className="st-select st-preview-pace"
              value={slideHoldMs}
              disabled={isAutoPlaying || isRecording}
              onChange={(e) => setSlideHoldMs(Number(e.target.value))}
            >
              {PACE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="st-btn"
              disabled={isLoading || !srcDoc}
              onClick={handleToggleAutoplay}
            >
              {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
              {isAutoPlaying ? 'Stop' : project.meta.playbackMode === 'deck' ? 'Auto-Play' : 'Auto-Scroll'}
            </button>
            <button
              type="button"
              className="st-btn st-btn-primary"
              disabled={isLoading || !srcDoc}
              onClick={() => void handleExportVideo()}
              title="Records a clean video of the preview auto-playing every slide (press Esc anytime to stop early)"
            >
              <Video size={14} /> Export Video
            </button>
            <button type="button" className="st-btn" onClick={onClose}>
              <X size={14} /> Close
            </button>
          </div>
        </div>
      )}

      {!isRecording && statusNote && (
        <div className="st-preview-note" role="status">
          {statusNote}
        </div>
      )}

      {isLoading ? (
        <div className="st-preview-loading">Preparing preview with your images…</div>
      ) : (
        <iframe
          ref={iframeRef}
          className="st-preview-frame"
          title="Page preview"
          sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox"
          allow="clipboard-write"
          srcDoc={srcDoc}
        />
      )}
    </div>
  );
}
