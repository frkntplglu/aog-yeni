import "server-only";
import path from "node:path";

export const productImageDirectory = () => process.env.PRODUCT_UPLOAD_DIR || path.join(process.cwd(), "storage", "product-images");
export const uploadedImageName = /^[a-f0-9]{32}\.webp$/;
export function uploadedImagePath(image: string) {
  const filename = image.replace(/^\/api\/urun-gorselleri\//, "");
  // Uploads live on runtime storage and must not be traced into the build output.
  return uploadedImageName.test(filename) ? path.join(/* turbopackIgnore: true */ productImageDirectory(), filename) : null;
}
