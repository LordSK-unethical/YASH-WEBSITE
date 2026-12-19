/*!
 * Splash cursor for Cartel FX: WebGL fluid simulation that follows the mouse/touch.
 * Based on the technique behind reactbits.dev/animations/splash-cursor
 * (Pavel Dobryakov's WebGL fluid simulation), re-tuned to the black + gold theme.
 * Self-contained: injects its own fixed canvas behind the page content. No libraries.
 *
 * Usage: <script src="splash-cursor.js" defer></script>
 */
(function () {
  'use strict';

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var coarse = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------- Settings (same names as the reactbits panel; tweak here) ---------- */
  var SETTINGS = {
    preset: 'Classic',
    quality: 'high',     // 'low' | 'medium' | 'high'
    color: '#EAB308',    // single colour
    rainbow: false,      // true = cycle through hues instead of the single colour
    colorSpeed: 4,       // only used when rainbow is on
    intensity: 1,     // brightness of the splash
    size: 0.02,           // splat radius
    force: 0,            // extra push on top of the base force (0 = base)
    swirl: 0,           // vorticity / curl
    trail: 0.0002,          // 0 = very short trail, 1 = long trail
    momentum: 5,         // how long the flow keeps moving
    shading: true,       // light/shadow on the fluid surface
    glow: 1,          // soft halo around the fluid
    clickSplat: true,    // burst on click / tap
    intro: false,        // (no intro animation in this build)
    contained: false     // false = covers the whole page
  };

  var Q = { low: [64, 512, 10], medium: [96, 768, 16], high: [128, 1024, 20] }[SETTINGS.quality] || [128, 1024, 20];

  /* ---------- Derived simulation config ---------- */
  var CONFIG = {
    SIM_RESOLUTION: coarse ? Math.min(Q[0], 80) : Q[0],
    DYE_RESOLUTION: coarse ? Math.min(Q[1], 512) : Q[1],
    DENSITY_DISSIPATION: 1 + (1 - SETTINGS.trail) * 4,      // trail 0.2 -> 4.2
    VELOCITY_DISSIPATION: Math.max(0.2, 4 - SETTINGS.momentum * 0.6), // momentum 5 -> 1.0
    PRESSURE: 0.1,
    PRESSURE_ITERATIONS: coarse ? Math.min(Q[2], 12) : Q[2],
    CURL: SETTINGS.swirl,
    SPLAT_RADIUS: SETTINGS.size,
    SPLAT_FORCE: 6000 * (1 + SETTINGS.force / 10),
    COLOR_SCALE: 0.3 * SETTINGS.intensity,
    SHADING: SETTINGS.shading ? 1 : 0,
    GLOW: SETTINGS.glow,
    IDLE_STOP_MS: 5000          // stop rendering this long after the last input
  };

  /* ---------- Canvas ---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'splash-cursor-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;left:0;top:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;background:transparent';
  document.body.insertBefore(canvas, document.body.firstChild);

  /* ---------- GL context + formats ---------- */
  var params = { alpha: true, premultipliedAlpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false };
  var gl = canvas.getContext('webgl2', params);
  var isWebGL2 = !!gl;
  if (!isWebGL2) gl = canvas.getContext('webgl', params) || canvas.getContext('experimental-webgl', params);
  if (!gl) { canvas.remove(); return; }

  var halfFloat, supportLinearFiltering;
  if (isWebGL2) {
    gl.getExtension('EXT_color_buffer_float');
    supportLinearFiltering = true;
  } else {
    halfFloat = gl.getExtension('OES_texture_half_float');
    supportLinearFiltering = !!gl.getExtension('OES_texture_half_float_linear');
  }
  if (!isWebGL2 && !halfFloat) { canvas.remove(); return; }
  var HALF_FLOAT = isWebGL2 ? gl.HALF_FLOAT : halfFloat.HALF_FLOAT_OES;

  function supportRenderTextureFormat(internalFormat, format, type) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
    var fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);
    return ok;
  }

  function getSupportedFormat(internalFormat, format, type) {
    if (!supportRenderTextureFormat(internalFormat, format, type)) {
      if (isWebGL2) {
        if (internalFormat === gl.R16F) return getSupportedFormat(gl.RG16F, gl.RG, type);
        if (internalFormat === gl.RG16F) return getSupportedFormat(gl.RGBA16F, gl.RGBA, type);
      }
      return null;
    }
    return { internalFormat: internalFormat, format: format };
  }

  var formatRGBA, formatRG, formatR;
  if (isWebGL2) {
    formatRGBA = getSupportedFormat(gl.RGBA16F, gl.RGBA, HALF_FLOAT);
    formatRG = getSupportedFormat(gl.RG16F, gl.RG, HALF_FLOAT);
    formatR = getSupportedFormat(gl.R16F, gl.RED, HALF_FLOAT);
  } else {
    formatRGBA = getSupportedFormat(gl.RGBA, gl.RGBA, HALF_FLOAT);
    formatRG = formatRGBA;
    formatR = formatRGBA;
  }
  if (!formatRGBA || !formatRG || !formatR) { canvas.remove(); return; }

  /* ---------- Shaders ---------- */
  function compileShader(type, source, keywords) {
    if (keywords) {
      var kw = '';
      keywords.forEach(function (k) { kw += '#define ' + k + '\n'; });
      source = kw + source;
    }
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      if (window.console) console.warn(gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  function createProgram(vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aPosition');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (window.console) console.warn(gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  function getUniforms(program) {
    var u = {};
    var n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) {
      var name = gl.getActiveUniform(program, i).name;
      u[name] = gl.getUniformLocation(program, name);
    }
    return u;
  }

  function Program(vs, fsSource, keywords) {
    var fs = compileShader(gl.FRAGMENT_SHADER, fsSource, keywords);
    this.program = vs && fs ? createProgram(vs, fs) : null;
    this.uniforms = this.program ? getUniforms(this.program) : {};
  }
  Program.prototype.bind = function () { gl.useProgram(this.program); };

  /* highp where available: uniforms shared with the vertex shader (texelSize) must match its precision or the program fails to link */
  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\nprecision highp sampler2D;\n#else\nprecision mediump float;\nprecision mediump sampler2D;\n#endif\nvarying highp vec2 vUv;varying highp vec2 vL;varying highp vec2 vR;varying highp vec2 vT;varying highp vec2 vB;';

  var baseVertex = compileShader(gl.VERTEX_SHADER,
    'precision highp float;attribute vec2 aPosition;varying vec2 vUv;varying vec2 vL;varying vec2 vR;varying vec2 vT;varying vec2 vB;uniform vec2 texelSize;' +
    'void main(){vUv=aPosition*0.5+0.5;vL=vUv-vec2(texelSize.x,0.0);vR=vUv+vec2(texelSize.x,0.0);vT=vUv+vec2(0.0,texelSize.y);vB=vUv-vec2(0.0,texelSize.y);gl_Position=vec4(aPosition,0.0,1.0);}');

  var copyFS = HEAD + 'uniform sampler2D uTexture;void main(){gl_FragColor=texture2D(uTexture,vUv);}';

  var clearFS = HEAD + 'uniform sampler2D uTexture;uniform float value;void main(){gl_FragColor=value*texture2D(uTexture,vUv);}';

  /* Gold on black: premultiplied alpha so the splash composites cleanly over the page */
  var displayFS = HEAD +
    'uniform sampler2D uTexture;uniform vec2 texelSize;uniform float shading;uniform float glow;' +
    'void main(){' +
    'vec3 c=texture2D(uTexture,vUv).rgb;' +
    'if(shading>0.5){' +
    'vec3 lc=texture2D(uTexture,vL).rgb;vec3 rc=texture2D(uTexture,vR).rgb;vec3 tc=texture2D(uTexture,vT).rgb;vec3 bc=texture2D(uTexture,vB).rgb;' +
    'float dx=length(rc)-length(lc);float dy=length(tc)-length(bc);' +
    'vec3 n=normalize(vec3(dx,dy,length(texelSize)));' +
    'float diffuse=clamp(dot(n,vec3(0.0,0.0,1.0))+0.7,0.7,1.0);' +
    'c*=diffuse;}' +
    'if(glow>0.0){' +
    'vec3 g=vec3(0.0);vec2 o1=texelSize*6.0;vec2 o2=texelSize*15.0;' +
    'for(int i=0;i<8;i++){float a=float(i)*0.785398;vec2 d=vec2(cos(a),sin(a));g+=texture2D(uTexture,vUv+d*o1).rgb+texture2D(uTexture,vUv+d*o2).rgb;}' +
    'g/=16.0;c+=g*glow*2.0;}' +
    'c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c,a);}';

  var splatFS = HEAD +
    'uniform sampler2D uTarget;uniform float aspectRatio;uniform vec3 color;uniform vec2 point;uniform float radius;' +
    'void main(){vec2 p=vUv-point.xy;p.x*=aspectRatio;vec3 splat=exp(-dot(p,p)/radius)*color;vec3 base=texture2D(uTarget,vUv).xyz;gl_FragColor=vec4(base+splat,1.0);}';

  var advectionFS = HEAD +
    'uniform sampler2D uVelocity;uniform sampler2D uSource;uniform vec2 texelSize;uniform vec2 dyeTexelSize;uniform float dt;uniform float dissipation;' +
    'vec4 bilerp(sampler2D sam,vec2 uv,vec2 tsize){vec2 st=uv/tsize-0.5;vec2 iuv=floor(st);vec2 fuv=fract(st);' +
    'vec4 a=texture2D(sam,(iuv+vec2(0.5,0.5))*tsize);vec4 b=texture2D(sam,(iuv+vec2(1.5,0.5))*tsize);' +
    'vec4 c=texture2D(sam,(iuv+vec2(0.5,1.5))*tsize);vec4 d=texture2D(sam,(iuv+vec2(1.5,1.5))*tsize);' +
    'return mix(mix(a,b,fuv.x),mix(c,d,fuv.x),fuv.y);}' +
    'void main(){\n' +
    '#ifdef MANUAL_FILTERING\n' +
    'vec2 coord=vUv-dt*bilerp(uVelocity,vUv,texelSize).xy*texelSize;vec4 result=bilerp(uSource,coord,dyeTexelSize);\n' +
    '#else\n' +
    'vec2 coord=vUv-dt*texture2D(uVelocity,vUv).xy*texelSize;vec4 result=texture2D(uSource,coord);\n' +
    '#endif\n' +
    'float decay=1.0+dissipation*dt;gl_FragColor=result/decay;}';

  var divergenceFS = HEAD +
    'uniform sampler2D uVelocity;' +
    'void main(){float L=texture2D(uVelocity,vL).x;float R=texture2D(uVelocity,vR).x;float T=texture2D(uVelocity,vT).y;float B=texture2D(uVelocity,vB).y;' +
    'vec2 C=texture2D(uVelocity,vUv).xy;if(vL.x<0.0){L=-C.x;}if(vR.x>1.0){R=-C.x;}if(vT.y>1.0){T=-C.y;}if(vB.y<0.0){B=-C.y;}' +
    'gl_FragColor=vec4(0.5*(R-L+T-B),0.0,0.0,1.0);}';

  var curlFS = HEAD +
    'uniform sampler2D uVelocity;' +
    'void main(){float L=texture2D(uVelocity,vL).y;float R=texture2D(uVelocity,vR).y;float T=texture2D(uVelocity,vT).x;float B=texture2D(uVelocity,vB).x;' +
    'gl_FragColor=vec4(0.5*(R-L-T+B),0.0,0.0,1.0);}';

  var vorticityFS = HEAD +
    'uniform sampler2D uVelocity;uniform sampler2D uCurl;uniform float curl;uniform float dt;' +
    'void main(){float L=texture2D(uCurl,vL).x;float R=texture2D(uCurl,vR).x;float T=texture2D(uCurl,vT).x;float B=texture2D(uCurl,vB).x;float C=texture2D(uCurl,vUv).x;' +
    'vec2 force=0.5*vec2(abs(T)-abs(B),abs(R)-abs(L));force/=length(force)+0.0001;force*=curl*C;force.y*=-1.0;' +
    'vec2 vel=texture2D(uVelocity,vUv).xy;vel+=force*dt;vel=min(max(vel,-1000.0),1000.0);gl_FragColor=vec4(vel,0.0,1.0);}';

  var pressureFS = HEAD +
    'uniform sampler2D uPressure;uniform sampler2D uDivergence;' +
    'void main(){float L=texture2D(uPressure,vL).x;float R=texture2D(uPressure,vR).x;float T=texture2D(uPressure,vT).x;float B=texture2D(uPressure,vB).x;' +
    'float divergence=texture2D(uDivergence,vUv).x;float pressure=(L+R+B+T-divergence)*0.25;gl_FragColor=vec4(pressure,0.0,0.0,1.0);}';

  var gradientFS = HEAD +
    'uniform sampler2D uPressure;uniform sampler2D uVelocity;' +
    'void main(){float L=texture2D(uPressure,vL).x;float R=texture2D(uPressure,vR).x;float T=texture2D(uPressure,vT).x;float B=texture2D(uPressure,vB).x;' +
    'vec2 velocity=texture2D(uVelocity,vUv).xy;velocity.xy-=vec2(R-L,T-B);gl_FragColor=vec4(velocity,0.0,1.0);}';

  var copyProgram = new Program(baseVertex, copyFS);
  var clearProgram = new Program(baseVertex, clearFS);
  var displayProgram = new Program(baseVertex, displayFS);
  var splatProgram = new Program(baseVertex, splatFS);
  var advectionProgram = new Program(baseVertex, advectionFS, supportLinearFiltering ? null : ['MANUAL_FILTERING']);
  var divergenceProgram = new Program(baseVertex, divergenceFS);
  var curlProgram = new Program(baseVertex, curlFS);
  var vorticityProgram = new Program(baseVertex, vorticityFS);
  var pressureProgram = new Program(baseVertex, pressureFS);
  var gradientProgram = new Program(baseVertex, gradientFS);

  var all = [copyProgram, clearProgram, displayProgram, splatProgram, advectionProgram, divergenceProgram, curlProgram, vorticityProgram, pressureProgram, gradientProgram];
  for (var i = 0; i < all.length; i++) {
    if (!all[i].program) {
      if (window.console) console.warn('[splash-cursor] shader program ' + i + ' failed to build; effect disabled');
      canvas.remove(); return;
    }
  }

  /* ---------- Fullscreen triangle ---------- */
  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function blit(target) {
    if (target) {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- Framebuffers ---------- */
  function createFBO(w, h, internalFormat, format, type, param) {
    gl.activeTexture(gl.TEXTURE0);
    var texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
    var fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture: texture, fbo: fbo, width: w, height: h,
      texelSizeX: 1 / w, texelSizeY: 1 / h,
      attach: function (id) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      }
    };
  }

  function createDoubleFBO(w, h, internalFormat, format, type, param) {
    var a = createFBO(w, h, internalFormat, format, type, param);
    var b = createFBO(w, h, internalFormat, format, type, param);
    return {
      width: w, height: h, texelSizeX: a.texelSizeX, texelSizeY: a.texelSizeY,
      read: a, write: b,
      swap: function () { var t = this.read; this.read = this.write; this.write = t; }
    };
  }

  function resizeFBO(target, w, h, internalFormat, format, type, param) {
    var next = createFBO(w, h, internalFormat, format, type, param);
    copyProgram.bind();
    gl.uniform2f(copyProgram.uniforms.texelSize, target.texelSizeX, target.texelSizeY);
    gl.uniform1i(copyProgram.uniforms.uTexture, target.attach(0));
    blit(next);
    return next;
  }

  function resizeDoubleFBO(target, w, h, internalFormat, format, type, param) {
    if (target.width === w && target.height === h) return target;
    target.read = resizeFBO(target.read, w, h, internalFormat, format, type, param);
    target.write = createFBO(w, h, internalFormat, format, type, param);
    target.width = w; target.height = h;
    target.texelSizeX = 1 / w; target.texelSizeY = 1 / h;
    return target;
  }

  var dye, velocity, divergence, curl, pressure;

  function getResolution(resolution) {
    var aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
    if (aspect < 1) aspect = 1 / aspect;
    var min = Math.round(resolution);
    var max = Math.round(resolution * aspect);
    return gl.drawingBufferWidth > gl.drawingBufferHeight ? { width: max, height: min } : { width: min, height: max };
  }

  function initFramebuffers() {
    var simRes = getResolution(CONFIG.SIM_RESOLUTION);
    var dyeRes = getResolution(CONFIG.DYE_RESOLUTION);
    var filtering = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
    gl.disable(gl.BLEND);

    dye = dye
      ? resizeDoubleFBO(dye, dyeRes.width, dyeRes.height, formatRGBA.internalFormat, formatRGBA.format, HALF_FLOAT, filtering)
      : createDoubleFBO(dyeRes.width, dyeRes.height, formatRGBA.internalFormat, formatRGBA.format, HALF_FLOAT, filtering);
    velocity = velocity
      ? resizeDoubleFBO(velocity, simRes.width, simRes.height, formatRG.internalFormat, formatRG.format, HALF_FLOAT, filtering)
      : createDoubleFBO(simRes.width, simRes.height, formatRG.internalFormat, formatRG.format, HALF_FLOAT, filtering);
    divergence = createFBO(simRes.width, simRes.height, formatR.internalFormat, formatR.format, HALF_FLOAT, gl.NEAREST);
    curl = createFBO(simRes.width, simRes.height, formatR.internalFormat, formatR.format, HALF_FLOAT, gl.NEAREST);
    pressure = createDoubleFBO(simRes.width, simRes.height, formatR.internalFormat, formatR.format, HALF_FLOAT, gl.NEAREST);
  }

  function resizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1 : 1.5);
    var w = Math.max(2, Math.floor(window.innerWidth * dpr));
    var h = Math.max(2, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      return true;
    }
    return false;
  }

  /* ---------- Simulation step ---------- */
  function step(dt) {
    gl.disable(gl.BLEND);

    curlProgram.bind();
    gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl);

    vorticityProgram.bind();
    gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
    gl.uniform1f(vorticityProgram.uniforms.curl, CONFIG.CURL);
    gl.uniform1f(vorticityProgram.uniforms.dt, dt);
    blit(velocity.write);
    velocity.swap();

    divergenceProgram.bind();
    gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence);

    clearProgram.bind();
    gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
    gl.uniform1f(clearProgram.uniforms.value, CONFIG.PRESSURE);
    blit(pressure.write);
    pressure.swap();

    pressureProgram.bind();
    gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
    for (var i = 0; i < CONFIG.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    gradientProgram.bind();
    gl.uniform2f(gradientProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(gradientProgram.uniforms.uPressure, pressure.read.attach(0));
    gl.uniform1i(gradientProgram.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    advectionProgram.bind();
    gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    if (!supportLinearFiltering) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
    var velocityId = velocity.read.attach(0);
    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
    gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
    gl.uniform1f(advectionProgram.uniforms.dt, dt);
    gl.uniform1f(advectionProgram.uniforms.dissipation, CONFIG.VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    if (!supportLinearFiltering) gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
    gl.uniform1f(advectionProgram.uniforms.dissipation, CONFIG.DENSITY_DISSIPATION);
    blit(dye.write);
    dye.swap();
  }

  function render() {
    gl.disable(gl.BLEND);
    displayProgram.bind();
    gl.uniform2f(displayProgram.uniforms.texelSize, dye.texelSizeX, dye.texelSizeY);
    gl.uniform1f(displayProgram.uniforms.shading, CONFIG.SHADING);
    gl.uniform1f(displayProgram.uniforms.glow, CONFIG.GLOW);
    gl.uniform1i(displayProgram.uniforms.uTexture, dye.read.attach(0));
    blit(null);
  }

  /* ---------- Splats ---------- */
  function correctRadius(radius) {
    var aspect = canvas.width / canvas.height;
    return aspect > 1 ? radius * aspect : radius;
  }

  function splat(x, y, dx, dy, color) {
    splatProgram.bind();
    gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(splatProgram.uniforms.aspectRatio, canvas.width / canvas.height);
    gl.uniform2f(splatProgram.uniforms.point, x, y);
    gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0);
    gl.uniform1f(splatProgram.uniforms.radius, correctRadius(CONFIG.SPLAT_RADIUS / 100));
    blit(velocity.write);
    velocity.swap();

    gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
    gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
    blit(dye.write);
    dye.swap();
  }

  /* Gold palette: hue held in the amber/gold band, from deep gold to pale champagne */
  function hsvToRgb(h, s, v) {
    var i = Math.floor(h * 6), f = h * 6 - i;
    var p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    var r, g, b;
    switch (i % 6) {
      case 0: r = v; g = t; b = p; break;
      case 1: r = q; g = v; b = p; break;
      case 2: r = p; g = v; b = t; break;
      case 3: r = p; g = q; b = v; break;
      case 4: r = t; g = p; b = v; break;
      default: r = v; g = p; b = q;
    }
    return { r: r, g: g, b: b };
  }

  function hexToRgb(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex) || [0, 'ea', 'b3', '08'];
    return { r: parseInt(m[1], 16) / 255, g: parseInt(m[2], 16) / 255, b: parseInt(m[3], 16) / 255 };
  }
  var BASE_COLOR = hexToRgb(SETTINGS.color);

  /* Single colour from the settings; with rainbow on, hue cycles at colorSpeed */
  function goldColor() {
    var c;
    if (SETTINGS.rainbow) {
      var h = ((performance.now() / 1000) * SETTINGS.colorSpeed * 0.1) % 1;
      c = hsvToRgb(h, 1, 1);
    } else {
      c = { r: BASE_COLOR.r, g: BASE_COLOR.g, b: BASE_COLOR.b };
    }
    c.r *= CONFIG.COLOR_SCALE; c.g *= CONFIG.COLOR_SCALE; c.b *= CONFIG.COLOR_SCALE;
    return c;
  }

  /* ---------- Input ---------- */
  var pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false, color: goldColor(), seen: false };
  var running = false, lastInput = 0, lastTime = 0, raf = 0, visible = !document.hidden;

  function scaleDeltaX(d) { var a = canvas.width / canvas.height; return a < 1 ? d * a : d; }
  function scaleDeltaY(d) { var a = canvas.width / canvas.height; return a > 1 ? d / a : d; }

  function updatePointer(cx, cy) {
    var x = cx / window.innerWidth;
    var y = 1 - cy / window.innerHeight;
    if (!pointer.seen) { pointer.x = x; pointer.y = y; pointer.seen = true; }
    pointer.dx = scaleDeltaX(x - pointer.x);
    pointer.dy = scaleDeltaY(y - pointer.y);
    pointer.x = x; pointer.y = y;
    pointer.moved = Math.abs(pointer.dx) > 0 || Math.abs(pointer.dy) > 0;
    if (pointer.moved) pointer.color = goldColor();
    wake();
  }

  function clickSplat(cx, cy) {
    if (!SETTINGS.clickSplat) return;
    var c = goldColor();
    c.r *= 8; c.g *= 8; c.b *= 8;
    splat(cx / window.innerWidth, 1 - cy / window.innerHeight, 10 * (Math.random() - 0.5), 30 * (Math.random() - 0.5), c);
    wake();
  }

  window.addEventListener('mousemove', function (e) { updatePointer(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('mousedown', function (e) { updatePointer(e.clientX, e.clientY); clickSplat(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchstart', function (e) {
    var t = e.targetTouches[0];
    pointer.seen = false;
    updatePointer(t.clientX, t.clientY);
    clickSplat(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    var t = e.targetTouches[0];
    updatePointer(t.clientX, t.clientY);
  }, { passive: true });

  /* ---------- Loop (sleeps when idle to save battery) ---------- */
  function frame(now) {
    raf = 0;
    if (!visible) { running = false; return; }
    var dt = Math.min((now - lastTime) / 1000, 0.016666);
    lastTime = now;
    if (resizeCanvas()) initFramebuffers();

    if (pointer.moved) {
      pointer.moved = false;
      splat(pointer.x, pointer.y, pointer.dx * CONFIG.SPLAT_FORCE, pointer.dy * CONFIG.SPLAT_FORCE, pointer.color);
    }
    step(dt);
    render();

    if (now - lastInput > CONFIG.IDLE_STOP_MS) {
      /* let the dye fade out fully, then stop drawing */
      gl.clearColor(0, 0, 0, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    lastInput = performance.now();
    if (running || !visible) return;
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden;
    if (!visible) { if (raf) cancelAnimationFrame(raf); raf = 0; running = false; }
  });

  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; if (raf) cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', function () { location.reload(); });

  resizeCanvas();
  initFramebuffers();
})();