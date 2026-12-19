'use strict';

const LakeArt = (() => {
  // Draw on a low-resolution grid, including outlines and diagonals.
  function line(ctx, x1, y1, x2, y2, color) {
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    x2 = Math.round(x2);
    y2 = Math.round(y2);
    const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
    let error = dx + dy;
    ctx.fillStyle = color;
    if (x1 === x2 || y1 === y2) {
      ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), dx + 1, 1 - dy);
      return;
    }
    for (;;) {
      ctx.fillRect(x1, y1, 1, 1);
      if (x1 === x2 && y1 === y2) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x1 += sx; }
      if (twice <= dx) { error += dx; y1 += sy; }
    }
  }

  function polygon(ctx, points, color, edge) {
    const ys = points.map(point => point[1]);
    ctx.fillStyle = color;
    for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
          cuts.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let i = 1; i < cuts.length; i += 2) {
        const left = Math.ceil(cuts[i - 1]);
        ctx.fillRect(left, y, Math.floor(cuts[i]) - left + 1, 1);
      }
    }
    if (edge) {
      points.forEach((p, i) => line(ctx, ...p, ...points[(i + 1) % points.length], edge));
    }
  }

  function bitmap(ctx, rows, colors, left = 0, top = 0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = colors[row[x]];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(left + x, top + y, 1, 1);
        }
      }
    });
  }

  const fishStyles = {
    bluegill: {
      shinyColors: ['#352744','#655088','#ac82cd','#dab1e5','#fae2cf','#edaa92','#765289'],
      profile: [[10,13,15],[14,9,18],[19,6,21],[25,5,22],[30,7,20],[34,10,18],[37,12,15]],
      dorsal: [[14,10],[15,5],[17,7],[18,3],[20,5],[21,2],[23,4],[26,3],[29,7]],
      colors: ['#273b40','#497682','#72a7a7','#a6cbaf','#ecbc76','#d68952','#9a7149']
    },
    perch: {
      shinyColors: ['#492c3b','#995166','#eb846e','#ffb585','#ffdbac','#e59772','#713e57'],
      profile: [[10,13,15],[15,10,17],[21,7,19],[28,7,19],[34,9,17],[39,12,15]],
      dorsal: [[14,10],[15,5],[17,7],[19,2],[20,5],[22,2],[23,6],[26,4],[28,8]],
      colors: ['#343f30','#74824a','#c0ac56','#e7ca68','#f6df92','#d98a48','#637044']
    },
    trout: {
      shinyColors: ['#29374f','#426492','#76b6d4','#a5e2df','#e0f2e6','#8a9ed5','#455b8e'],
      profile: [[10,13,15],[16,10,17],[24,8,19],[31,8,18],[38,10,17],[43,12,14]],
      dorsal: [[18,10],[21,5],[24,4],[25,8],[29,9]],
      colors: ['#283d43','#637e77','#91b7a3','#c3d4ae','#dfd9b1','#d28981','#596e67']
    },
    bass: {
      shinyColors: ['#252d4d','#414d86','#768bc3','#b1bde6','#e5e2cd','#8a78ae','#45375e'],
      profile: [[9,13,15],[13,11,17],[19,7,20],[26,6,21],[33,7,20],[38,9,18],[42,12,15]],
      dorsal: [[13,11],[15,6],[17,8],[19,3],[21,6],[23,2],[25,5],[29,4],[32,7]],
      colors: ['#2a392e','#61774c','#99ab67','#bdc791','#e1d7a3','#a99b64','#516840']
    },
    sturgeon: {
      shinyColors: ['#412d35','#85504c','#bc7b67','#eebd9a','#ffdbac','#c38276','#714758'],
      profile: [[9,13,15],[15,11,16],[23,9,18],[31,9,18],[37,10,16],[41,12,15],[46,13,13]],
      dorsal: [[11,12],[13,7],[16,5],[17,11]],
      colors: ['#2b3948','#526982','#8199aa','#c2cbbd','#d2d2b9','#718597','#44596f']
    },
    koi: {
      shinyColors: ['#203d42','#387c78','#70c7a9','#b0e8c6','#f1efd0','#83cfc1','#347e78'],
      profile: [[11,13,16],[16,10,19],[22,7,20],[28,6,20],[35,8,18],[40,11,16],[42,12,14]],
      dorsal: [[15,11],[18,6],[22,4],[27,3],[30,5],[30,8]],
      colors: ['#573d2a','#be803b','#eeb750','#ffdc79','#ffebaf','#f3c16a','#b77537']
    },
    char: {
      profile: [[10,13,15],[16,10,17],[24,7,19],[31,8,19],[38,10,16],[43,12,14]],
      dorsal: [[19,9],[20,6],[25,3],[27,9]],
      colors: ['#153145','#2c566e','#638c9b','#f58c57','#ffca8e','#ec7042','#fff2bc'],
      shinyColors: ['#301e52','#594095','#9679d9','#e58fd1','#ffcdbc','#e76393','#fff1ea']
    },
    capelin: {
      profile: [[9,13,15],[16,12,16],[28,10,17],[35,10,16],[42,12,14]],
      dorsal: [[17,12],[21,7],[23,7],[24,11]],
      colors: ['#253c50','#568183','#8cc5b4','#d9f9de','#e6e8e3','#71989f','#3f6871'],
      shinyColors: ['#462b39','#96583a','#e7b756','#fff393','#fff2da','#cb8f47','#a2503f']
    },
    cod: {
      profile: [[10,12,15],[20,10,18],[30,7,20],[37,9,19],[42,12,16],[45,13,14]],
      dorsal: [[12,12],[14,7],[17,6],[17,10],[20,6],[24,5],[24,9],[28,3],[30,4],[32,9]],
      colors: ['#3a3835','#70624e','#ae946e','#dbbf8c','#ffeacb','#978053','#624f45'],
      shinyColors: ['#203c45','#317566','#61b083','#abcf85','#fff5bd','#5d9076','#347565']
    },
    wolffish: {
      profile: [[9,12,16],[16,10,17],[25,8,19],[32,6,20],[39,7,20],[42,9,18],[43,12,17]],
      dorsal: [[10,12],[12,8],[20,5],[29,3],[35,4],[37,8]],
      colors: ['#272443','#524d78','#9089ae','#b3b3d1','#dfd7c6','#77769d','#3b385d'],
      shinyColors: ['#3c283a','#9d4758','#de7b77','#f8a37c','#f9ddb4','#b75763','#752e50']
    },
    halibut: {
      profile: [[10,12,16],[17,8,20],[23,5,23],[28,5,23],[34,8,20],[39,12,16],[42,13,14]],
      dorsal: [[11,12],[17,5],[25,2],[32,3],[38,10],[26,10]],
      colors: ['#40323a','#825842','#b78154','#dbb474','#ffde99','#9e693e','#693e35'],
      shinyColors: ['#162e4b','#345386','#579cb9','#81dce6','#e5f4ff','#5886af','#323965']
    },
    shark: {
      profile: [[9,13,15],[18,10,17],[26,8,19],[34,8,19],[42,9,18],[45,10,16],[47,13,14]],
      dorsal: [[16,11],[20,4],[22,6],[26,9]],
      tail: [[12,12],[6,5],[1,2],[5,13],[2,21],[8,18],[12,16]],
      colors: ['#18283b','#3d4e64','#677c8c','#98adb1','#d2d9cc','#4d627a','#34445b'],
      shinyColors: ['#2f254a','#795097','#bc83c1','#e8b1dd','#ffdeca','#8853a4','#5c3b79']
    },
    piranha: {
      profile: [[10,13,15],[16,9,19],[21,6,22],[27,5,23],[33,7,21],[37,11,18],[39,14,16]],
      dorsal: [[16,10],[19,4],[25,2],[27,6]],
      colors: ['#352635','#556276','#a4acb4','#f34a30','#ff844f','#ab4941','#36384b'],
      shinyColors: ['#1e3144','#40798d','#6ed6c4','#f7bc45','#ffed82','#55b3b4','#344565']
    },
    tetra: {
      profile: [[10,13,15],[16,11,18],[23,8,19],[28,9,18],[33,11,16],[36,13,14]],
      dorsal: [[16,11],[20,5],[22,5],[24,10]],
      colors: ['#1c1741','#274a94','#20dcff','#ff3149','#fbc4ad','#845482','#95fff9'],
      shinyColors: ['#2a2748','#654db4','#e595ff','#62eb9d','#f9eeab','#b271dd','#fff4ff']
    },
    discus: {
      profile: [[11,11,17],[15,6,22],[21,3,25],[27,3,25],[32,6,22],[36,11,17],[38,13,15]],
      dorsal: [[11,12],[14,4],[20,1],[26,1],[30,5],[25,8]],
      colors: ['#3e2330','#933d36','#ed7942','#ffb556','#ffcc78','#e75437','#57efdb'],
      shinyColors: ['#321d55','#533587','#895fc5','#e896e1','#ffbdcf','#b66dce','#ffe985']
    },
    peacock: {
      profile: [[10,13,15],[16,10,18],[21,7,20],[29,6,20],[36,8,19],[42,10,16],[44,13,15]],
      dorsal: [[13,11],[14,7],[19,4],[22,7],[24,3],[26,6],[28,2],[31,7]],
      colors: ['#26302b','#587632','#9eb639','#ebc437','#fff196','#f38733','#343b32'],
      shinyColors: ['#212840','#30717a','#5dc7ba','#87f2d6','#e9efc3','#fe9b77','#283c56']
    },
    catfish: {
      profile: [[9,12,16],[16,10,19],[24,7,21],[31,7,21],[38,9,20],[43,11,18],[45,14,16]],
      dorsal: [[19,10],[24,2],[25,3],[28,9]],
      colors: ['#251b2a','#3e3b4a','#706066','#ffecaa','#ffe4b0','#f24928','#302636'],
      shinyColors: ['#211438','#583d84','#9d6ca7','#ffafa5','#ffcee3','#48dac6','#442964']
    },
    arapaima: {
      profile: [[9,12,16],[17,8,20],[28,7,20],[36,9,19],[42,10,17],[47,12,14]],
      dorsal: [[10,13],[12,7],[16,5],[23,5],[24,9]],
      tail: [[12,11],[6,8],[3,8],[1,11],[1,17],[4,20],[9,19],[13,16]],
      colors: ['#162f31','#205f55','#4e9774','#9fc378','#f3cf8f','#ec533b','#e43d31'],
      shinyColors: ['#35233f','#684779','#a974ae','#eaacc4','#ffdfad','#efab35','#ffcf60']
    }
  };

  const fishCache = new Map();
  function fishSprite(id, shiny = false) {
    const key = shiny ? id + '-shiny' : id;
    if (fishCache.has(key)) return fishCache.get(key);
    const sprite = document.createElement('canvas');
    sprite.width = 49;
    sprite.height = 29;
    const ctx = sprite.getContext('2d');
    const { profile, dorsal, colors, shinyColors } = fishStyles[id];
    const [ink, back, flank, light, belly, fin, marks] = shiny ? shinyColors : colors;
    const tail = fishStyles[id].tail || (id === 'koi' ? [[13,12],[7,10],[1,6],[2,12],[6,15],[1,22],[8,20],[14,16]]
      : [[12,12],[7,11],[2,id === 'sturgeon' ? 4 : 8],[3,13],[5,15],[2,20],[7,19],[13,16]]);
    polygon(ctx, tail, fin, ink);
    line(ctx, 4, 10, 9, 13, light);
    line(ctx, 4, 18, 10, 15, back);
    polygon(ctx, dorsal, fin, ink);
    if (!['shark', 'char', 'capelin', 'cod', 'tetra', 'catfish'].includes(id)) {
      for (let x = 17; x < 26; x += 3) line(ctx, x, 6, x + 1, 9, marks);
    }
    const maxBottom = Math.max(...profile.map(p => p[2]));
    if (id === 'halibut' || id === 'discus') {
      polygon(ctx, [[11,16],[17,23],[24,27],[32,25],[37,18],[25,15]], fin, ink);
    } else if (id !== 'shark') {
      polygon(ctx, [[16,maxBottom-3],[23,maxBottom-1],[19,maxBottom+3],[16,maxBottom+3]], fin, ink);
      polygon(ctx, [[26,maxBottom-2],[30,maxBottom-2],[27,maxBottom+4],[24,maxBottom+2]], fin, ink);
    }

    for (let segment = 1; segment < profile.length; segment++) {
      const a = profile[segment - 1], b = profile[segment];
      for (let x = a[0]; x <= b[0]; x++) {
        const mix = (x - a[0]) / (b[0] - a[0]);
        const top = Math.round(a[1] + (b[1] - a[1]) * mix);
        const bottom = Math.round(a[2] + (b[2] - a[2]) * mix);
        for (let y = top; y <= bottom; y++) {
          const depth = (y - top) / (bottom - top || 1);
          let color = depth < 0.28 ? back : depth < 0.65 ? flank : depth < 0.8 ? light : belly;
          if (id === 'perch' && x < 32 && (x + Math.floor(y / 4)) % 6 < 2 && depth < 0.60) color = marks;
          if (id === 'bluegill' && x < 27 && x % 5 < 2 && depth < 0.56) color = back;
          if (id === 'trout' && depth > 0.42 && depth < 0.64) color = '#dca09a';
          if (id === 'bass' && depth > 0.35 && depth < 0.59 && x % 7 !== 0) color = marks;
          if (id === 'sturgeon' && (x + y) % 5 < 2 && (y === top + 1 || depth > 0.4 && depth < 0.62)) color = belly;
          if (id === 'koi' && (x + Math.floor(y / 3)) % 9 < 3 && depth < 0.76) color = light;
          if (id === 'char' && depth < 0.53 && (x * 2 + y * 3) % 9 === 0) color = belly;
          if (id === 'capelin' && y === 13) color = light;
          if (id === 'cod' && depth < 0.56 && (x * y) % 7 < 2) color = marks;
          if (id === 'wolffish' && (x + Math.floor(y / 4)) % 5 < 2 && x < 34 && depth < 0.8) color = marks;
          if (id === 'halibut' && (x * 7 + y * 3) % 11 < 2) color = (x % 2 ? marks : belly);
          if (id === 'piranha' && depth > 0.55 && y > 14) color = light;
          if (id === 'tetra' && depth > 0.28 && depth < 0.53) color = marks;
          if (id === 'tetra' && x < 25 && y > 13) color = light;
          if (id === 'discus' && (x + Math.round(Math.sin(y * 0.7))) % 4 === 0) color = marks;
          if (id === 'peacock' && x < 33 && x % 6 < 3 && depth < 0.63) color = marks;
          if (id === 'catfish' && depth > 0.48 && depth < 0.68) color = light;
          if (id === 'arapaima' && (x + Math.floor(y / 2) % 2) % 3 === 0) color = x < 24 ? marks : back;
          if ((x * 3 + y * 7) % 17 === 0 && depth < 0.37) color = marks;
          if (y === top || y === bottom) color = ink;
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    const nose = profile[profile.length - 1][0];
    const eye = id === 'sturgeon' ? nose - 9 : nose - 5;
    line(ctx, eye - 4, 11, eye - 5, 14, light);
    line(ctx, eye - 5, 14, eye - 3, 17, back);
    polygon(ctx, [[eye-6,14],[eye-3,15],[eye-8,19],[eye-10,18]], fin, marks);
    ctx.fillStyle = '#f8e6ad'; ctx.fillRect(eye - 1,10,3,3);
    ctx.fillStyle = ink; ctx.fillRect(eye,10,2,2);
    line(ctx, nose - 3, 14, nose, 13, marks);
    if (id === 'bluegill') line(ctx, eye - 4, 12, eye - 3, 14, '#365f79');
    if (id === 'sturgeon' || id === 'koi') line(ctx, nose - 2, 15, nose - 3, 17, light);
    if (id === 'cod') line(ctx, nose - 2, 15, nose - 3, 19, belly);
    if (id === 'halibut') {
      ctx.fillStyle = belly; ctx.fillRect(35, 15, 3, 3);
      ctx.fillStyle = ink; ctx.fillRect(36, 15, 2, 2);
    }
    if (id === 'shark') {
      polygon(ctx, [[28,15],[34,15],[26,24],[24,24]], fin, ink);
      for (let x = 34; x <= 38; x += 2) line(ctx, x, 11, x - 1, 15, marks);
    }
    if (id === 'piranha' || id === 'wolffish') {
      line(ctx, nose - 5, 15, nose, 14, ink);
      ctx.fillStyle = '#fff5dc'; ctx.fillRect(nose - 4, 15, 1, 1); ctx.fillRect(nose - 2, 15, 1, 1);
    }
    if (id === 'peacock') {
      ctx.fillStyle = belly; ctx.fillRect(12, 12, 5, 5);
      ctx.fillStyle = ink; ctx.fillRect(13, 13, 3, 3);
    }
    if (id === 'catfish') {
      line(ctx, 43, 15, 32, 23, light); line(ctx, 32, 23, 23, 24, light);
      line(ctx, 44, 16, 40, 21, light); line(ctx, 44, 15, 48, 18, light);
    }
    if (shiny) {
      bitmap(ctx, ['..*..','..*..','**+**','..*..','..*..'], { '*':'#f4db98', '+':'#fff9de' }, 38, 2);
    }
    fishCache.set(key, sprite);
    return sprite;
  }

  const icons = {
    book: ['............','.####..####.','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','##...##...##','.####..####.','.....##.....','............'],
    pin: ['....####....','...######...','..###..###..','..##....##..','..###..###..','...######...','...######...','....####....','....####....','.....##.....','............','............'],
    help: ['...######...','..#......#..','.#...##...#.','#...#..#...#','#......#...#','#.....#....#','#....#.....#','#..........#','.#...#....#.','..#......#..','...######...','............'],
    sound: ['......#.....','.....##..#..','....###...#.','.######.#..#','.######..#.#','.######..#.#','.######.#..#','....###...#.','.....##..#..','......#.....','............','............'],
    muted: ['......#.....','.....##.....','....###.....','.######.#..#','.######..##.','.######..##.','.######.#..#','....###.....','.....##.....','......#.....','............','............'],
    fish: ['............','.....##.....','....####....','#..######...','###.#####.#.','.###########','.##########.','###.######..','#...####....','.....##.....','............','............'],
    rod: ['.......####.','......##..##','.....##....#','....##.....#','...##......#','..##.......#','..###......#','.##.#.....##','##.##......#','##..........','............','............'],
    close: ['............','............','..##....##..','..###..###..','...######...','....####....','....####....','...######...','..###..###..','..##....##..','............','............'],
    check: ['............','............','..........##','.........##.','........##..','..#....##...','.###..##....','..#####.....','...###......','....#.......','............','............'],
    trophy: ['...######...','.##########.','.#.######.#.','.#.######.#.','..########..','....####....','.....##.....','.....##.....','....####....','...######...','............','............'],
    save: ['............','.#########..','.##.....###.','.##.....###.','.##########.','.##########.','.##.....###.','.##.###.###.','.##.....###.','.##########.','............','............']
  };

  function icon(canvas, name, color = '#d7decb') {
    canvas.width = 12;
    canvas.height = 12;
    bitmap(canvas.getContext('2d'), icons[name], { '#': color });
  }

  function floatSprite(ctx, x, y) {
    bitmap(ctx, [
      '...d...','...y...','...y...','..rrr..','.rhrrs.','rhhrrrs',
      'rwwwwds','.wwwwd.','..wwd..','...d...','...d...'
    ], { d:'#38433d', y:'#ffd28a', r:'#e9774f', s:'#a4473a', h:'#ffb478', w:'#f7f0ca' }, x - 3, y - 7);
  }

  function wordmark(canvas) {
    const letters = {
      S:['..#####.','.##...##','###.....','.####...','...####.','.....###','##...###','.######.'],
      t:['..##.','..##.','#####','..##.','..##.','..##.','..##.','...##'],
      i:['##','..','##','##','##','##','##','##'],
      l:['##.','##.','##.','##.','##.','##.','##.','.##'],
      w:['.........','.........','##.....##','##..#..##','##.###.##','#########','.#######.','.##...##.'],
      a:['.......','.......','.#####.','....###','.######','##...##','##...##','.######'],
      e:['.......','.......','.#####.','##...##','#######','##.....','###..##','.#####.'],
      r:['......','......','##.###','###..#','##....','##....','##....','##....']
    };
    const name = [...'Stillwater'].map(letter => letters[letter]);
    canvas.width = name.reduce((width, letter) => width + letter[0].length + 1, -1);
    canvas.height = 8;
    let x = 0;
    for (const letter of name) {
      bitmap(canvas.getContext('2d'), letter, { '#':'#f5efdb' }, x);
      x += letter[0].length + 1;
    }
  }

  function drawBrand(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.translate(22, 20);
    ctx.rotate(-0.32);
    ctx.drawImage(fishSprite('koi'), -23, -15);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    line(ctx, 3, 29, 10, 29, '#79aaa0');
    line(ctx, 8, 32, 21, 32, '#79aaa0');
    line(ctx, 11, 34, 16, 34, '#547d75');
    ctx.fillStyle = '#abd2b7'; ctx.fillRect(2,25,2,1); ctx.fillRect(6,24,1,1);
  }

  function statusArt(canvas, fishId, shiny = false) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    if (fishId) {
      ctx.drawImage(fishSprite(fishId, shiny), 0, 3, 30, 20);
      return;
    }
    ctx.save();
    ctx.translate(17, 13);
    ctx.rotate(0.32);
    ctx.scale(1.5, 1.5);
    floatSprite(ctx, 0, 0);
    ctx.restore();
    line(ctx, 5, 20, 13, 20, '#81aea1');
    line(ctx, 15, 21, 23, 21, '#547f78');
    line(ctx, 9, 23, 16, 23, '#7aa498');
  }

  return { line, polygon, bitmap, fishSprite, icon, floatSprite, wordmark, drawBrand, statusArt };
})();
