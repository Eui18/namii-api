export const PRODUCTS_FOLDER = "namii/products";
export const COVERS_FOLDER = "namii/covers";

export type ImageFolder = typeof PRODUCTS_FOLDER | typeof COVERS_FOLDER;

const MANAGED_FOLDERS: readonly string[] = [PRODUCTS_FOLDER, COVERS_FOLDER];

export function extractCloudinaryPublicId(url: string, cloudName: string | null): string | null {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
    return null;
  }

  let segments: string[];

  try {
    segments = parsed.pathname
      .split("/")
      .filter((segment) => segment !== "")
      .map(decodeURIComponent);
  } catch {
    return null;
  }

  const [urlCloudName, resourceType, deliveryType, ...rest] = segments;

  if (cloudName !== null && urlCloudName !== cloudName) {
    return null;
  }

  if (resourceType !== "image" || deliveryType !== "upload" || rest.length < 3) {
    return null;
  }

  const folder = rest.slice(-3, -1).join("/");

  if (!MANAGED_FOLDERS.includes(folder)) {
    return null;
  }

  const fileName = rest[rest.length - 1];
  const dot = fileName.lastIndexOf(".");

  if (dot <= 0) {
    return null;
  }

  const name = fileName.slice(0, dot);

  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    return null;
  }

  return folder + "/" + name;
}