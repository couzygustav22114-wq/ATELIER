import type { CameraStatus } from "../types";

/**
 * Owns the webcam stream. The video element is never attached to the page and
 * frames never leave the browser: they are only passed to the local hand
 * tracker. Stopping releases the camera (the indicator light turns off).
 */
export class CameraManager {
  stream: MediaStream | null = null;
  readonly video: HTMLVideoElement;

  constructor() {
    this.video = document.createElement("video");
    this.video.playsInline = true;
    this.video.muted = true;
  }

  async start(): Promise<CameraStatus> {
    if (!window.isSecureContext) return "unavailable";
    if (!navigator.mediaDevices?.getUserMedia) return "unavailable";
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 }, facingMode: "user" },
      });
      this.video.srcObject = this.stream;
      await this.video.play();
      // If the OS or browser revokes the camera, report it.
      this.stream.getVideoTracks()[0]?.addEventListener("ended", () => this.onEnded?.());
      return "active";
    } catch (err) {
      this.stop();
      const name = (err as DOMException)?.name;
      if (name === "NotAllowedError" || name === "SecurityError") return "denied";
      if (name === "NotFoundError" || name === "OverconstrainedError") return "unavailable";
      return "error";
    }
  }

  onEnded?: () => void;

  get ready() {
    return !!this.stream && this.video.readyState >= 2;
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }
}
