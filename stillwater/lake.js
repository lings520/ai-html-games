'use strict';

const LakeScene = (() => {
  const { line, polygon, bitmap, fishSprite, floatSprite } = LakeArt;
  const clamp = (number, low, high) => Math.min(high, Math.max(low, number));

  function dock(ctx, end, height) {
    const far = Math.round(height * 0.745);
    const near = far + 10;
    const backAt = x => far + Math.round(16 * (1 - x / end));
    const frontAt = x => near + Math.round(26 * (1 - x / end));
    const timber = ['#a37654','#ae8058','#b28660','#b88b60','#ab8059'];
    for (const position of [0.23, 0.66, 0.96]) {
      const x = Math.round(end * position), y = frontAt(x);
      const width = position < 0.5 ? 6 : 4;
      const foot = y + 20;
      ctx.fillStyle = '#163e42aa'; ctx.fillRect(x - 6, foot, width + 10, 1);
      ctx.fillStyle = '#19454188'; ctx.fillRect(x, foot + 2, width - 1, 6);
      ctx.fillStyle = '#473e36'; ctx.fillRect(x, y, width + 1, 20);
      ctx.fillStyle = '#735b42'; ctx.fillRect(x, y + 3, width - 1, 16);
      ctx.fillStyle = '#a07b51'; ctx.fillRect(x + width - 2, y + 6, 1, 12);
    }
    polygon(ctx, [[-8,frontAt(-8)],[end,near],[end,near+5],[-8,frontAt(-8)+7]], '#604733', '#413d34');
    line(ctx, 0, frontAt(0)+3, end, near+2, '#8c6849');
    for (let x = -16, i = 0; x < end; i++) {
      const next = Math.min(end, x + Math.max(7, Math.round(14 - 5 * x / end)));
      const a = [x - 9, backAt(x)], b = [next - 9, backAt(next)];
      const c = [next, frontAt(next)], d = [x, frontAt(x)];
      polygon(ctx, [a,b,c,d], timber[i % timber.length]);
      line(ctx, ...b, ...c, '#6e523e');
      line(ctx, a[0]+1, a[1], b[0]-1, b[1], '#d6a775');
      line(ctx, d[0]+1, d[1], c[0]-1, c[1], '#c69668');
      const mid = Math.round((x + next) / 2);
      line(ctx, mid-5, backAt(mid)+3, mid-2, backAt(mid)+8, '#916d4f');
      if (i % 3 !== 0) {
        ctx.fillStyle = '#685c49'; ctx.fillRect(x + 1, frontAt(x) - 2, 1, 1);
        line(ctx, mid-2, frontAt(mid)-5, mid, frontAt(mid)-3, '#c3986e');
      }
      x = next;
    }
    // A tackle box and its little brass latch sit behind the angler.
    const boxX = Math.round(end * 0.48) - 7, boxY = frontAt(boxX) - 7;
    polygon(ctx, [[boxX-2,boxY],[boxX+12,boxY-2],[boxX+15,boxY],[boxX+1,boxY+3]], '#514f3e');
    ctx.fillStyle = '#30443d'; ctx.fillRect(boxX, boxY-8, 14, 9);
    ctx.fillStyle = '#54786c'; ctx.fillRect(boxX+1, boxY-6, 12, 6);
    ctx.fillStyle = '#84a294'; ctx.fillRect(boxX, boxY-8, 14, 3);
    ctx.fillStyle = '#b7c0a0'; ctx.fillRect(boxX+1, boxY-8, 12, 1);
    ctx.fillStyle = '#414b3e'; ctx.fillRect(boxX+4,boxY-11,6,1);
    ctx.fillRect(boxX+4,boxY-10,1,2); ctx.fillRect(boxX+9,boxY-10,1,2);
    ctx.fillStyle = '#e0b469'; ctx.fillRect(boxX+6, boxY-5, 2, 2);
    return backAt(end - 18) + 6;
  }

  function angler(ctx, left, top) {
    ctx.save();
    ctx.translate(left, top);
    const edge = '#323a36';
    // Boots, waders, amber jacket, pack, then the forward sleeve and hands.
    polygon(ctx, [[9,25],[16,24],[16,30],[13,35],[7,35],[8,31]], '#4e6558', edge);
    polygon(ctx, [[15,24],[21,24],[21,31],[23,35],[17,35],[15,30]], '#71806a', edge);
    line(ctx, 19,27,20,31,'#98a088');
    polygon(ctx, [[7,33],[13,33],[13,35],[16,36],[16,37],[6,37],[6,36]], '#51483c', edge);
    polygon(ctx, [[17,33],[22,33],[23,35],[26,35],[27,37],[16,37]], '#584c3c', edge);
    line(ctx, 7,34,12,34,'#9d8257'); line(ctx, 18,34,21,34,'#ad8b5c');
    polygon(ctx, [[11,14],[17,13],[21,15],[23,21],[20,26],[12,27],[7,25],[7,18]], '#c28a42', edge);
    polygon(ctx, [[13,15],[18,15],[20,18],[19,24],[12,24],[10,20]], '#e0aa58');
    line(ctx, 13,16,12,20,'#f4ca78');
    line(ctx, 10,25,19,25,'#715538');
    polygon(ctx, [[9,16],[12,15],[14,15],[13,23],[11,23]], '#745936');
    polygon(ctx, [[6,16],[10,16],[11,18],[10,25],[6,27],[3,25],[3,20]], '#61735a', edge);
    ctx.fillStyle = '#93a17a'; ctx.fillRect(4,18,5,3);
    ctx.fillStyle = '#ad9164'; ctx.fillRect(4,21,6,2);
    ctx.fillStyle = '#d4bb88'; ctx.fillRect(7,21,1,2);
    polygon(ctx, [[12,7],[19,6],[21,9],[21,10],[23,11],[22,12],[21,12],[20,15],[16,16],[12,13]], '#e6af7c', edge);
    ctx.fillStyle = '#f5c991'; ctx.fillRect(17,8,3,3); ctx.fillRect(18,11,4,2);
    ctx.fillStyle = '#805e43'; ctx.fillRect(11,8,4,5); ctx.fillRect(14,12,2,2);
    ctx.fillStyle = edge; ctx.fillRect(20,9,1,2);
    line(ctx, 17,14,19,14,'#b27a52');
    polygon(ctx, [[8,7],[9,3],[12,1],[18,1],[20,3],[21,6],[25,6],[25,7],[18,8],[9,8]], '#cb6447', edge);
    line(ctx, 11,3,16,2,'#ef9c6b');
    ctx.fillStyle = '#e7885d'; ctx.fillRect(10,4,8,2);
    ctx.fillStyle = '#a6513f'; ctx.fillRect(8,6,12,2);
    line(ctx, 16,6,25,6,'#ef9e6b');
    polygon(ctx, [[17,15],[20,16],[21,19],[24,19],[25,17],[27,18],[26,22],[22,23],[18,21]], '#cd934d', edge);
    line(ctx, 19,17,20,19,'#f3c777');
    ctx.fillStyle = '#e4b37b'; ctx.fillRect(24,18,3,3);
    ctx.fillStyle = '#f6c891'; ctx.fillRect(26,17,2,3);
    ctx.restore();
  }

  function curve(ctx, from, middle, to, color) {
    const count = Math.max(8, Math.ceil(Math.abs(to.x - from.x) / 4));
    let last = from;
    for (let i = 1; i <= count; i++) {
      const t = i / count, s = 1 - t;
      const x = s*s*from.x + 2*s*t*middle.x + t*t*to.x;
      const y = s*s*from.y + 2*s*t*middle.y + t*t*to.y;
      line(ctx, last.x, last.y, x, y, color);
      last = { x, y };
    }
  }

  function ripple(ctx, x, y, width, color) {
    x = Math.round(x); y = Math.round(y); width = Math.round(width);
    ctx.fillStyle = color;
    ctx.fillRect(x-width,y,Math.max(2,width/2|0),1);
    ctx.fillRect(x+width/2,y+1,Math.max(2,width/2|0),1);
    ctx.fillRect(x-width/2,y+2,width-1,1);
  }

  function drawWater(ctx, width, height, time) {
    for (let i = 0; i < 22; i++) {
      const cycle = (time * 0.28 + i * 0.273) % 1;
      const x = width * ((i * 0.327 + 0.07) % 1) + cycle * 3;
      const y = height * (0.56 + ((i * 0.731) % 1) * 0.41);
      const sunlight = Math.abs(x / width - 0.68) < 0.13;
      ctx.globalAlpha = Math.sin(Math.PI * cycle) * (sunlight ? 0.6 : 0.35);
      line(ctx, x, y, x + 2 + (i % 4), y, sunlight ? '#ffe2a1' : '#8acbb4');
    }
    ctx.globalAlpha = 1;
    // Submerged silhouettes drift between the dock and the deeper water.
    for (let i = 0; i < 2; i++) {
      const x = Math.round(width * (0.43 + 0.42 * i) + Math.sin(time*0.12+i)*9);
      const y = Math.round(height * (0.90 - i * 0.17) + Math.sin(time*0.16+i));
      ctx.fillStyle = '#174b4b55'; ctx.fillRect(x,y,7,2); ctx.fillRect(x+2,y-1,4,1);
      ctx.fillRect(x-2,y-1,2,4);
    }
  }

  function climate(ctx, id, w, h, time) {
    if (id === 'glacier') {
      for (let i = 0; i < 45; i++) {
        const drift = Math.sin(time * 0.72 + i * 5) * 4;
        const x = (w * ((i * 0.613) % 1) + drift + w) % w;
        const y = (i * 89 + time * (6 + i % 6)) % h;
        ctx.fillStyle = i % 3 ? '#d8f6ff9e' : '#ffffffd9';
        ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
    } else if (id === 'emerald') {
      // Fine rain with small, staggered rings away from the float.
      for (let i = 0; i < 56; i++) {
        const cycle = (time * (0.47 + (i % 9) * 0.05) + i * 0.391) % 1;
        const x = Math.floor(w * ((0.08 + i * 0.373) % 1) - 6 * cycle);
        const y = Math.floor(h * cycle);
        ctx.fillStyle = '#c2f6ec55';
        ctx.fillRect(x, y, 1, 2 + i % 3);
        if (i < 9 && cycle < 0.4) {
          ripple(ctx, x, Math.floor(h * (0.57 + (i * 0.16) % 0.41)), 2 + cycle * 7, '#d1f6e87a');
        }
      }
    }
  }

  class Scene {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.foreground = document.createElement('canvas');
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const h = 172;
      const w = rect.height > 0 ? Math.round(h * rect.width / rect.height) : 0;
      if (this.hand && this.canvas.width === w && this.canvas.height === h) return;
      this.end = Math.round(w * (w < 290 ? 0.32 : 0.29));
      // A collapsed preview has no dock to project onto the pixel grid.
      if (this.end < 1) {
        this.hand = null;
        return;
      }
      this.canvas.width = this.foreground.width = w;
      this.canvas.height = this.foreground.height = h;
      const ctx = this.foreground.getContext('2d');
      const feet = dock(ctx, this.end, h);
      const left = this.end - 35, top = feet - 38;
      line(ctx, left+4, feet, left+25, feet-1, '#6e6048');
      angler(ctx, left, top);
      this.hand = { x: left+27, y: top+18 };
      this.ctx.imageSmoothingEnabled = false;
    }

    draw(game, time) {
      if (!this.hand) return;
      const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawWater(ctx, w, h, time);
      if (time) climate(ctx, game.water?.id, w, h, time);
      ctx.drawImage(this.foreground, 0, 0);
      const phase = game.phase, hand = this.hand;
      const rodLength = clamp(w * 0.15, 24, 44);
      let angle = -0.86 + 0.015 * Math.sin(time * 1.4);
      if (phase === 'casting') {
        const t = clamp(game.elapsed / 0.72, 0, 1);
        angle = t < 0.32 ? -0.86 - 1.12 * Math.sin(t / 0.32 * Math.PI/2)
          : -1.98 + 1.41 * Math.sin((t - 0.32) / 0.68 * Math.PI/2);
      } else if (['waiting','bite','reeling'].includes(phase)) {
        angle = phase === 'reeling' ? -1.05 + game.tension*0.30 : -0.57;
      }
      const bend = phase === 'reeling' ? 2 + game.tension * 6 : 1;
      const tip = {x: hand.x+Math.cos(angle)*rodLength, y: hand.y+Math.sin(angle)*rodLength+bend};
      const mid = {x: hand.x+(tip.x-hand.x)*0.42, y: hand.y+(tip.y-hand.y)*0.68-4};
      curve(ctx, hand, mid, tip, '#37403c');
      line(ctx, hand.x+2,hand.y-2,hand.x+Math.cos(angle)*rodLength*0.38,hand.y+Math.sin(angle)*rodLength*0.45-2,'#e3b773');
      line(ctx, hand.x-3,hand.y+4,hand.x+1,hand.y-1,'#614c38');
      ctx.fillStyle = '#434c48'; ctx.fillRect(hand.x+1,hand.y+1,3,3);
      ctx.fillStyle = '#c0b99b'; ctx.fillRect(hand.x+2,hand.y+1,1,2);

      const rest = {x: tip.x+3, y: hand.y+14+Math.sin(time*1.6)};
      const target = {x: w * (game.castPosition || 0.65), y: h*0.79};
      let lure = { ...rest };
      const onWater = ['waiting','bite','reeling'].includes(phase);
      if (phase === 'casting') {
        const t = clamp((game.elapsed / 0.72 - 0.24) / 0.76, 0, 1);
        lure.x = rest.x + (target.x-rest.x)*t;
        lure.y = rest.y + (target.y-rest.y)*t - Math.sin(t*Math.PI)*h*0.30;
      } else if (onWater) {
        const reel = phase === 'reeling' ? game.progress : 0;
        lure.x = target.x - reel * (target.x - this.end - 13) + Math.sin(time * (reel ? 4 : 1)) * (reel ? 4 : 1);
        lure.y = target.y + Math.sin(time * (phase === 'bite' ? 9 : 2.2)) * (phase === 'bite' ? 2.3 : 0.8);
      } else if (phase === 'landed') {
        lure = { x:tip.x+1, y:hand.y+3+Math.sin(time*2) };
      }
      const slack = onWater ? 8*(1-game.tension) : 2;
      curve(ctx, tip, { x:(tip.x+lure.x)/2-1, y:(tip.y+lure.y)/2+slack }, lure, '#ffecd0c9');
      const x = Math.round(lure.x), y = Math.round(lure.y);
      if (onWater) {
        const cycle = (time * (phase === 'waiting' ? 0.75 : 1.5)) % 1;
        ctx.globalAlpha = 1-cycle*0.8;
        ripple(ctx, x, y+2, 4+cycle*9, '#d1e5c5');
        ctx.globalAlpha = 1;
      }
      if (phase === 'landed') {
        ctx.drawImage(fishSprite(game.fish.id, game.shiny), x-21, y-5, 25, 15);
        for (const [dx,dy] of [[-15,-8],[5,5]]) {
          line(ctx, x+dx-1,y+dy,x+dx+1,y+dy,'#fff1b2');
          line(ctx, x+dx,y+dy-1,x+dx,y+dy+1,'#fff1b2');
        }
      } else {
        floatSprite(ctx, x, y);
      }
      if (phase === 'bite') {
        bitmap(ctx, ['.#####.','#######','###.###','###.###','###.###','#######','###.###','.#####.','...#...'],
          { '#':'#ffcb70', '.':undefined }, x-3, y-21);
        line(ctx, x,y-19,x,y-17,'#3a392e');
        ctx.fillStyle = '#3a392e'; ctx.fillRect(x,y-15,1,1);
      }
    }
  }
  return Scene;
})();
