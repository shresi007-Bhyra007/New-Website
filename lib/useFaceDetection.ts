"use client";

import { useEffect, useRef, useState, useCallback } from "react";

export interface FaceAlert {
  timestamp: number;
  type: "face_not_detected" | "multiple_faces" | "looking_away";
  details: string;
}

interface UseFaceDetectionOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  detectionIntervalMs?: number;
}

interface UseFaceDetectionResult {
  alerts: FaceAlert[];
  currentStatus: string;
  faceCount: number;
  isLookingAway: boolean;
  isModelLoaded: boolean;
}

export function useFaceDetection({
  videoRef,
  enabled,
  detectionIntervalMs = 2000
}: UseFaceDetectionOptions): UseFaceDetectionResult {
  const [alerts, setAlerts] = useState<FaceAlert[]>([]);
  const [currentStatus, setCurrentStatus] = useState("Initializing...");
  const [faceCount, setFaceCount] = useState(0);
  const [isLookingAway, setIsLookingAway] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);

  const faceApiRef = useRef<typeof import("@vladmandic/face-api") | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastAlertTypeRef = useRef<string | null>(null);
  const noFaceFramesRef = useRef(0);
  const lookAwayFramesRef = useRef(0);

  // Threshold: how many consecutive detection cycles before flagging
  const NO_FACE_THRESHOLD = 3; // 3 cycles × 2s = 6 seconds of no face
  const LOOK_AWAY_THRESHOLD = 3;

  const addAlert = useCallback((type: FaceAlert["type"], details: string) => {
    // Avoid spamming the same alert type repeatedly
    if (lastAlertTypeRef.current === type) return;
    lastAlertTypeRef.current = type;

    setAlerts((prev) => [...prev, { timestamp: Date.now(), type, details }]);

    // Reset after 10s so same alert can fire again later
    setTimeout(() => {
      if (lastAlertTypeRef.current === type) {
        lastAlertTypeRef.current = null;
      }
    }, 10000);
  }, []);

  // Load models
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function loadModels() {
      try {
        const faceapi = await import("@vladmandic/face-api");
        faceApiRef.current = faceapi;

        await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
        await faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models");

        if (!cancelled) {
          setIsModelLoaded(true);
          setCurrentStatus("Face detection active");
        }
      } catch (err) {
        console.error("Failed to load face detection models:", err);
        if (!cancelled) {
          setCurrentStatus("Model load failed");
        }
      }
    }

    loadModels();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Run detection loop
  useEffect(() => {
    if (!enabled || !isModelLoaded || !faceApiRef.current) return;

    const faceapi = faceApiRef.current;

    async function detect() {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      try {
        const detections = await faceapi
          .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.4 }))
          .withFaceLandmarks(true);

        const faces = detections.length;
        setFaceCount(faces);

        if (faces === 0) {
          noFaceFramesRef.current++;
          lookAwayFramesRef.current = 0;
          setIsLookingAway(false);

          if (noFaceFramesRef.current >= NO_FACE_THRESHOLD) {
            setCurrentStatus("No face detected");
            addAlert("face_not_detected", "Candidate's face not visible for extended period");
          } else {
            setCurrentStatus("Searching for face...");
          }
        } else if (faces > 1) {
          noFaceFramesRef.current = 0;
          lookAwayFramesRef.current = 0;
          setIsLookingAway(false);
          setCurrentStatus(`${faces} faces detected!`);
          addAlert("multiple_faces", `${faces} faces detected in frame`);
        } else {
          // Single face — check gaze direction via landmarks
          noFaceFramesRef.current = 0;
          const landmarks = detections[0].landmarks;
          const nose = landmarks.getNose();
          const jawline = landmarks.getJawOutline();

          // Simple gaze check: compare nose tip X position relative to jaw center
          // If nose is too far left or right relative to face center, they're looking away
          const jawLeft = jawline[0].x;
          const jawRight = jawline[jawline.length - 1].x;
          const faceWidth = jawRight - jawLeft;
          const faceCenter = (jawLeft + jawRight) / 2;
          const noseTip = nose[nose.length - 1].x;
          const offset = Math.abs(noseTip - faceCenter) / faceWidth;

          // Also check vertical: nose tip Y vs face bounding box
          const box = detections[0].detection.box;
          const noseY = nose[nose.length - 1].y;
          const verticalPosition = (noseY - box.y) / box.height;

          // Looking away if nose is significantly offset from center (>0.25)
          // or if looking too far down (>0.85)
          const lookingAway = offset > 0.25 || verticalPosition > 0.85;

          if (lookingAway) {
            lookAwayFramesRef.current++;
            setIsLookingAway(true);

            if (lookAwayFramesRef.current >= LOOK_AWAY_THRESHOLD) {
              setCurrentStatus("Looking away from screen");
              addAlert("looking_away", "Candidate appears to be looking away from the screen");
            } else {
              setCurrentStatus("Possible gaze shift");
            }
          } else {
            lookAwayFramesRef.current = 0;
            setIsLookingAway(false);
            setCurrentStatus("Face detected — attentive");
          }
        }
      } catch {
        // Detection can fail on some frames, just skip
      }
    }

    intervalRef.current = setInterval(detect, detectionIntervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, isModelLoaded, videoRef, detectionIntervalMs, addAlert]);

  return { alerts, currentStatus, faceCount, isLookingAway, isModelLoaded };
}
