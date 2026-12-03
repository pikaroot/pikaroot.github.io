// The WebGL layer drawn over the stone while it releases an element that has a shader.
import water from './water';
import fire from './fire';
import shadowfire from './shadowfire';

// resolution relative to the stone canvas: flame is soft, so it can be drawn coarser
export const SHADERS = {
  water: {source: water, scale: 1},
  sun: {source: fire, scale: 0.7},
  shadow: {source: shadowfire, scale: 0.7},
};

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

const UNIFORMS = ['side', 'view', 'time', 'progress', 'fade', 'lift', 'night'];

/** Set up the layer on a canvas. Returns null where WebGL is not available. */
export function createLayer(canvas) {
  const gl = canvas.getContext('webgl', {premultipliedAlpha: true, antialias: false});
  if (!gl) return null;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  if (!vertex) return null;

  const programs = new Map();
  const build = (key) => {
    const fragment = compile(gl.FRAGMENT_SHADER, SHADERS[key].source);
    if (!fragment) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'corner');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return {program, uniform: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]))};
  };
  const get = (key) => {
    if (!programs.has(key)) programs.set(key, build(key));
    return programs.get(key);
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const clear = () => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  return {
    clear,
    /** whether this element can be drawn here (compiles its shader on first use) */
    ready: (key) => !!SHADERS[key] && !gl.isContextLost() && !!get(key),
    draw(key, source, values) {
      const {program, uniform} = get(key);
      const size = Math.round(source.width * SHADERS[key].scale);
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      gl.viewport(0, 0, size, size);
      clear();
      gl.useProgram(program);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1f(uniform.side, size);
      for (const [name, value] of Object.entries(values)) gl.uniform1f(uniform[name], value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
