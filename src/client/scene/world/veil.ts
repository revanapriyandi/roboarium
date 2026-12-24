// Clouds that lie in layers high above: threads of ice (cirrus), rows of small flakes (altocumulus),
// and a sheet that covers everything (altostratus, and nimbostratus in the rain).
import {
  BackSide,
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';

import { noise, SIZE } from './noise.ts';
import type { Weather } from './weather.ts';

/** How far the layers go in a second, as a share of the picture that repeats. */
const WIND = new Vector2(0.00042, 0.00017);

/** Large shapes in red, flakes in green, and small shapes in blue. */
function pictureOf(): DataTexture {
  const { large, flakes, small } = noise();
  const data = new Uint8Array(SIZE * SIZE * 4).fill(255);
  for (let i = 0; i < SIZE * SIZE; i++) {
    data[i * 4] = large[i]! * 255;
    data[i * 4 + 1] = (flakes[i]! * 0.8 + small[i]! * 0.2) * 255;
    data[i * 4 + 2] = small[i]! * 255;
  }
  const picture = new DataTexture(data, SIZE, SIZE);
  [picture.wrapS, picture.wrapT] = [RepeatWrapping, RepeatWrapping];
  [picture.minFilter, picture.magFilter] = [LinearMipmapLinearFilter, LinearFilter];
  picture.generateMipmaps = true;
  picture.needsUpdate = true;
  return picture;
}

const VERTEX = `
varying vec3 vWay;
void main() {
  vWay = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = `
uniform sampler2D map;
uniform vec2 drift;
uniform vec3 sun, lit, shade;
uniform float cirrus, flakes, sheet, flash;
varying vec3 vWay;
void main() {
  vec3 way = normalize(vWay);
  if (way.y < 0.01) discard;
  // A flat layer above, seen from below: everything gets smaller towards the horizon.
  vec2 at = way.xz / (way.y + 0.12);

  vec2 along = vec2(at.x * 0.92 + at.y * 0.38, at.y * 0.92 - at.x * 0.38);
  float thread = texture2D(map, along * vec2(0.035, 0.17) + drift * 1.5).r;
  thread *= 0.45 + 0.75 * texture2D(map, along * vec2(0.11, 0.6) + drift * 1.5).b;
  float thin = smoothstep(0.3, 0.78, thread) * cirrus * 0.8;

  float flake = texture2D(map, at * 0.21 + drift).g;
  float field = texture2D(map, at * 0.045 + drift * 0.8).b;
  float rows = smoothstep(0.38, 0.72, flake) * smoothstep(0.38, 0.62, field) * flakes * 0.9;

  vec2 here = at * 0.05 + drift * 0.7;
  float fine = texture2D(map, at * 0.17 + drift).b;
  float body = texture2D(map, here).r * 0.7 + fine * 0.3;
  float layer = smoothstep(0.86 - sheet * 0.95, 1.12 - sheet * 0.8, body) * min(sheet * 3.0, 1.0);

  // What rises towards the light is brighter than what lies behind it.
  vec2 towards = normalize(sun.xz + 0.0001) * 0.018;
  float rise = body - (texture2D(map, here + towards).r * 0.7 + fine * 0.3);
  float glow = pow(max(dot(way, sun), 0.0), 6.0) * (1.0 - sheet * 0.7);
  float bright = clamp(0.5 + rise * 2.6 + (fine - 0.5) * 0.55 + glow * 0.5, 0.0, 1.0);
  vec3 grey = mix(shade, lit, bright);
  vec3 white = mix(shade, lit, clamp(0.72 + flake * 0.3 + glow, 0.0, 1.0));

  float light = 1.0 - (1.0 - thin) * (1.0 - rows);
  gl_FragColor = vec4(mix(white, grey, layer), 1.0 - (1.0 - light) * (1.0 - layer * 0.97));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.82, 0.86, 1.0), flash * layer * bright * 0.6);
  gl_FragColor.a *= smoothstep(0.015, 0.16, way.y);
  #include <colorspace_fragment>
}`;

export function createVeil(radius: number) {
  const values = {
    map: { value: pictureOf() },
    drift: { value: new Vector2() },
    sun: { value: new Vector3(0, 1, 0) },
    lit: { value: new Color() },
    shade: { value: new Color() },
    cirrus: { value: 0 },
    flakes: { value: 0 },
    sheet: { value: 0 },
    flash: { value: 0 },
  };
  const mesh = new Mesh(
    new SphereGeometry(radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new ShaderMaterial({
      uniforms: values,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: BackSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  return {
    mesh,
    show: (weather: Weather, sun: Vector3, lit: Color, shade: Color): void => {
      values.cirrus.value = weather.cirrus;
      values.flakes.value = weather.flakes;
      values.sheet.value = weather.sheet;
      values.sun.value.copy(sun).normalize();
      values.lit.value.copy(lit);
      values.shade.value.copy(shade);
      mesh.visible = weather.cirrus + weather.flakes + weather.sheet > 0.01;
    },
    flash: (light: number): void => {
      values.flash.value = light;
    },
    /** The same for everybody at the same time, in seconds. */
    tick: (time: number): void => {
      values.drift.value.set((time * WIND.x) % 1, (time * WIND.y) % 1);
    },
  };
}
