import * as THREE from 'three';

/** UV of the white atlas cell: models made in code sample it and use vertex colours. */
export const WHITE_UV: [number, number] = [2.5 / 3, 0.75];

let atlas: THREE.Texture;
export let uber: THREE.MeshStandardMaterial;
export let charMat: THREE.MeshStandardMaterial;
export let glassMat: THREE.MeshStandardMaterial;

/** Soft rim light: gives the "toy" look without any post-processing cost. */
function rim(mat: THREE.MeshStandardMaterial, strength: number, color = 0xfff0dc) {
  const c = new THREE.Color(color);
  mat.onBeforeCompile = s => {
    s.uniforms.rimColor = { value: c }; s.uniforms.rimPow = { value: strength };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor; uniform float rimPow;')
      .replace('#include <opaque_fragment>', `
        float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
        outgoingLight += rimColor * diffuseColor.rgb * rimF * rimPow * (0.45 + 0.55 * max(normal.y, 0.0));
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'rim' + strength;
}

export function initMaterials(tex: THREE.Texture) {
  atlas = tex; atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.generateMipmaps = false;
  atlas.minFilter = THREE.LinearFilter; atlas.magFilter = THREE.LinearFilter;
  uber = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.68, metalness: 0 });
  rim(uber, 0.35);
  charMat = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.78, metalness: 0 });
  rim(charMat, 0.9);
  glassMat = new THREE.MeshStandardMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0, depthWrite: false });
}
