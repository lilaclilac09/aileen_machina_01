import type { BlazeFaceModel } from '@tensorflow-models/blazeface';

// Coordinates are pixels in the mirrored square, for both the viewfinder and each raw shot.
export type Face = {
  x: number;
  y: number;
  eyeSpan: number;
  angle: number;
  noseX: number;
  noseY: number;
};

let detector: Promise<BlazeFaceModel | null> | undefined;

export function loadFaceDetector() {
  // TensorFlow BlazeFace v1, Apache 2.0, https://www.kaggle.com/models/tensorflow/blazeface
  detector ??= Promise.all([import('@tensorflow-models/blazeface'), import('@tensorflow/tfjs')])
    .then(async ([blaze, tf]) => {
      await tf.ready();
      return blaze.load({ modelUrl: '/tools/photoautomat/blazeface/model.json', maxFaces: 4, scoreThreshold: 0.8 });
    })
    .catch(() => {
      detector = undefined;
      return null;
    });
  return detector;
}

export async function detectFaces(model: BlazeFaceModel, input: ImageData | HTMLCanvasElement): Promise<Face[]> {
  // A missing detection clears the mask immediately, including when a sitter walks away.
  const predictions = await model.estimateFaces(input).catch(() => []);
  const faces: Face[] = [];
  for (const { landmarks } of predictions) {
    if (!Array.isArray(landmarks)) continue;
    const [[leftX, leftY], [rightX, rightY], [noseX, noseY]] = landmarks;
    const dx = rightX - leftX;
    const dy = rightY - leftY;
    const eyeSpan = Math.hypot(dx, dy);
    if (dx <= 0 || eyeSpan < input.width * 0.045) continue;
    faces.push({
      x: (leftX + rightX) / 2, y: (leftY + rightY) / 2,
      eyeSpan, angle: Math.atan2(dy, dx), noseX, noseY,
    });
  }
  return faces;
}

// Inverse-map only the four small discs around the eyes and lower cheeks. The
// displacement and its slope both go to zero at the rim so there is no seam.
export function shapeFaces({ data, width, height }: ImageData, faces: Face[]) {
  if (!faces.length) return;
  const source = data.slice();

  function warp(cx: number, cy: number, radius: number, zoom: number, shiftX: number, shiftY: number) {
    const right = Math.min(width - 1, Math.ceil(cx + radius));
    const bottom = Math.min(height - 1, Math.ceil(cy + radius));
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= bottom; y++) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= right; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const weight = 1 - (dx * dx + dy * dy) / (radius * radius);
        if (weight <= 0) continue;
        const sx = Math.max(0, Math.min(width - 1, x + (shiftX - zoom * dx) * weight * weight));
        const sy = Math.max(0, Math.min(height - 1, y + (shiftY - zoom * dy) * weight * weight));
        const u = Math.floor(sx);
        const v = Math.floor(sy);
        const fx = sx - u;
        const fy = sy - v;
        const topLeft = (v * width + u) * 4;
        const bottomLeft = v + 1 < height ? topLeft + width * 4 : topLeft;
        const step = u + 1 < width ? 4 : 0;
        const dest = (y * width + x) * 4;
        for (let c = 0; c < 3; c++) {
          const top = source[topLeft + c] * (1 - fx) + source[topLeft + step + c] * fx;
          const bottom = source[bottomLeft + c] * (1 - fx) + source[bottomLeft + step + c] * fx;
          data[dest + c] = top * (1 - fy) + bottom * fy;
        }
      }
    }
  }

  for (const { x, y, eyeSpan, angle } of faces) {
    const across = Math.cos(angle) * eyeSpan;
    const rise = Math.sin(angle) * eyeSpan;
    for (const side of [-1, 1]) {
      warp(x + side * across / 2, y + side * rise / 2, eyeSpan * 0.44, 0.29, 0, 0);
      warp(x + side * across * 0.95 - rise, y + side * rise * 0.95 + across,
        eyeSpan * 0.69, 0, side * across * 0.13, side * rise * 0.13);
    }
  }
}
