/* Northline's scenery is built in metres, in the same world as the skier.
   Geometry is rebased every 24 m so long descents keep their visual precision. */
(function (global) {
  'use strict';

  const FAR = 490;
  const NEAR = 0.12;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const terrain = () => global.SkiPhysics;
  const hash = n => { const x = Math.sin(n * 17.37 + 3.91) * 8192.163; return x - Math.floor(x); };
  const modulo = (n, d) => (n % d + d) % d;

  function markerArt() {
    const image = document.createElement('canvas');
    image.width = 20;
    image.height = 240;
    const ctx = image.getContext('2d');
    ctx.fillStyle = '#323e48';
    ctx.fillRect(8, 8, 4, 232);
    ctx.fillStyle = '#ff6a28';
    ctx.fillRect(5, 2, 10, 69);
    ctx.fillStyle = '#ffbd86';
    ctx.fillRect(5, 3, 2, 66);
    ctx.fillStyle = '#f0f1ea';
    ctx.fillRect(5, 44, 10, 9);
    ctx.fillRect(8, 83, 4, 130);
    return image;
  }

  function cameraFor(run, width, height) {
    const ground = terrain();
    const grade = (ground.heightAt(run.x, run.z + 12, run.seed)
      - ground.heightAt(run.x, run.z - 6, run.seed)) / 18;
    const pitch = Math.atan(-0.225 + (clamp(grade, -0.55, 0.17) + 0.225) * 0.42) - 0.012;
    const yaw = run.steering * 0.20;
    const roll = run.steering * 0.045;
    const fov = width < height ? 1.22 : 1.06;
    return {
      x: run.x, y: run.y + 1.64, z: run.z,
      cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch),
      cr: Math.cos(roll), sr: Math.sin(roll), f: 1 / Math.tan(fov / 2), width, height
    };
  }

  const xSamples = [-970, -420, -190, -125, -96, -75, -61];
  for (let x = -54; x <= 54; x += 3) xSamples.push(x);
  xSamples.push(61, 75, 96, 125, 190, 420, 970);
  const zSamples = [];
  for (let z = -28; z <= FAR + 24; z += z < 45 ? 2 : z < 155 ? 3.5 : 7) zSamples.push(z);

  function buildWorld(originZ, seed) {
    const ski = terrain();
    const originY = ski.heightAt(0, originZ, seed);
    const rows = zSamples.map(dz => {
      const z = originZ + dz;
      const center = ski.trailCenter(z, seed);
      return xSamples.map(offset => {
        const x = center + offset;
        return { x, y: ski.heightAt(x, z, seed) - originY, z: dz, offset };
      });
    });
    const objects = ski.obstaclesBetween(originZ - 18, originZ + FAR, seed).map(o => ({...o}));
    // A second belt of forest gives the valley depth beyond the skiable edges.
    for (let z = Math.floor((originZ - 18) / 8) * 8; z < originZ + FAR; z += 8) {
      const index = z / 8;
      for (const side of [-1, 1]) {
        for (let tier = 0; tier < 3; tier++) {
          const key = index * 13 + tier * 517 + side * 57 + seed % 1291;
          if(hash(key+5)<.35) continue;
          const treeZ = z + hash(key + 7) * 9;
          objects.push({type: 'pine', size: 7 + 6 * hash(key + 12), z: treeZ,
            x: ski.trailCenter(treeZ, seed) + side * (55 + tier * 28 + hash(key) * 25), variant: key});
        }
      }
    }
    for (let n = Math.floor((originZ - 16) / 34); n * 34 < originZ + FAR; n++) {
      for (const side of [-1, 1]) {
        const z = 22 + n * 34 + (side === 1 ? 6 : 0);
        objects.push({ type: 'marker', size: 1.85, x: ski.trailCenter(z, seed) + side * 15.8, z, variant: 0 });
      }
    }
    for (const o of objects) {
      o.y = ski.heightAt(o.x, o.z, seed) - originY;
      o.flip = hash(o.z + o.x) > 0.5;
      o.variant = modulo(Math.floor(o.variant || 0), o.type === 'pine' ? 5 : 3);
    }
    return {originZ, originY, seed, rows, objects};
  }

  const cameraShader = `
    uniform vec3 eye;
    uniform vec2 yaw, pitch, roll, lens;
    varying float viewDepth;
    vec4 projectWorld(vec3 p) {
      vec3 d = p - eye;
      float x = yaw.x*d.x - yaw.y*d.z;
      float ahead = yaw.y*d.x + yaw.x*d.z;
      float y = pitch.x*d.y - pitch.y*ahead;
      float z = pitch.y*d.y + pitch.x*ahead;
      viewDepth = z;
      return vec4((roll.x*x + roll.y*y)*lens.x, (roll.x*y - roll.y*x)*lens.y,
        1.000436*z - 0.240052, z);
    }`;
  const snowVertex = `
    attribute vec3 point;
    attribute vec2 gradient;
    attribute float trailX;
    varying vec3 world;
    varying vec2 slope;
    varying float offset;
    ` + cameraShader + `
    void main() {
      world = point; slope = gradient; offset = trailX;
      gl_Position = projectWorld(point);
    }`;
  const snowFragment = `
    precision highp float;
    varying vec3 world;
    varying vec2 slope;
    varying float offset, viewDepth;
    uniform vec4 phase;
    float randomValue(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))) * 4375.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 s = f*f*(3.0-2.0*f);
      return mix(mix(randomValue(i),randomValue(i+vec2(1,0)),s.x),
        mix(randomValue(i+vec2(0,1)),randomValue(i+1.0),s.x),s.y);
    }
    void main() {
      float z = world.z, x = world.x;
      float bank = smoothstep(14.0, 23.0, abs(offset));
      float grade = dot(normalize(vec3(-slope.x,1.0,-slope.y)),normalize(vec3(-.67,.54,-.51)));
      float light = clamp(.68 + (grade-.418)*1.87,0.0,1.0);
      vec3 snow = mix(vec3(.651,.763,.874),vec3(1.0,.992,.961),light);
      // Grooming ridges and the twin grooves left by three earlier skiers.
      float piste = 1.0 - bank;
      float wave = .67*sin(z*.032+phase.x) + .48*sin(z*.085+phase.y);
      float fine = 1.0 - smoothstep(7.0,42.0,viewDepth);
      float lateral = (offset+wave*.035)*84.0;
      float groom = .5+.5*cos(lateral);
      float ridgeDetail = fine;
      #ifdef FILTER_TERRAIN
        ridgeDetail *= 1.0-smoothstep(.8,3.0,fwidth(lateral));
      #endif
      float grain = noise(vec2(x*13.0,mod(z+phase.z,512.0)*19.0));
      float scuff = noise(vec2(x*1.8,mod(z+phase.z,512.0)*.7));
      float sweep = sin(z*.085+phase.y+x*.31 + 1.6*sin(x*.64+z*.032+phase.x));
      float snowZ = mod(z+phase.z,512.0);
      float ripples = noise(vec2(x*.86+snowZ*.19,snowZ*.135));
      float drift = (.5+.5*sweep)*(.38-ripples);
      snow += (grain-.46)*.034*fine + (scuff-.5)*.043*(1.0-smoothstep(18.0,70.0,viewDepth));
      snow += (.38-groom*groom)*.052*piste*ridgeDetail;
      snow += drift * (.064+.078*bank) * (1.0-smoothstep(65.0,190.0,viewDepth));
      for (int i=0; i<3; i++) {
        float lane = float(i)-1.0;
        float axis = lane*8.6 + sin(z*.032+phase.x+lane*2.9)*(2.6+lane*.4)
          + sin(z*.085+phase.y+lane*3.1)*.58;
        float dist = abs(abs(offset-axis)-.21);
        float groove = 1.0-smoothstep(.032,.11+min(viewDepth*.0018,.16),dist);
        snow -= vec3(.072,.063,.050)*groove*(1.0-smoothstep(16.0,99.0,viewDepth));
      }
      float dune = noise(vec2(x*.25,mod(z+phase.z,512.0)*.12));
      snow += bank * ((dune-.5)*.085-.025);
      float haze = smoothstep(110.0,485.0,viewDepth);
      gl_FragColor = vec4(mix(snow,vec3(.82,.885,.939),haze*.66), 1.0-smoothstep(425.0,488.0,viewDepth));
    }`;
  const propVertex = `
    attribute vec3 point;
    attribute vec2 texCoord;
    varying vec2 uv;
    ` + cameraShader + `
    void main() { uv=texCoord; gl_Position=projectWorld(point); }`;
  const propFragment = `
    precision mediump float;
    varying vec2 uv;
    varying float viewDepth;
    uniform sampler2D art;
    uniform float shadow;
    void main() {
      vec4 pixel=texture2D(art,uv);
      if(pixel.a < .14) discard;
      float fog=smoothstep(55.0,475.0,viewDepth);
      vec3 colour=mix(pixel.rgb/pixel.a,vec3(.72,.82,.90),fog*.83);
      float a=pixel.a*(1.0-smoothstep(425.0,481.0,viewDepth));
      if(shadow>.5) { colour=vec3(.32,.45,.60); a*=.26*(1.0-fog); }
      gl_FragColor=vec4(colour,a);
    }`;

  function compile(gl, vertex, fragment, attributes, uniforms) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const a = {}, u = {};
    for (const name of attributes) a[name] = gl.getAttribLocation(program, name);
    for (const name of ['eye','yaw','pitch','roll','lens',...uniforms]) u[name] = gl.getUniformLocation(program,name);
    return {program,a,u};
  }

  function meshData(world) {
    const rows = world.rows, cols = xSamples.length;
    const data = [], indices = [];
    for (let j = 0; j < rows.length; j++) {
      for (let i = 0; i < cols; i++) {
        const point = rows[j][i];
        const left = rows[j][Math.max(0, i-1)], right = rows[j][Math.min(cols-1, i+1)];
        const back = rows[Math.max(j-1,0)][i], front = rows[Math.min(j+1,rows.length-1)][i];
        const dx = (right.y-left.y)/(right.x-left.x);
        const dz = (front.y-back.y-dx*(front.x-back.x))/(front.z-back.z);
        data.push(point.x,point.y,point.z,dx,dz,point.offset);
        if (i+1 < cols && j+1 < rows.length) {
          const n = j*cols+i;
          indices.push(n,n+cols,n+1,n+1,n+cols,n+cols+1);
        }
      }
    }
    return {data:new Float32Array(data),indices:new Uint16Array(indices)};
  }

  function makeGL(gl, marker) {
    const filtering = gl.getExtension('OES_standard_derivatives')
      ? '#extension GL_OES_standard_derivatives : enable\n#define FILTER_TERRAIN\n' : '';
    const snow = compile(gl,snowVertex,filtering+snowFragment,['point','gradient','trailX'],['phase']);
    const props = compile(gl,propVertex,propFragment,['point','texCoord'],['art','shadow']);
    const landBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer(), batches = new Map();
    let count = 0;
    const bindArray = (buffer, data) => {
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    };
    function attribute(index, size, stride, offset) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,stride*4,offset*4);
    }
    function loadBatch(o) {
      const key = o.type + o.variant;
      if (batches.has(key)) return batches.get(key);
      const image = o.type === 'marker' ? marker : global.SkiArt.sprite(o.type, o.variant);
      // Filter whole branches into their distant pixels as the trees recede.
      // Power-of-two dimensions allow mipmaps on first-generation WebGL devices.
      const levels = document.createElement('canvas');
      levels.width = 2 ** Math.ceil(Math.log2(image.width));
      levels.height = 2 ** Math.ceil(Math.log2(image.height));
      levels.getContext('2d').drawImage(image,0,0,levels.width,levels.height);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,levels);
      gl.generateMipmap(gl.TEXTURE_2D);
      const batch = {texture,aspect:image.width/image.height, bodies: gl.createBuffer(), shadows:gl.createBuffer(),
        body:[],shadow:[],bodyCount:0,shadowCount:0};
      batches.set(key,batch);
      return batch;
    }
    function quad(arr, a,b,c,d) { arr.push(...a,...b,...c,...c,...b,...d); }
    function upload(world) {
      const mesh = meshData(world);
      bindArray(landBuffer, mesh.data);
      if (!count) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
        count = mesh.indices.length;
      }
      for (const batch of batches.values()) { batch.body.length=0; batch.shadow.length=0; }
      for (const o of world.objects) {
        const batch = loadBatch(o);
        const w = batch.aspect * o.size / 2, x=o.x, y=o.y, z=o.z-world.originZ;
        const s = o.flip ? 1 : 0;
        quad(batch.body,[x-w,y,z,s,1],[x+w,y,z,1-s,1],[x-w,y+o.size,z,s,0],[x+w,y+o.size,z,1-s,0]);
        // Drape each silhouette over the ground, including the banking at the trail edge.
        let previous = null;
        for (let i=0;i<=3;i++) {
          const t=i/3, cx=x+t*o.size*1.18, cz=o.z+t*o.size*.49;
          const pair = [-1,1].map(side => {
            const px=cx+side*w*.34, pz=cz-side*w*.90;
            return [px, terrain().heightAt(px,pz,world.seed)-world.originY+.032,pz-world.originZ,
              side===-1?s:1-s,1-t];
          });
          if(previous) quad(batch.shadow,previous[0],previous[1],pair[0],pair[1]);
          previous = pair;
        }
      }
      for (const batch of batches.values()) {
        bindArray(batch.bodies,new Float32Array(batch.body));
        bindArray(batch.shadows,new Float32Array(batch.shadow));
        batch.bodyCount=batch.body.length/5;
        batch.shadowCount=batch.shadow.length/5;
      }
    }
    function use(program,cam,world) {
      const u = program.u;
      gl.useProgram(program.program);
      gl.uniform3f(u.eye,cam.x,cam.y-world.originY,cam.z-world.originZ);
      gl.uniform2f(u.yaw,cam.cy,cam.sy);
      gl.uniform2f(u.pitch,cam.cp,cam.sp);
      gl.uniform2f(u.roll,cam.cr,cam.sr);
      gl.uniform2f(u.lens,cam.f*cam.height/cam.width,cam.f);
    }
    function draw(world,cam) {
      gl.viewport(0,0,cam.width,cam.height);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      use(snow,cam,world);
      gl.uniform4f(snow.u.phase,modulo(world.originZ*.032,2*Math.PI),
        modulo(world.originZ*.085,2*Math.PI),modulo(world.originZ,512),0);
      gl.bindBuffer(gl.ARRAY_BUFFER,landBuffer);
      attribute(snow.a.point,3,6,0);attribute(snow.a.gradient,2,6,3);attribute(snow.a.trailX,1,6,5);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      for (const i of Object.values(snow.a)) gl.disableVertexAttribArray(i);
      use(props,cam,world);
      gl.uniform1i(props.u.art,0);
      for (const shadow of [true,false]) {
        gl.depthMask(!shadow);
        gl.uniform1f(props.u.shadow,shadow?1:0);
        for(const batch of batches.values()) {
          gl.bindTexture(gl.TEXTURE_2D,batch.texture);
          gl.bindBuffer(gl.ARRAY_BUFFER,shadow?batch.shadows:batch.bodies);
          attribute(props.a.point,3,5,0); attribute(props.a.texCoord,2,5,3);
          gl.drawArrays(gl.TRIANGLES,0,shadow?batch.shadowCount:batch.bodyCount);
        }
      }
      for (const i of Object.values(props.a)) gl.disableVertexAttribArray(i);
    }
    return {upload,draw};
  }

  // A software projection keeps the course playable when GPU contexts are disabled.
  function makeCanvas2D(ctx, marker) {
    let ordered = [], snowRows = [];
    const art = new Map(), shadows = new Map(), mipmaps = new Map();
    const tile = document.createElement('canvas');
    tile.width=256; tile.height=256;
    const tileCtx=tile.getContext('2d'), grains=tileCtx.createImageData(256,256);
    for(let i=0;i<256*256;i++) {
      const x=i%256, y=i>>8;
      const ridge=(Math.cos(x*Math.PI/2 + .18*Math.sin(y*Math.PI/64))+1)*.5;
      grains.data.set([102,132,154, Math.round(7+ridge*12+hash(i)*24)],i*4);
    }
    tileCtx.putImageData(grains,0,0);
    const texture=ctx.createPattern(tile,'repeat'), mapping=new DOMMatrix();
    function upload(world) {
      ordered = [...world.objects].sort((a,b) => b.z-a.z);
      snowRows = world.rows.map((row,j) => row.map((p,i) => {
        const left=row[Math.max(0,i-1)], right=row[Math.min(i+1,row.length-1)];
        const front=world.rows[Math.min(j+1,world.rows.length-1)][i],back=world.rows[Math.max(j-1,0)][i];
        const g=(right.y-left.y)/(right.x-left.x),gz=(front.y-back.y-g*(front.x-back.x))/(front.z-back.z);
        p.light=clamp(.68+((.67*g+.54+.51*gz)/Math.hypot(g,1,gz)-.418)*1.65,0,1);
        return p;
      }).filter((p,i) => Math.abs(p.offset)<30 || i%2===0 || i===row.length-1));
      for (const o of ordered) {
        const key = o.type+o.variant;
        if (!art.has(key)) {
          const image=o.type === 'marker' ? marker : global.SkiArt.sprite(o.type,o.variant);
          art.set(key,image);
          const levels=[image];
          while(levels.at(-1).height>24 && levels.at(-1).width>8) {
            const last=levels.at(-1), small=document.createElement('canvas');
            small.width=Math.ceil(last.width/2);small.height=Math.ceil(last.height/2);
            small.getContext('2d').drawImage(last,0,0,small.width,small.height);levels.push(small);
          }
          mipmaps.set(key,levels);
          const mask=document.createElement('canvas');mask.width=image.width;mask.height=image.height;
          const m=mask.getContext('2d');m.drawImage(image,0,0);
          m.globalCompositeOperation='source-in';m.fillStyle='#405c74';m.fillRect(0,0,mask.width,mask.height);
          shadows.set(key,mask);
        }
      }
    }
    function draw(world,cam) {
      const {width,height} = cam, focal=height*cam.f/2;
      const eyeY=cam.y-world.originY, eyeZ=cam.z-world.originZ;
      function project(x,y,z) {
        const dx=x-cam.x, dy=y-eyeY, dz=z-eyeZ;
        const side=cam.cy*dx-cam.sy*dz, forward=cam.sy*dx+cam.cy*dz;
        const up=cam.cp*dy-cam.sp*forward;
        const depth=cam.sp*dy+cam.cp*forward;
        const scale=focal/Math.max(NEAR,depth);
        return {x:width/2+(cam.cr*side+cam.sr*up)*scale,
          y:height/2-(cam.cr*up-cam.sr*side)*scale,depth,scale};
      }
      function polygon(points, fill) {
        if(points.every(p=>p.depth<NEAR)||points.every(p=>p.x<0)||points.every(p=>p.x>width)
          ||points.every(p=>p.y>height)||points.every(p=>p.y<0)) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x,points[0].y);
        for(let i=1;i<points.length;i++) ctx.lineTo(points[i].x,points[i].y);
        ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      }
      function paintObject(o) {
        const z=o.z-world.originZ, base=project(o.x,o.y,z);
        if (base.depth<0.3 || base.depth>FAR) return;
        const top=project(o.x,o.y+o.size,z), sprite=art.get(o.type+o.variant);
        const h=Math.hypot(base.x-top.x,base.y-top.y),w=h*sprite.width/sprite.height;
        if (base.x+w<0||base.x-w>width||top.y>height||base.y<0) return;
        const shadowTip=surface(o.x+o.size*1.18,z+o.size*.49);
        const spread=o.size*sprite.width/sprite.height;
        const edge=surface(o.x+spread*.34,z-spread*.90);
        ctx.save();
        const sx=edge.x-base.x,sy=edge.y-base.y;
        ctx.transform(sx/sprite.width,sy/sprite.width,(base.x-shadowTip.x)/sprite.height,
          (base.y-shadowTip.y)/sprite.height,shadowTip.x-sx*.5,shadowTip.y-sy*.5);
        ctx.globalAlpha=.23;ctx.drawImage(shadows.get(o.type+o.variant),0,0);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha=1-clamp((base.depth-55)/470,0,.52);
        ctx.translate(base.x,base.y);
        ctx.rotate(Math.atan2(top.x-base.x,base.y-top.y));
        ctx.scale(o.flip?-1:1,1);
        const levels=mipmaps.get(o.type+o.variant);
        const lod=clamp(Math.floor(Math.log2(sprite.height/Math.max(h,1))),0,levels.length-1);
        ctx.drawImage(levels[lod],-w/2,-h,w,h);
        ctx.restore();
      }
      function surface(x,z) {
        return project(x,terrain().heightAt(x,z+world.originZ,world.seed)-world.originY,z);
      }
      function groove(z,lane,delta) {
        const worldZ=z+world.originZ;
        return terrain().trailCenter(worldZ,world.seed)+lane*8.6
          +Math.sin(worldZ*.032+lane*2.9)*(2.6+lane*.4)+Math.sin(worldZ*.085+lane*3.1)*.58+delta;
      }
      ctx.clearRect(0,0,width,height);
      let objIndex=0, farPoints=snowRows.at(-1).map(p=>project(p.x,p.y,p.z));
      for(let j=snowRows.length-2;j>=0;j--) {
        const front=snowRows[j+1],back=snowRows[j],z=back[0].z;
        if(z<eyeZ-8) break;
        const nearPoints=back.map(p=>project(p.x,p.y,p.z));
        const depth=front[0].z-eyeZ;
        for(let i=0;i<back.length-1;i++) {
          const face=[farPoints[i],farPoints[i+1],nearPoints[i+1],nearPoints[i]];
          if(face.every(p=>p.depth<NEAR)||face.every(p=>p.x<0)||face.every(p=>p.x>width)
            ||face.every(p=>p.y<0)||face.every(p=>p.y>height)) continue;
          const lightNear=(back[i].light+back[i+1].light)*.5, lightFar=(front[i].light+front[i+1].light)*.5;
          const colour=light=>'rgb('+Math.round(168+86*light)+','+Math.round(197+55*light)+','+Math.round(225+21*light)+')';
          let fill=colour((lightNear+lightFar)*.5);
          if(Math.abs(lightNear-lightFar)>.012 && face.every(p=>p.depth>NEAR)) {
            const start=(face[0].y+face[1].y)*.5,end=(face[2].y+face[3].y)*.5;
            if(Math.abs(start-end)>.75) {
              fill=ctx.createLinearGradient(0,start,0,end);fill.addColorStop(0,colour(lightFar));fill.addColorStop(1,colour(lightNear));
            }
          }
          polygon(face,fill);
          if(depth>1 && depth<36 && Math.abs(back[i].offset)<32 && face.every(p=>p.depth>.1)) {
            const unit=256/5.12, dx=(back[i+1].x-back[i].x)*unit, dz=(front[i].z-z)*unit;
            mapping.a=(face[2].x-face[3].x)/dx;mapping.b=(face[2].y-face[3].y)/dx;
            mapping.c=(face[0].x+face[1].x-face[2].x-face[3].x)/(2*dz);
            mapping.d=(face[0].y+face[1].y-face[2].y-face[3].y)/(2*dz);
            const u=modulo(back[i].x*unit,256),v=modulo((z+world.originZ)*unit,256);
            mapping.e=face[3].x-mapping.a*u-mapping.c*v;mapping.f=face[3].y-mapping.b*u-mapping.d*v;
            texture.setTransform(mapping);
            ctx.globalAlpha=clamp(1-depth/42,0,1);polygon(face,texture);ctx.globalAlpha=1;
          }
        }
        if(depth<110 && depth>1) {
          for(const lane of [-1,0,1]) {
            for(const delta of [-.21,.21]) {
              const gx=groove(z,lane,delta), fx=groove(front[0].z,lane,delta), w=.044;
              polygon([surface(gx-w,z),surface(gx+w,z),surface(fx+w,front[0].z),
                surface(fx-w,front[0].z)],'rgba(105,141,166,.28)');
            }
          }
          if(depth<32) {
            // Small discontinuous wind scours make the speed legible close to the skis.
            for(let i=0;i<36;i++) {
              const n=(z+world.originZ)*39+i, x=(hash(n)*2-1)*35;
              const sz=z+hash(n+302)*1.7, p=surface(x,sz), q=surface(x+.025,sz+.26);
              if(p.depth<1 || p.x<0 || p.x>width || p.y>height) continue;
              ctx.strokeStyle='rgba(132,159,178,.24)';ctx.lineWidth=Math.max(.55,p.scale*.012);
              ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
            }
          }
        }
        while(objIndex<ordered.length && ordered[objIndex].z>=z+world.originZ) paintObject(ordered[objIndex++]);
        farPoints=nearPoints;
      }
    }
    return {upload,draw};
  }

  function create(canvas) {
    const marker = markerArt();
    const gl = canvas.getContext('webgl',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true});
    let graphics = null, world = null, lastRun = null, target = canvas;
    if (gl) {
      try { graphics = makeGL(gl,marker); }
      catch (error) { console.warn('Northline scenery is using software projection.',error); }
    }
    function useCanvas2D() {
      // A canvas already claimed by WebGL cannot also supply a 2D context.
      if(gl && target===canvas) {
        target = document.createElement('canvas');
        target.setAttribute('aria-hidden','true');
        target.className = canvas.className;
        canvas.after(target);
      }
      graphics = makeCanvas2D(target.getContext('2d'),marker);
      canvas.dataset.renderer='canvas2d';
      world=null;
    }
    if (!graphics) useCanvas2D();
    else canvas.dataset.renderer='webgl';
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      useCanvas2D();
      resize();
      if(lastRun) draw(lastRun);
    });
    let width=0,height=0;
    function resize() {
      const rect=canvas.getBoundingClientRect();
      const ratio=Math.min(global.devicePixelRatio||1, 1.6, Math.sqrt(1900000/Math.max(1,rect.width*rect.height)));
      width=Math.max(1,Math.round(rect.width*ratio));height=Math.max(1,Math.round(rect.height*ratio));
      const changed=target.width!==width || target.height!==height;
      if(target.width!==width) target.width=width;
      if(target.height!==height) target.height=height;
      if(changed && lastRun) draw(lastRun);
    }
    function draw(run) {
      lastRun=run;
      if(!width || !height) resize();
      const originZ=Math.floor(run.z/24)*24;
      if(!world || world.originZ!==originZ || world.seed!==run.seed) {
        world=buildWorld(originZ,run.seed);
        graphics.upload(world);
      }
      graphics.draw(world,cameraFor(run,width,height));
    }
    resize();
    if(typeof ResizeObserver==='function') new ResizeObserver(resize).observe(canvas);
    else global.addEventListener('resize',resize);
    return {draw,resize};
  }
  global.SkiScene={create};
})(window);
