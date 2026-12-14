import * as THREE from "three";
import { damp } from "./util";

/**
 * The guide. A small drone with one big camera eye.
 *
 * In the hero it hovers by the tangle and watches the cursor, which gives the
 * page a character before any copy is read. Once you scroll it flies ahead of
 * the camera, turns to look at each case study, and lands on the pad at the
 * contact section, so wherever it is looking is where your attention should go.
 */
export class Drone {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private gimbal = new THREE.Group();
  private iris: THREE.Mesh;
  private lid: THREE.Mesh;
  private led: THREE.MeshStandardMaterial;
  private rotors: THREE.Object3D[] = [];
  private spin = 0;
  private yawQ = new THREE.Quaternion();
  private tmpM = new THREE.Matrix4();
  private tmpV = new THREE.Vector3();
  private tmpQ = new THREE.Quaternion();
  private lastPos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private tilt = new THREE.Vector2();
  private blinkAt = 2.5;
  readonly beam: THREE.Mesh;
  private beamMat: THREE.MeshBasicMaterial;

  constructor() {
    const cream = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.55, metalness: 0.05 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x1b2a55, roughness: 0.4, metalness: 0.25 });
    const blue = new THREE.MeshStandardMaterial({
      color: 0x2683c6,
      roughness: 0.3,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });

    // Hull: a soft puck with a navy canopy.
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 32), cream);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), navy);
    canopy.position.y = 0.09;
    canopy.scale.y = 0.7;
    this.body.add(hull, canopy);

    // Arms, guards and rotors.
    const armGeo = new THREE.BoxGeometry(1.62, 0.055, 0.1);
    for (const a of [Math.PI / 4, -Math.PI / 4]) {
      const arm = new THREE.Mesh(armGeo, navy);
      arm.rotation.y = a;
      this.body.add(arm);
    }
    const guardGeo = new THREE.TorusGeometry(0.33, 0.03, 10, 40);
    const bladeGeo = new THREE.BoxGeometry(0.58, 0.012, 0.07);
    const hubGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12);
    for (let k = 0; k < 4; k++) {
      const ang = Math.PI / 4 + (k * Math.PI) / 2;
      const x = Math.cos(ang) * 0.78;
      const z = Math.sin(ang) * 0.78;
      const guard = new THREE.Mesh(guardGeo, cream);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(x, 0.03, z);
      const hub = new THREE.Mesh(hubGeo, navy);
      hub.position.set(x, 0.04, z);
      const rotor = new THREE.Group();
      rotor.position.set(x, 0.09, z);
      const b1 = new THREE.Mesh(bladeGeo, blue);
      const b2 = new THREE.Mesh(bladeGeo, blue);
      b2.rotation.y = Math.PI / 2;
      rotor.add(b1, b2);
      this.rotors.push(rotor);
      this.body.add(guard, hub, rotor);
    }

    // The eye: a gimbal under the nose that turns independently of the body.
    this.gimbal.position.set(0, -0.16, 0.24);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), navy);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.018, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.4 }),
    );
    ring.position.z = 0.16;
    this.iris = new THREE.Mesh(
      new THREE.CircleGeometry(0.105, 32),
      new THREE.MeshStandardMaterial({ color: 0x2683c6, emissive: 0x2683c6, emissiveIntensity: 1.4 }),
    );
    this.iris.position.z = 0.185;
    const glint = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(0.035, 0.04, 0.19);
    this.lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.5 }),
    );
    this.lid.rotation.x = Math.PI / 2; // cap faces forward, over the iris
    this.lid.scale.set(1, 0.001, 1);
    this.gimbal.add(ball, ring, this.iris, glint, this.lid);
    this.body.add(this.gimbal);

    // Status light on the tail.
    this.led = new THREE.MeshStandardMaterial({ color: 0xfff379, emissive: 0xfff379, emissiveIntensity: 2 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), this.led);
    led.position.set(0, 0.06, -0.48);
    this.body.add(led);

    // A soft light cone from the eye: shows what it is looking at.
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0x8cc8ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beamGeo = new THREE.ConeGeometry(1, 1, 32, 1, true);
    beamGeo.translate(0, -0.5, 0);
    beamGeo.rotateX(-Math.PI / 2); // apex at origin, opening along +z
    this.beam = new THREE.Mesh(beamGeo, this.beamMat);
    this.beam.renderOrder = 3;

    this.group.add(this.body);
  }

  /**
   * @param target where the drone wants to be
   * @param face direction the hull should face (world)
   * @param lookAt what the eye looks at (world)
   * @param beam 0..1 strength of the light cone toward lookAt
   * @param rotorSpeed 0 when landed
   */
  update(
    dt: number,
    time: number,
    target: THREE.Vector3,
    face: THREE.Vector3,
    lookAt: THREE.Vector3,
    beam: number,
    rotorSpeed: number,
    follow = 3.2,
  ): void {
    const g = this.group;
    const bob = Math.sin(time * 2.1) * 0.05 * rotorSpeed;
    g.position.x = damp(g.position.x, target.x, follow, dt);
    g.position.y = damp(g.position.y, target.y + bob, follow, dt);
    g.position.z = damp(g.position.z, target.z, follow, dt);

    // Velocity drives a bank, like a real quad leaning into its motion.
    if (dt > 0) {
      this.tmpV.copy(g.position).sub(this.lastPos).divideScalar(dt);
      this.vel.lerp(this.tmpV, Math.min(1, dt * 6));
    }
    this.lastPos.copy(g.position);

    // Yaw toward the facing direction (flattened).
    const fx = face.x;
    const fz = face.z;
    if (fx * fx + fz * fz > 1e-6) {
      const yaw = Math.atan2(fx, fz);
      this.tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
      this.yawQ.slerp(this.tmpQ, 1 - Math.exp(-4 * dt));
    }
    // Bank: convert world velocity into the hull's frame.
    const inv = this.tmpQ.copy(this.yawQ).invert();
    const local = this.tmpV.copy(this.vel).applyQuaternion(inv);
    this.tilt.x = damp(this.tilt.x, Math.max(-0.45, Math.min(0.45, local.z * 0.09)), 5, dt);
    this.tilt.y = damp(this.tilt.y, Math.max(-0.45, Math.min(0.45, -local.x * 0.09)), 5, dt);
    g.quaternion.copy(this.yawQ);
    this.body.rotation.set(this.tilt.x, 0, this.tilt.y);

    // Eye: aim the gimbal at lookAt, expressed in the body's frame.
    this.body.updateWorldMatrix(true, false);
    const gpos = this.gimbal.getWorldPosition(this.tmpV);
    this.tmpM.lookAt(lookAt, gpos, THREE.Object3D.DEFAULT_UP);
    const want = new THREE.Quaternion().setFromRotationMatrix(this.tmpM);
    const parentQ = this.body.getWorldQuaternion(new THREE.Quaternion()).invert();
    want.premultiply(parentQ);
    this.gimbal.quaternion.slerp(want, 1 - Math.exp(-9 * dt));

    // Blink every few seconds: the lid sweeps down over the eye.
    let lid = 0;
    const tb = time - this.blinkAt;
    if (tb > 0) {
      lid = tb < 0.09 ? tb / 0.09 : tb < 0.18 ? 1 - (tb - 0.09) / 0.09 : 0;
      if (tb > 0.18) this.blinkAt = time + 2.5 + Math.random() * 3.5;
    }
    this.lid.scale.y = Math.max(0.001, lid);
    this.lid.visible = lid > 0.01;

    // Rotors and status light.
    this.spin += dt * (4 + 40 * rotorSpeed);
    this.rotors.forEach((r, k) => (r.rotation.y = this.spin * (k % 2 ? 1 : -1)));
    this.led.emissiveIntensity = 0.6 + (Math.sin(time * 5) > 0.6 ? 2.2 : 0);

    // Beam from the eye to the subject.
    this.beamMat.opacity = damp(this.beamMat.opacity, 0.05 * beam, 4, dt);
    this.beam.visible = this.beamMat.opacity > 0.004;
    if (this.beam.visible) {
      const from = this.gimbal.getWorldPosition(new THREE.Vector3());
      const dist = from.distanceTo(lookAt);
      this.beam.position.copy(from);
      this.beam.lookAt(lookAt);
      this.beam.scale.set(dist * 0.2, dist * 0.2, dist);
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      }
    });
    this.beam.geometry.dispose();
    this.beamMat.dispose();
  }
}
