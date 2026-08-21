/* ==========================================================================
   scene.js — step-by-step animated design walkthrough

   A "scene" is a fixed-size canvas of labelled boxes (nodes) joined by arrows
   (edges). Each step supplies the full picture. Nodes that keep the same id
   between steps GLIDE to their new position/size instead of disappearing —
   that is what makes the bad → good transformation readable.

   Usage:
     var n = sceneNode, e = sceneEdge;
     initScene({
       mount: '#walkthrough',
       width: 820, height: 520,
       steps: [
         {
           title:   'The bad design',
           tone:    'bad' | 'good' | '',
           caption: 'One sentence saying what to look at.',
           bullets: ['...', '...'],
           nodes:   [ n('svc', 40, 60, 260, 70, {l:'OrderService', sub:'does everything'}) ],
           edges:   [ e('svc', 'db', {s:'bad', label:'JDBC'}) ],
           code:    { file:'OrderService.java', tone:'bad', note:'…',
                      marks:{bad:[3,4]}, src:'public class ...' }
         }
       ]
     });

   Node options: t = class|container|iface|db|note|chip|zone   (shape)
                 s = ''|bad|break|good|abs|dim|new             (state)
                 l = label, sub = small line under it, tag = tiny caps line,
                 em = emoji shown above the label (used by the analogy step)
   Edge options: k = dep|impl   s = ''|bad|break|good|dim   label = text
   ========================================================================== */

(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DUR = REDUCED ? 0 : 560;
  var uid = 0;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* terse builders, so the step data on each page stays readable */
  window.sceneNode = function (id, x, y, w, h, o) {
    var d = { id: id, x: x, y: y, w: w, h: h, t: 'class', s: '' };
    if (o) for (var k in o) d[k] = o[k];
    return d;
  };
  window.sceneEdge = function (from, to, o) {
    var d = { from: from, to: to, k: 'dep', s: '' };
    if (o) for (var k in o) d[k] = o[k];
    return d;
  };

  /* ---------------------------------------------------------------- code */
  var JAVA_RE = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(@[A-Za-z_]\w*)|\b(public|private|protected|class|interface|extends|implements|new|return|if|else|for|while|void|final|static|throw|throws|import|package|switch|case|enum|record|this|null|true|false|abstract|instanceof|default|try|catch|super|boolean|int|double|long)\b|\b([A-Z][A-Za-z0-9_]*)\b|\b(\d[\d_.]*)\b/g;

  function javaHtml(src, marks) {
    marks = marks || {};
    var bad = marks.bad || [], good = marks.good || [];
    return src.split('\n').map(function (line, i) {
      var n = i + 1;
      var body = esc(line).replace(JAVA_RE, function (m, c, s, a, k, ty, nu) {
        if (c)  return '<span class="cm">' + c + '</span>';
        if (s)  return '<span class="st">' + s + '</span>';
        if (a)  return '<span class="an">' + a + '</span>';
        if (k)  return '<span class="kw">' + k + '</span>';
        if (ty) return '<span class="ty">' + ty + '</span>';
        if (nu) return '<span class="nu">' + nu + '</span>';
        return m;
      });
      var cls = bad.indexOf(n) > -1 ? ' hl' : good.indexOf(n) > -1 ? ' hg' : '';
      return '<span class="ln' + cls + '">' + (body || ' ') + '</span>';
    }).join('');
  }

  function codeBlock(c) {
    if (!c) return '';
    var tone = c.tone === 'good' ? 'taggood' : c.tone === 'bad' ? 'tagbad' : '';
    return '<div class="scene-code">' +
             '<header><span class="' + tone + '">' + esc(c.file || 'Example.java') + '</span>' +
             '<span class="note">' + esc(c.note || '') + '</span></header>' +
             '<pre><code>' + javaHtml(c.src, c.marks) + '</code></pre>' +
           '</div>';
  }

  /* --------------------------------------------------------------- scene */
  function Scene(wrap, W, H, ns) {
    this.wrap = wrap;
    this.W = W;
    this.H = H;
    this.ns = ns;
    this.canvas = wrap.querySelector('.canvas');
    this.svg = this.canvas.querySelector('svg');
    this.svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    this.nodes = {};
    this.edges = {};
    this.raf = null;

    var self = this;
    this.fit();

    // The wrap can still be unmeasurable when this runs (fonts loading, the
    // page not laid out yet, an ancestor hidden). Watching it means the scene
    // sizes itself the moment it actually gets a width, and on every resize.
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(function () { self.fit(); self.drawEdges(); });
      this.ro.observe(this.wrap);
    } else {
      window.addEventListener('resize', function () { self.fit(); self.drawEdges(); });
      var tries = 0;
      var poll = window.setInterval(function () {
        if (self.fit() || ++tries > 40) window.clearInterval(poll);
      }, 50);
    }
  }

  /* returns true once it has managed to size the canvas */
  Scene.prototype.fit = function () {
    var avail = this.wrap.clientWidth;
    if (!avail) return false;
    var k = Math.min(1, avail / this.W);
    var floor = 0.62;                       // below this the labels stop being readable
    if (k < floor) { k = floor; this.wrap.style.overflowX = 'auto'; }
    else { this.wrap.style.overflowX = 'hidden'; }
    this.canvas.style.transform = 'scale(' + k + ')';
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
    this.wrap.style.height = (this.H * k) + 'px';
    return true;
  };

  Scene.prototype.paint = function (el, d) {
    el.className = 'node t-' + d.t + (d.s ? ' s-' + d.s : '');
    var html = '';
    if (d.em)  html += '<span class="nem">' + d.em + '</span>';
    if (d.tag) html += '<span class="nt">' + esc(d.tag) + '</span>';
    html += '<span class="nl">' + (d.l || '') + '</span>';
    if (d.sub) html += '<span class="ns">' + d.sub + '</span>';
    el.innerHTML = html;
  };

  /* where an arrow between two boxes should touch the first box */
  Scene.prototype.anchor = function (a, b, gap) {
    var ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    var bx = b.x + b.w / 2, by = b.y + b.h / 2;
    var dx = bx - ax, dy = by - ay;
    if (!dx && !dy) return { x: ax, y: ay };
    var sx = dx === 0 ? 1e9 : (a.w / 2) / Math.abs(dx);
    var sy = dy === 0 ? 1e9 : (a.h / 2) / Math.abs(dy);
    var s = Math.min(sx, sy);
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: ax + dx * s + (dx / len) * gap, y: ay + dy * s + (dy / len) * gap };
  };

  Scene.prototype.drawEdges = function () {
    var self = this;
    Object.keys(this.edges).forEach(function (key) {
      var e = self.edges[key];
      var A = self.nodes[e.def.from], B = self.nodes[e.def.to];
      if (!A || !B) return;
      var p = self.anchor(A.cur, B.cur, 4);
      var q = self.anchor(B.cur, A.cur, 9);
      e.el.setAttribute('d', 'M' + p.x.toFixed(1) + ',' + p.y.toFixed(1) +
                             ' L' + q.x.toFixed(1) + ',' + q.y.toFixed(1));
      if (e.label) {
        e.label.setAttribute('x', ((p.x + q.x) / 2).toFixed(1));
        e.label.setAttribute('y', ((p.y + q.y) / 2 - 7).toFixed(1));
      }
    });
  };

  Scene.prototype.render = function (step, instant) {
    var self = this;
    if (this.raf) cancelAnimationFrame(this.raf);

    var want = {};
    step.nodes.forEach(function (n) { want[n.id] = n; });

    // enter + update
    Object.keys(want).forEach(function (id) {
      var d = want[id];
      var rec = self.nodes[id];
      if (!rec) {
        var el = document.createElement('div');
        el.className = 'node';
        self.canvas.appendChild(el);
        rec = { el: el, cur: { x: d.x, y: d.y, w: d.w, h: d.h, o: 0 }, dead: false };
        self.nodes[id] = rec;
      }
      rec.dead = false;
      self.paint(rec.el, d);
      rec.from = { x: rec.cur.x, y: rec.cur.y, w: rec.cur.w, h: rec.cur.h, o: rec.cur.o };
      rec.tgt = { x: d.x, y: d.y, w: d.w, h: d.h, o: 1 };
    });

    // exit
    Object.keys(this.nodes).forEach(function (id) {
      if (want[id]) return;
      var rec = self.nodes[id];
      rec.dead = true;
      rec.from = { x: rec.cur.x, y: rec.cur.y, w: rec.cur.w, h: rec.cur.h, o: rec.cur.o };
      rec.tgt = { x: rec.cur.x, y: rec.cur.y, w: rec.cur.w, h: rec.cur.h, o: 0 };
    });

    // edges — drop the ones this step does not want, keep the rest in place
    var wantEdges = {};
    step.edges.forEach(function (e) { wantEdges[e.from + '>' + e.to + ':' + e.k] = e; });
    Object.keys(this.edges).forEach(function (key) {
      if (wantEdges[key]) return;
      self.edges[key].el.remove();
      if (self.edges[key].label) self.edges[key].label.remove();
      delete self.edges[key];
    });
    Object.keys(wantEdges).forEach(function (key) {
      var def = wantEdges[key];
      var rec = self.edges[key];
      if (!rec) {
        var el = document.createElementNS(SVGNS, 'path');
        self.svg.appendChild(el);
        rec = { el: el, label: null, def: def };
        self.edges[key] = rec;
      }
      rec.def = def;
      rec.el.setAttribute('class', 'edge k-' + def.k + (def.s ? ' e-' + def.s : ''));
      rec.el.setAttribute('marker-end', 'url(#' + self.ns +
        (def.k === 'impl' ? '-impl' : '-' + (def.s === 'break' ? 'break' : def.s === 'good' ? 'good' : def.s === 'bad' ? 'bad' : 'dep')) + ')');
      if (def.label && !rec.label) {
        rec.label = document.createElementNS(SVGNS, 'text');
        rec.label.setAttribute('text-anchor', 'middle');
        self.svg.appendChild(rec.label);
      }
      if (rec.label) {
        rec.label.textContent = def.label || '';
        rec.label.setAttribute('class', 'elabel' +
          (def.s === 'break' ? ' l-break' : def.s === 'good' ? ' l-good' : ''));
      }
    });

    // tween
    var dur = instant ? 0 : DUR;

    function apply(k) {
      Object.keys(self.nodes).forEach(function (id) {
        var rec = self.nodes[id], f = rec.from, g = rec.tgt;
        var x = f.x + (g.x - f.x) * k, y = f.y + (g.y - f.y) * k;
        var w = f.w + (g.w - f.w) * k, h = f.h + (g.h - f.h) * k;
        var o = f.o + (g.o - f.o) * k;
        rec.cur = { x: x, y: y, w: w, h: h, o: o };
        rec.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        rec.el.style.width = w.toFixed(1) + 'px';
        rec.el.style.height = h.toFixed(1) + 'px';
        rec.el.style.opacity = o.toFixed(3);
      });
      self.svg.style.opacity = (0.3 + 0.7 * k).toFixed(3);
      self.drawEdges();
    }

    function settle() {
      Object.keys(self.nodes).forEach(function (id) {
        if (self.nodes[id].dead) { self.nodes[id].el.remove(); delete self.nodes[id]; }
      });
      self.raf = null;
    }

    // No animation: paint the final state now. Never wait for a frame here —
    // requestAnimationFrame does not fire in a hidden tab, and the first paint
    // must not depend on it.
    if (dur === 0) { apply(1); settle(); return; }

    // Paint the starting frame synchronously so the picture is never
    // half-built: newly added edges have no geometry until apply() runs, and
    // requestAnimationFrame can be delayed indefinitely in a hidden tab.
    apply(0);

    var t0 = performance.now();
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      apply(ease(t));
      if (t < 1) self.raf = requestAnimationFrame(frame);
      else settle();
    }
    this.raf = requestAnimationFrame(frame);
  };

  /* ---------------------------------------------------------------- init */
  window.initScene = function (config) {
    var root = document.querySelector(config.mount);
    if (!root) return;

    var steps = config.steps || [];
    if (!steps.length) return;
    var W = config.width || 820, H = config.height || 520;
    var ns = 'sc' + (++uid);

    var markers = ['dep', 'bad', 'break', 'good', 'impl'].map(function (kind) {
      var open = kind === 'impl';
      return '<marker id="' + ns + '-' + kind + '" viewBox="0 0 12 12" refX="10" refY="6" ' +
             'markerWidth="' + (open ? 9 : 7) + '" markerHeight="' + (open ? 9 : 7) + '" orient="auto-start-reverse">' +
             (open
               ? '<path d="M1 1 L10 6 L1 11" class="mk mk-impl" fill="none"/>'
               : '<path d="M1 1 L11 6 L1 11 z" class="mk mk-' + kind + '"/>') +
             '</marker>';
    }).join('');

    root.innerHTML =
      '<div class="stage">' +
        '<div class="stage-head">' +
          '<span class="stepno"></span>' +
          '<span class="steptitle"></span>' +
          '<span class="tone-pill" hidden></span>' +
          '<div class="dots"></div>' +
        '</div>' +
        '<div class="canvas-wrap"><div class="canvas"><svg xmlns="' + SVGNS + '"><defs>' + markers + '</defs></svg></div></div>' +
        '<div class="stage-foot">' +
          '<div class="caption"><h4></h4><ul></ul></div>' +
          '<div class="navbtns">' +
            '<button type="button" class="btn ghost prev">‹ Back</button>' +
            '<button type="button" class="btn next">Next ›</button>' +
          '</div>' +
        '</div>' +
        '<div class="stage-codewrap"></div>' +
      '</div>';

    var stage    = root.querySelector('.stage');
    var stepnoEl = root.querySelector('.stepno');
    var titleEl  = root.querySelector('.steptitle');
    var toneEl   = root.querySelector('.tone-pill');
    var dotsEl   = root.querySelector('.dots');
    var capH     = root.querySelector('.caption h4');
    var capUl    = root.querySelector('.caption ul');
    var codeWrap = root.querySelector('.stage-codewrap');
    var prevBtn  = root.querySelector('.prev');
    var nextBtn  = root.querySelector('.next');

    steps.forEach(function (s, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'dot';
      d.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + s.title);
      d.addEventListener('click', function () { go(i); });
      dotsEl.appendChild(d);
    });

    var scene = new Scene(root.querySelector('.canvas-wrap'), W, H, ns);
    var at = 0;

    function go(i, instant) {
      at = Math.max(0, Math.min(steps.length - 1, i));
      var s = steps[at];

      stepnoEl.textContent = 'Step ' + (at + 1) + ' / ' + steps.length;
      titleEl.textContent = s.title;

      if (s.tone) {
        toneEl.hidden = false;
        toneEl.textContent = s.tone === 'bad' ? 'problem' : s.tone === 'good' ? 'resolved' : s.tone;
        toneEl.className = 'tone-pill tone-' + s.tone;
      } else {
        toneEl.hidden = true;
      }

      Array.prototype.forEach.call(dotsEl.children, function (d, di) {
        d.classList.toggle('on', di === at);
      });

      capH.textContent = s.caption || '';
      capUl.innerHTML = (s.bullets || []).map(function (b) { return '<li>' + b + '</li>'; }).join('');
      codeWrap.innerHTML = codeBlock(s.code);

      prevBtn.disabled = at === 0;
      nextBtn.disabled = at === steps.length - 1;

      scene.render(s, instant);
    }

    prevBtn.addEventListener('click', function () { go(at - 1); });
    nextBtn.addEventListener('click', function () { go(at + 1); });

    stage.tabIndex = 0;
    stage.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); go(at + 1); }
      if (ev.key === 'ArrowLeft')  { ev.preventDefault(); go(at - 1); }
    });

    go(0, true);
  };
})();
