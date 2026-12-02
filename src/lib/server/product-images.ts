import "server-only";
import path from "node:path";

export const productImageDirectory = () => process.env.PRODUCT_UPLOAD_DIR || path.join(process.cwd(), "storage", "product-images");
export const uploadedImageName = /^[a-f0-9]{32}\.webp$/;
export function uploadedImagePath(image: string) {
  const filename = image.replace(/^\/api\/urun-gorselleri\//, "");
  return uploadedImageName.test(filename) ? path.join(productImageDirectory(), filename) : null;
}
