import { FONT_SPECS, ICON_FILES } from "./data";
import { CUSTOM_ICON_URLS } from "./custom/registry";

export interface Assets {
  icons: Record<string, HTMLImageElement>;
  device: HTMLImageElement;
}

export type PreloadStep = (label: string, done: number, total: number) => void;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load asset: ${src}`));
    img.src = src;
  });
}

async function loadFont(family: string, url: string, weight: string): Promise<void> {
  const face = new FontFace(family, `url(${url})`, { weight, style: "normal" });
  await face.load();
  document.fonts.add(face);
}

export async function loadAssets(onStep?: PreloadStep): Promise<Assets> {
  const customIcons = Object.entries(CUSTOM_ICON_URLS);
  const total = FONT_SPECS.length + ICON_FILES.length + customIcons.length + 1;
  let done = 0;
  const step = (label: string) => {
    done += 1;
    onStep?.(label, done, total);
  };

  // Load fonts one by one so the boot log reports real progress.
  for (const font of FONT_SPECS) {
    await loadFont(font.family, font.url, font.weight);
    step(font.log);
  }

  const device = await loadImage("/assets/device.png");
  step("FLIPPER ONE RENDER / 1740 × 743");

  const icons: Record<string, HTMLImageElement> = {};
  const images = await Promise.all(
    ICON_FILES.map(async (file) => {
      const image = await loadImage(`/assets/icons/${file}`);
      step(`APP ICON / ${file.replace(/\.png$/, "").toUpperCase()}`);
      return [file, image] as const;
    }),
  );
  for (const [file, image] of images) icons[file] = image;

  // Icons from `/apps/<folder>/icon.png` are optional: a broken icon skips
  // only that icon and never blocks the demo from loading.
  const loadedCustom = await Promise.all(
    customIcons.map(async ([id, url]) => {
      const folder = id.replace(/^custom:/, "").toUpperCase();
      try {
        const image = await loadImage(url);
        step(`CUSTOM APP ICON / ${folder}`);
        return [id, image] as const;
      } catch (error) {
        console.warn(`[apps/${folder.toLowerCase()}] icon.png could not be loaded:`, error);
        step(`CUSTOM APP ICON SKIPPED / ${folder}`);
        return null;
      }
    }),
  );
  for (const entry of loadedCustom) {
    if (entry) icons[entry[0]] = entry[1];
  }

  return { icons, device };
}
