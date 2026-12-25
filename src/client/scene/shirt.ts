// Gives the shirt of the visitor another colour. The clothes and the hands share one picture, and
// only the shirt in it is blue.
import { Color, type MeshStandardMaterial } from 'three';

export function createShirt() {
  const shirt = { value: new Color('#92aecb') };
  return {
    wear: (colour: string): void => void shirt.value.set(colour),
    /** A material of its own, because the others on the street have the same one. */
    dye: (material: MeshStandardMaterial): MeshStandardMaterial => {
      const dyed = material.clone();
      dyed.onBeforeCompile = (shader) => {
        shader.uniforms.shirt = shirt;
        shader.fragmentShader = `uniform vec3 shirt;\n${shader.fragmentShader}`.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float cloth = smoothstep(0.06, 0.13, diffuseColor.b - diffuseColor.r);
          float fold = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.42;
          diffuseColor.rgb = mix(diffuseColor.rgb, shirt * fold, cloth);`,
        );
      };
      dyed.customProgramCacheKey = () => 'shirt';
      return dyed;
    },
  };
}
