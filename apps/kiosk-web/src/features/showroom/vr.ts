/** True when this browser can show an immersive VR session (a headset is connected or built in). */
export async function vrSupported(): Promise<boolean> {
  try {
    return typeof navigator !== "undefined" && !!navigator.xr && (await navigator.xr.isSessionSupported("immersive-vr"));
  } catch {
    return false;
  }
}
