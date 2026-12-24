import { CanvasTexture } from 'three';

/** Bright in the middle and nothing at the edge: for light on the ground and in the air. */
export function shineOf(strength: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [128, 128];
  const pen = canvas.getContext('2d')!;
  const shine = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  shine.addColorStop(0, `rgb(255 255 255 / ${strength})`);
  shine.addColorStop(1, 'rgb(255 255 255 / 0)');
  pen.fillStyle = shine;
  pen.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}
