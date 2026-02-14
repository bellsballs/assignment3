class CubeMesh {
  constructor(gl) {
    this.gl = gl;

   
    this.data = new Float32Array([
      // Front (z+)
      -0.5,-0.5, 0.5,  0,0,   0.5,-0.5, 0.5,  1,0,   0.5, 0.5, 0.5,  1,1,
      -0.5,-0.5, 0.5,  0,0,   0.5, 0.5, 0.5,  1,1,  -0.5, 0.5, 0.5,  0,1,
      // Back (z-)
      -0.5,-0.5,-0.5,  1,0,  -0.5, 0.5,-0.5,  1,1,   0.5, 0.5,-0.5,  0,1,
      -0.5,-0.5,-0.5,  1,0,   0.5, 0.5,-0.5,  0,1,   0.5,-0.5,-0.5,  0,0,
      // Left (x-)
      -0.5,-0.5,-0.5,  0,0,  -0.5,-0.5, 0.5,  1,0,  -0.5, 0.5, 0.5,  1,1,
      -0.5,-0.5,-0.5,  0,0,  -0.5, 0.5, 0.5,  1,1,  -0.5, 0.5,-0.5,  0,1,
      // Right (x+)
       0.5,-0.5,-0.5,  1,0,   0.5, 0.5, 0.5,  0,1,   0.5,-0.5, 0.5,  0,0,
       0.5,-0.5,-0.5,  1,0,   0.5, 0.5,-0.5,  1,1,   0.5, 0.5, 0.5,  0,1,
      // Top (y+)
      -0.5, 0.5,-0.5,  0,0,  -0.5, 0.5, 0.5,  0,1,   0.5, 0.5, 0.5,  1,1,
      -0.5, 0.5,-0.5,  0,0,   0.5, 0.5, 0.5,  1,1,   0.5, 0.5,-0.5,  1,0,
      // Bottom (y-)
      -0.5,-0.5,-0.5,  0,0,   0.5,-0.5, 0.5,  1,1,  -0.5,-0.5, 0.5,  0,1,
      -0.5,-0.5,-0.5,  0,0,   0.5,-0.5,-0.5,  1,0,   0.5,-0.5, 0.5,  1,1,
    ]);

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.STATIC_DRAW);
  }

  bind(programInfo) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

    const FSIZE = this.data.BYTES_PER_ELEMENT;

    gl.vertexAttribPointer(programInfo.a_Position, 3, gl.FLOAT, false, FSIZE * 5, 0);
    gl.enableVertexAttribArray(programInfo.a_Position);

    gl.vertexAttribPointer(programInfo.a_UV, 2, gl.FLOAT, false, FSIZE * 5, FSIZE * 3);
    gl.enableVertexAttribArray(programInfo.a_UV);
  }

  draw() {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 36);
  }
}
