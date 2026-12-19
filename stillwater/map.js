'use strict';

const WorldMap = (() => {
  const ports = [[71, 91], [191, 43], [234, 124]];
  const width = 320, height = 178;

  // This chart has its own repeatable brush strokes. Opening it never rolls a fish.
  function paint(canvas) {
    const c = canvas.getContext('2d');
    let seed = 502;
    const rand = n => (seed = seed * 16807 % 2147483647) % n;
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    function oval(x, y, rx, ry, color) {
      for (let i = -ry; i <= ry; i++) {
        const span = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2));
        box(x - span, y + i, span * 2 + 1, 1, color);
      }
    }
    function wave(x, y) {
      return Math.sin(x * .11 + Math.cos(y * .1)) * 2 + 1.8 * Math.cos(y * .21 + x * .15)
        + Math.sin(.47 * y - .34 * x) * 1.3 + Math.cos(.91 * x + .64 * y) * .8;
    }
    box(0, 0, width, height, '#215967');
    for (let y = 0; y < height; ++y) {
      for (let x = 0; x < width; ++x) {
        const a = wave(x / 2, y * 2);
        if (a < -1) box(x,y,1,1,'#205460');
        if (a > 1) box(x,y,1,1,'#255f6c');
        if (rand(80) === 1) box(x,y,rand(5)+1,1,rand(5) ? '#387884' : '#65a199');
      }
    }
    // Overlapping contours create shoals, cliffs and ridges along the coast.
    function island(x0,y0,rx,ry,palette) {
      const cliffs = [];
      for (let y = y0 - ry - 14; y <= y0 + ry + 14; ++y) {
        for (let x = x0 - rx - 14; x <= x0 + rx + 14; ++x) {
          const d = (1 - Math.hypot((x - x0) / rx, (y - y0) / ry)) * ry + wave(x,y);
          if (d <= -10) continue;
          if (d < -7) box(x,y,1,1,'#246a74');
          else if (d < -3) box(x,y,1,1,'#338887');
          else if (d < -1) box(x,y,1,1,'#61b0a6');
          else if (d < 0) box(x,y,1,1,'#aae4cc');
          else {
            const level = d < 2 ? 0 : d < 4 ? 1 : d + rand(4) < 11 ? 2 : 3 + rand(2);
            cliffs.push([x,y,level]);
          }
        }
      }
      for (const [x,y,level] of cliffs) {
        box(x,y-3,1,1,palette[level]);
        box(x,y-2,1,3,rand(4) ? '#705647' : '#947152');
      }
    }
    const prairie = ['#ecd69b','#c9ae68','#a6af5a','#84a451','#83a056'];
    const ice = ['#eff4db','#8abaca','#c1ddd9','#e3eee3','#dbe9e5'];
    const tropics = ['#ecc878','#d3ac5c','#acbd4a','#719840','#799940'];
    island(65,88,58,44,prairie);
    island(19,139,8,7,prairie);
    island(190,43,47,28,ice);
    island(250,20,9,5,ice);
    island(235,128,60,36,tropics);
    island(304,90,9,9,tropics);
    island(143,151,12,8,tropics);
    function peak(x,y,h,snow) {
      for (let j = h; j >= 0; --j) {
        const l = Math.round(j * .85 + rand(3)), r = Math.round(j * .94 + rand(3));
        for (let k = -l; k <= r; ++k) {
          const shade = k + j * .25 + Math.sin(j * .5) > 0;
          const cap = j < h * snow + 3 * Math.sin(k * .85) + rand(3);
          const color = cap ? (shade ? '#a9c9d6' : '#fffbea') :
            shade ? (rand(4) ? '#3c5570' : '#49627a') : (rand(4) ? '#778a97' : '#97a6ac');
          box(x+k, y-h+j+rand(2),1,1,color);
        }
      }
    }
    function pine(x,y,h,frost) {
      box(x-3,y,8,2,frost ? '#95b9bf' : '#658347');
      box(x-1,y-4,2,5,'#503e37');
      for (let i = 0; i < 3; ++i) {
        const n = 2 + i;
        for (let j=0;j<=n;j++) {
          const top = y-h+i*3+j;
          box(x-j,top,2*j+1,1,'#154348');
          box(x-j,top,j+1,1,frost ? '#bedbdb' : i === 0 ? '#63a367' : '#338157');
        }
      }
    }
    peak(48,67,25,.21); peak(72,64,19,.24);
    for (let i=0; i<44; ++i) {
      const y=65+Math.floor(i*1.4), x=rand(2)?22+rand(24):94+rand(19);
      pine(x,y,11+rand(3),false);
    }
    oval(69,90,31,20,'#bac367');
    oval(69,90,29,18,'#abd6a4');
    oval(69,90,27,17,'#459f9d');
    oval(69,90,24,15,'#297788');
    for (let i=0;i<28;i++) box(48+rand(37),80+rand(21),rand(6)+2,1,'#7ccdb3');
    for (let i=0;i<11;i++) pine(44+rand(41),116+rand(11),12,false);
    // A tiny lookout above the western pier.
    box(32,92,11,10,'#ab6836');
    box(34,95,3,3,'#fce393'); box(39,96,3,6,'#523f31');
    for (let i=0;i<6;i++) box(33-i,87+i,8+i*2,1,i===5?'#793a25':'#db673a');
    box(43,99,12,2,'#b97948');
    peak(167,42,24,.55); peak(194,40,37,.56); peak(213,52,26,.54); peak(180,54,26,.46);
    for (let i=0;i<15;i++) pine(163+rand(49),56+rand(10),12,true);
    for (const [x,y] of [[220,68],[245,44],[157,65],[139,37],[177,82]]) {
      box(x-4,y,9,3,'#6fa6bf'); box(x-5,y-1,9,2,'#e3faed'); box(x-2,y-3,6,2,'#bcd8df');
    }
    for (let i=0; i<63; ++i) {
      const x=236+11*Math.sin(i*.14)+.16*i;
      box(x-6,i+97,13,1,'#d3c671'); box(x-5,i+97,11,1,'#4faea1'); box(x-4,i+97,9,1,'#28847f');
    }
    for (let i=0;i<110;i++) {
      const y=105+Math.floor(i*.45), x=181+rand(105);
      if (Math.abs(x-236-11*Math.sin((y-97)*.14)-.16*(y-97)) < 10 || Math.hypot((x-235)/53,(y-128)/32) > 1) continue;
      box(x-1,y-7,3,8,'#654936');
      oval(x,y-8,7,6,'#1f5544'); oval(x-1,y-10,6,5,'#408445'); oval(x-2,y-12,4,3,'#80b845');
      if (rand(3) === 0) box(x+2,y-10,2,2,'#f47d46');
    }
    // Broken cream route, hand-placed above the water between ports.
    for (let i=0;i<2;i++) {
      const [x,y]=ports[i], [u,v]=ports[i+1];
      const count = i ? 19 : 26;
      for (let k=2;k<count-1;k++) {
        const t=k/count, arc=Math.sin(Math.PI*t);
        const px=x+(u-x)*t+(i ? 38*arc : 0), py=y+(v-y)*t+(i ? -5 : 13)*arc;
        box(px-1,py-1,4,4,'#164e50');box(px,py,2,2,'#ffdc93');
      }
    }
    // Compass rose
    const cx=28, cy=23;
    for (let i=0;i<48;i++) box(cx+10*Math.sin(i*.131),cy+10*Math.cos(i*.131),1,1,'#85ada0');
    for (let i=0;i<14;i++) {
      const d=Math.floor((13-i)/3);
      box(cx-i,cy-d,1,d*2+1,'#d1b379'); box(cx+i,cy-d,1,d*2+1,'#f5dfa8');
      box(cx-d,cy-i,d*2+1,1,'#fff2bc'); box(cx-d,cy+i,d*2+1,1,'#b5945b');
    }
    box(cx-1,cy-1,3,3,'#185461');
  }

  function render(dialog, currentWater, journal, onTravel) {
    if (!dialog.querySelector('.atlas')) {
      dialog.innerHTML = `
        <div class="atlas-head">
          <h2 id="map-title">World map</h2>
          <span class="atlas-count"></span>
          <button type="button" class="atlas-close" aria-label="Close map" autofocus>×</button>
        </div>
        <div class="atlas" role="group" aria-label="Select a fishing destination">
          <canvas aria-hidden="true" width="${width}" height="${height}"></canvas>
          ${WATERS.map((place, i) => `
            <button type="button" data-pin="${place.id}" style="left:${ports[i][0]*100/width}%;top:${ports[i][1]*100/height}%">
              <span class="atlas-tip" aria-hidden="true"></span>
              <span class="atlas-label">${place.name}</span>
            </button>`).join('')}
        </div>
        <div class="atlas-footer">
          <div aria-live="polite" aria-atomic="true"><strong></strong><p id="travel-info"></p></div>
          <button type="button" class="dialog-action" id="travel" aria-describedby="travel-info"></button>
        </div>`;
      paint(dialog.querySelector('canvas'));
      dialog.querySelector('.atlas-close').onclick = () => dialog.close('lake');
    }
    const pins = [...dialog.querySelectorAll('[data-pin]')];
    const total = discovered(journal);
    const selected = dialog.open && pins.find(pin => pin.getAttribute('aria-pressed') === 'true');
    dialog.querySelector('.atlas-count').textContent = total + ' / 18 species';
    const travel = dialog.querySelector('#travel');
    function select(place) {
      const here = place === currentWater;
      const left = place.required - total;
      const caught = place.fish.filter(f => journal[f.id].count > 0).length;
      dialog.querySelector('.atlas-footer strong').textContent = place.name;
      dialog.querySelector('#travel-info').textContent = left > 0
        ? 'Discover ' + left + ' more species to unlock ' + place.name + '.'
        : (!here && dialog.dataset.casting === 'true' ? 'Travel ends this cast' : here ? 'You’re here' : 'Ready to explore') + ' · ' + caught + ' / ' + place.fish.length + ' species';
      travel.disabled = left > 0;
      travel.textContent = left > 0 ? 'Locked' : here ? 'Back to fishing' : 'Travel here';
      travel.onclick = () => {
        if (here) dialog.close('lake');
        else if (left <= 0) onTravel(place);
      };
      pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.pin === place.id)));
    }
    pins.forEach((pin, i) => {
      const place = WATERS[i];
      const locked = total < place.required;
      pin.dataset.locked = String(locked);
      pin.setAttribute('aria-current', String(place === currentWater));
      pin.setAttribute('aria-label', place.name + (locked ? ', locked' : place === currentWater ? ', current location' : ', available'));
      pin.onclick = () => select(place);
    });
    select(selected ? WATERS[pins.indexOf(selected)] : currentWater);
    if (!dialog.open) dialog.scrollTop = 0;
  }
  return { render };
})();
