import { composeSheet } from './photoautomat';

export const stones = ['diamond', 'heart', 'star', 'amethyst', 'pearl'] as const;
export type Stone = (typeof stones)[number];
export type Gem = { stone: Stone; x: number; y: number; radius: number };
export type Design = { paper: HTMLCanvasElement; gems: Gem[] };

type Point = [number, number];
const outlines: Record<Exclude<Stone, 'pearl'>, Point[]> = {
  diamond: [[-1,-0.28], [-0.6,-0.84], [0,-0.84], [0.6,-0.84], [1,-0.28], [0,1]],
  heart: [[0,-0.54], [0.32,-0.85], [0.72,-0.82], [1,-0.52], [0.94,-0.03],
    [0,0.95], [-0.94,-0.03], [-1,-0.52], [-0.72,-0.82], [-0.32,-0.85]],
  star: Array.from({ length: 10 }, (_, i) => {
    const angle = i * Math.PI / 5;
    const radius = i % 2 ? 0.53 : 1;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  }),
  amethyst: [[-0.7,-0.66], [-0.44,-1], [0.44,-1], [0.7,-0.66], [0.7,0.66], [0.44,1], [-0.44,1], [-0.7,0.66]],
};
const colors = {
  diamond: ['#568ac2', '#e7fdff', '#86cffe', '#385290', '#ffffff', '#a5b6ff'],
  heart: ['#b90856', '#ff88cd', '#fff3fc', '#fe3285', '#900332', '#ff539c'],
  star: ['#e6951d', '#fffedc', '#ffd053', '#a05b19', '#fff59c', '#ffb62c'],
  amethyst: ['#62219b', '#d396ff', '#fbebff', '#ab61ee', '#541c78', '#8147dc'],
};

function polygon(ctx: CanvasRenderingContext2D, points: Point[], color: string) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawGem(ctx: CanvasRenderingContext2D, gem: Gem) {
  const { stone, radius } = gem;
  ctx.save();
  ctx.translate(gem.x, gem.y);
  ctx.scale(radius, radius);
  ctx.shadowColor = '#21082799';
  ctx.shadowOffsetY = radius * 0.1;
  ctx.shadowBlur = radius * 0.14;
  ctx.strokeStyle = '#fff7eb';
  ctx.lineWidth = 0.065;
  if (stone === 'pearl') {
    const pearl = ctx.createRadialGradient(-0.34, -0.4, 0, 0, 0, 1);
    ['#fff', '#fff6ed', '#f9dee6', '#a79db6', '#fffbe8'].forEach((c, i) => pearl.addColorStop(i / 4, c));
    ctx.fillStyle = pearl;
    ctx.beginPath();
    ctx.arc(0, 0, 0.94, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  } else {
    const outer = outlines[stone];
    const palette = colors[stone];
    polygon(ctx, outer, palette[0]);
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    const inner = outer.map<Point>(([x, y]) => [x * 0.52, y * 0.52 - 0.08]);
    outer.forEach((point, i) => {
      const next = (i + 1) % outer.length;
      polygon(ctx, [point, outer[next], inner[i]], palette[i % palette.length]);
      polygon(ctx, [inner[i], outer[next], inner[next]], palette[(i + 2) % palette.length]);
    });
    polygon(ctx, inner, palette[1]);
    polygon(ctx, [inner[0], inner[2], inner[inner.length - 1]], '#ffffff80');
  }
  ctx.shadowColor = 'transparent';
  ctx.translate(-0.46, -0.56);
  polygon(ctx, [[0,-0.45], [0.08,-0.08], [0.4,0], [0.08,0.08], [0,0.45], [-0.08,0.08], [-0.4,0], [-0.08,-0.08]], '#fff');
  ctx.restore();
}

// Keep unmarked paper for edits. The preview, PNG and opt-in moodboard share the same composite.
export function decorate({ paper, gems }: Design) {
  if (!gems.length) return paper;
  const sheet = document.createElement('canvas');
  sheet.width = paper.width;
  sheet.height = paper.height;
  const ctx = sheet.getContext('2d')!;
  ctx.drawImage(paper, 0, 0);
  for (const gem of gems) drawGem(ctx, gem);
  return sheet;
}

export function catSample(cat: HTMLImageElement): Design {
  const frames = [1, 1.65, 1.17, 1.36].map((zoom, index) => {
    const frame = document.createElement('canvas');
    frame.width = frame.height = 576;
    const ctx = frame.getContext('2d')!;
    const size = frame.width * zoom;
    ctx.filter = 'grayscale(1)';
    if (index % 2) {
      ctx.translate(frame.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(cat, (frame.width - size) / 2, (frame.height - size) * 0.28, size, size);
    return frame;
  });
  return {
    paper: composeSheet(frames, 'y2k'),
    gems: [
      { stone: 'heart', x: 95, y: 110, radius: 84 },
      { stone: 'pearl', x: 70, y: 234, radius: 36 },
      { stone: 'pearl', x: 59, y: 309, radius: 24 },
      { stone: 'diamond', x: 531, y: 547, radius: 90 },
      { stone: 'star', x: 425, y: 613, radius: 50 },
      { stone: 'amethyst', x: 72, y: 1157, radius: 62 },
      { stone: 'pearl', x: 144, y: 1202, radius: 32 },
      { stone: 'star', x: 537, y: 1305, radius: 84 },
      { stone: 'heart', x: 111, y: 1810, radius: 87 },
      { stone: 'diamond', x: 530, y: 2222, radius: 94 },
      { stone: 'pearl', x: 432, y: 2290, radius: 31 },
    ],
  };
}
