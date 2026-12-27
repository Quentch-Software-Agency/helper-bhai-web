"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/providers";
import { Button, Icon } from "@/components/ui";

/**
 * Takes a photo with the device camera, inside the page, so it has to be taken
 * now: there is no gallery to pick from.
 */
export function CameraCapture({ facing, file, onChange }: { facing: "user" | "environment"; file: File | null; onChange: (file: File | null) => void }) {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState<"cameraBlocked" | "cameraMissing" | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    // Leaving or hiding the page turns the camera off.
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function open() {
    setProblem(null);
    onChange(null);
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false });
      if (alive.current) setStream(next);
      else next.getTracks().forEach((track) => track.stop());
    } catch (error) {
      setProblem(error instanceof DOMException && error.name === "NotAllowedError" ? "cameraBlocked" : "cameraMissing");
    }
  }

  function take() {
    const source = video.current;
    if (!source?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    canvas.getContext("2d")!.drawImage(source, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      onChange(new File([blob], `camera-${Date.now()}.jpg`, { type: "image/jpeg" }));
      setStream(null);
    }, "image/jpeg", 0.85);
  }

  return (
    <div className="space-y-2">
      {stream && <video ref={video} autoPlay playsInline muted className={`w-full max-w-sm rounded-2xl bg-black ${facing === "user" ? "-scale-x-100" : ""}`} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!stream && file && preview && <img src={preview} alt="" className="w-full max-w-sm rounded-2xl border border-line" />}
      {stream ? (
        <Button small onClick={take}><Icon name="camera" />{t("takePhoto")}</Button>
      ) : (
        <Button small variant="secondary" onClick={open}><Icon name="camera" />{t(file ? "retakePhoto" : "openCamera")}</Button>
      )}
      {problem && <p role="alert" className="text-[13px] text-error">{t(problem)}</p>}
    </div>
  );
}
