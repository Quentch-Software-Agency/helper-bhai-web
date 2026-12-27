import { ApiError } from "./errors";
import { chatLimits } from "./types";

/** Shrinks a chosen photo to a JPEG no wider or taller than `max` pixels. */
export async function toJpeg(file: File, max = 1600): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new ApiError("bad_file");
  const image = await createImageBitmap(file).catch(() => {
    throw new ApiError("bad_file");
  });
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new ApiError("bad_file"))), "image/jpeg", 0.82),
  );
}

/** Whether a chosen file can go into a chat as a video; photos return false. */
export function isChatVideo(file: File) {
  if (file.type.startsWith("image/")) {
    if (file.size > chatLimits.imageBytes) throw new ApiError("file_too_big");
    return false;
  }
  if (!chatLimits.videoTypes.includes(file.type)) throw new ApiError("bad_media");
  if (file.size > chatLimits.videoBytes) throw new ApiError("file_too_big");
  return true;
}
