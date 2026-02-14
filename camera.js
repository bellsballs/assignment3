class Camera {
  constructor(canvas) {
    this.fov = 60;
    this.eye = new Vector3([16, 2, 28]);   // start position (edit!)
    this.at  = new Vector3([16, 2, 27]);   // looking slightly forward
    this.up  = new Vector3([0, 1, 0]);

    this.viewMatrix = new Matrix4();
    this.projectionMatrix = new Matrix4();
    this.projectionMatrix.setPerspective(this.fov, canvas.width / canvas.height, 0.1, 1000);

    this.yaw = 0;     // degrees
    this.pitch = 0;   // degrees
    this.recomputeAtFromAngles();
  }

  updateView() {
    this.viewMatrix.setLookAt(
      this.eye.elements[0], this.eye.elements[1], this.eye.elements[2],
      this.at.elements[0],  this.at.elements[1],  this.at.elements[2],
      this.up.elements[0],  this.up.elements[1],  this.up.elements[2]
    );
  }

  // --- movement helpers ---
  moveForward(speed=0.25) {
    let f = new Vector3(); f.set(this.at); f.sub(this.eye); f.normalize(); f.mul(speed);
    this.eye.add(f); this.at.add(f);
  }

  moveBackwards(speed=0.25) {
    let b = new Vector3(); b.set(this.eye); b.sub(this.at); b.normalize(); b.mul(speed);
    this.eye.add(b); this.at.add(b);
  }

  moveLeft(speed=0.25) {
    let f = new Vector3(); f.set(this.at); f.sub(this.eye);
    let s = Vector3.cross(this.up, f); s.normalize(); s.mul(speed);
    this.eye.add(s); this.at.add(s);
  }

  moveRight(speed=0.25) {
    let f = new Vector3(); f.set(this.at); f.sub(this.eye);
    let s = Vector3.cross(f, this.up); s.normalize(); s.mul(speed);
    this.eye.add(s); this.at.add(s);
  }

  panLeft(alpha=3) { this.rotateYaw(+alpha); }
  panRight(alpha=3) { this.rotateYaw(-alpha); }

  rotateYaw(deltaDeg) {
    this.yaw += deltaDeg;
    this.recomputeAtFromAngles();
  }

  rotatePitch(deltaDeg) {
    this.pitch += deltaDeg;
    this.pitch = Math.max(-89, Math.min(89, this.pitch));
    this.recomputeAtFromAngles();
  }

  recomputeAtFromAngles() {
    const yawRad = this.yaw * Math.PI / 180;
    const pitchRad = this.pitch * Math.PI / 180;

    const fx = Math.sin(yawRad) * Math.cos(pitchRad);
    const fy = Math.sin(pitchRad);
    const fz = -Math.cos(yawRad) * Math.cos(pitchRad);

    const forward = new Vector3([fx, fy, fz]);
    const newAt = new Vector3(); newAt.set(this.eye); newAt.add(forward);
    this.at = newAt;
  }

  getForwardFlat() {
    let f = new Vector3(); f.set(this.at); f.sub(this.eye);
    f.elements[1] = 0;
    if (Math.abs(f.elements[0]) < 1e-6 && Math.abs(f.elements[2]) < 1e-6) {
      f = new Vector3([0,0,-1]);
    }
    f.normalize();
    return f;
  }
}
