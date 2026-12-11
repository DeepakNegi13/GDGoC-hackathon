// Plunging Minecraft character falling straight into the End Portal vortex along scroll progress,
// wearing the project's actual 64x64 developer skin (assets/me.png) via avatar.js,
// clipped cleanly at the swirling portal surface with purple portal rim illumination.
import * as THREE from 'three';
import { createAvatar } from '../../../engine/world/avatar.js';

export function createMinecraftCharacter(skinUrl = 'assets/me.png', { clipPlane = null } = {}) {
  const group = new THREE.Group();
  const av = createAvatar(skinUrl);

  // Switch character material to MeshStandardMaterial for crisp directional + purple under-lighting.
  const skinTex = av.material.map;
  const litMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    alphaTest: 0.5,
    roughness: 0.72,
    metalness: 0.06,
    emissive: new THREE.Color(0x1f0a38),
    emissiveIntensity: 0.25,
    clippingPlanes: clipPlane ? [clipPlane] : [],
  });

  av.root.traverse(obj => {
    if (obj.isMesh && obj.material === av.material) {
      obj.material = litMat;
    }
  });

  // Base avatar height scaled proportionally to the 3x3 End Portal.
  av.root.scale.setScalar(1.38);
  group.add(av.root);

  // Flailing plunge pose matching mascot.js's transition as character drops into the portal.
  const applyFallPose = (time, fallT) => {
    const flailSpeed = 13.5;
    av.body.position.y = 0;
    av.body.rotation.x = -0.22 + fallT * 0.28 + Math.sin(time * 3.1) * 0.05;
    av.body.rotation.z = Math.sin(time * 4.2) * 0.06;

    // Arms flung upward & waving rapidly while plummeting into the portal well.
    av.armL.rotation.set(-0.2 + Math.sin(time * flailSpeed) * 0.42, 0, 2.52 + Math.cos(time * 9.0) * 0.22);
    av.armR.rotation.set(-0.2 + Math.cos(time * flailSpeed) * 0.42, 0, -2.52 - Math.sin(time * 9.0) * 0.22);

    // Kicking legs in freefall before slipping beneath the cosmic portal plane.
    av.legR.rotation.set(-0.72 + Math.sin(time * 12.0) * 0.34, 0, -0.08);
    av.legL.rotation.set(0.32 - Math.sin(time * 12.0) * 0.34, 0, 0.08);
  };

  applyFallPose(0, 0);

  return {
    group,
    avatar: av,
    update(time, progress = 0) {
      // Handoff window: hidden while mascot.js jumps across #contact -> #void (progress <= 0.03),
      // then falls cleanly from mid-air directly DOWN through the portal vortex (0.03 -> 0.44),
      // hiding cleanly once submerged before "See you inside PeakHacks" emerges.
      if (progress <= 0.03 || progress >= 0.45) {
        group.visible = false;
        return;
      }
      group.visible = true;

      const fallT = Math.max(0, Math.min(1, (progress - 0.03) / 0.41));
      const eased = fallT * fallT * 0.45 + fallT * 0.55; // accelerating gravity pull into vortex
      applyFallPose(time, fallT);

      // Descend from y = 3.25 straight through portal surface (y = 0.73) down to -1.75 (clipped inside portal).
      group.position.set(0, 3.25 - eased * 5.0, 0.12 * (1 - fallT));
      group.rotation.y = Math.sin(time * 1.4) * 0.14 + fallT * 0.55;
      const pullScale = 1.38 * (1 - eased * 0.36);
      av.root.scale.setScalar(pullScale);
      litMat.emissiveIntensity = 0.22 + fallT * 0.55 + 0.1 * Math.sin(time * 4.0);
    },
    dispose() {
      av.material.dispose();
      litMat.dispose();
      skinTex.dispose();
    },
  };
}
