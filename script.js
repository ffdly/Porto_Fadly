/* ============================================================
   Wans. — Animated WebGL Silk Wave Shader + Reveal Interactions.
   ============================================================ */

(function () {
  // ---------- 1. WebGL Silk Wave + Halftone Grain Shader ----------
  const canvas = document.getElementById('shader-bg');
  if (canvas) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (gl) {
      const vertexSource = `
        attribute vec2 a_pos;
        void main() {
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;

      // Flowing metallic copper/terracotta silk ribbons on deep teal-black with subtle Bayer dither
      const fragmentSource = `
        precision mediump float;
        uniform vec2 u_res;
        uniform float u_time;

        // Subtle 4x4 ordered dither matrix for crisp halftone grain texture
        float bayer4(vec2 p) {
          vec2 c = mod(floor(p), 4.0);
          float x = c.x;
          float y = c.y;
          float idx = x + y * 4.0;
          if (idx == 0.0) return 0.0 / 16.0;
          if (idx == 1.0) return 8.0 / 16.0;
          if (idx == 2.0) return 2.0 / 16.0;
          if (idx == 3.0) return 10.0 / 16.0;
          if (idx == 4.0) return 12.0 / 16.0;
          if (idx == 5.0) return 4.0 / 16.0;
          if (idx == 6.0) return 14.0 / 16.0;
          if (idx == 7.0) return 6.0 / 16.0;
          if (idx == 8.0) return 3.0 / 16.0;
          if (idx == 9.0) return 11.0 / 16.0;
          if (idx == 10.0) return 1.0 / 16.0;
          if (idx == 11.0) return 9.0 / 16.0;
          if (idx == 12.0) return 15.0 / 16.0;
          if (idx == 13.0) return 7.0 / 16.0;
          if (idx == 14.0) return 13.0 / 16.0;
          return 5.0 / 16.0;
        }

        void main() {
          vec2 uv = gl_FragCoord.xy / u_res.xy;
          vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);

          float t = u_time * 0.14;

          // Broad organic domain warping for wide metallic silk drapes
          vec2 q = p * 0.85;
          q.x += 0.45 * sin(q.y * 1.65 + t * 0.9);
          q.y += 0.42 * cos(q.x * 1.45 - t * 0.75);

          float waveA = sin(q.x * 1.9 + q.y * 1.5 + t * 0.8);
          float waveB = cos(q.x * 1.3 - q.y * 1.8 - t * 0.6);

          // Broad smooth ribbons with subtle specular ridge
          float silkMask = smoothstep(-0.35, 0.75, waveA * 0.65 + waveB * 0.45);
          float ridge = pow(max(0.0, 1.0 - abs(waveA - 0.25 * waveB)), 3.2);
          float fineEdge = pow(max(0.0, 1.0 - abs(sin(q.x * 1.55 - q.y * 1.9 + t * 0.5))), 6.0);

          // Deep teal-black base palette (high contrast for cream/coral text)
          vec3 colBg = vec3(0.020, 0.048, 0.060);
          vec3 colTeal = vec3(0.036, 0.092, 0.112);

          // Rich dark bronze / terracotta / warm copper highlights
          vec3 colBronze = vec3(0.28, 0.10, 0.07);
          vec3 colCopper = vec3(0.62, 0.25, 0.18);
          vec3 colCream = vec3(0.95, 0.68, 0.56);

          vec3 col = mix(colBg, colTeal, smoothstep(0.0, 1.0, silkMask) * 0.85);
          col = mix(col, colBronze, smoothstep(0.15, 0.95, ridge) * 0.95);
          col += colCopper * pow(ridge, 2.0) * 0.56;
          col += colCream * fineEdge * 0.26;

          // Subtle diagonal silk glow keeping left/right text zones calm
          float band = smoothstep(0.68, 0.0, abs((uv.y - 0.52) + 0.28 * (uv.x - 0.5) - 0.12 * sin(t)));
          col += colCopper * band * 0.12;

          // Soft vignette
          float vig = 1.0 - 0.42 * dot(p * 0.62, p * 0.62);
          col *= clamp(vig, 0.52, 1.0);

          // Crisp halftone/dither grain on lit silk areas
          float dither = (bayer4(gl_FragCoord.xy * 0.72) - 0.5) * 0.07;
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          col += dither * smoothstep(0.03, 0.28, lum);

          gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `;

      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vs = compile(gl.VERTEX_SHADER, vertexSource);
      const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);

      if (vs && fs) {
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const posLoc = gl.getAttribLocation(program, 'a_pos');
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const resLoc = gl.getUniformLocation(program, 'u_res');
          const timeLoc = gl.getUniformLocation(program, 'u_time');

          function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.floor(window.innerWidth * dpr);
            canvas.height = Math.floor(window.innerHeight * dpr);
            gl.viewport(0, 0, canvas.width, canvas.height);
          }

          window.addEventListener('resize', resize);
          resize();

          const start = performance.now();
          function render(now) {
            const elapsed = (now - start) * 0.001;
            gl.uniform2f(resLoc, canvas.width, canvas.height);
            gl.uniform1f(timeLoc, elapsed);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
            requestAnimationFrame(render);
          }
          requestAnimationFrame(render);
        }
      }
    }
  }

  // ---------- 2. Subtle Scroll Reveal ----------
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealItems.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- 3. Sticky Navbar Scroll State & Active Link Spy ----------
  const navOuter = document.getElementById('nav-outer');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const spySections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function updateNavOnScroll() {
    if (navOuter) {
      navOuter.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    if (!spySections.length) return;
    const scrollPos = window.scrollY + 180;
    let currentId = spySections[0].id;
    spySections.forEach((sec) => {
      if (sec.offsetTop <= scrollPos) {
        currentId = sec.id;
      }
    });
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${currentId}`);
    });
  }

  window.addEventListener('scroll', updateNavOnScroll, { passive: true });
  updateNavOnScroll();

  // ---------- 4. Project Category Tabs & Horizontal Carousel ----------
  const tabs = Array.from(document.querySelectorAll('.category-tab'));
  const panels = Array.from(document.querySelectorAll('.projects-track'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');

  function getActivePanel() {
    return panels.find((panel) => !panel.hidden) || panels[0];
  }

  function updateCarouselButtons() {
    const active = getActivePanel();
    if (!active || !prevBtn || !nextBtn) return;
    const maxScroll = Math.max(0, active.scrollWidth - active.clientWidth);
    prevBtn.disabled = active.scrollLeft <= 2;
    nextBtn.disabled = maxScroll <= 2 || active.scrollLeft >= maxScroll - 2;
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-category');
      tabs.forEach((t) => {
        const selected = t === tab;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', String(selected));
      });
      panels.forEach((panel) => {
        const match = panel.getAttribute('data-panel') === target;
        panel.hidden = !match;
        panel.classList.toggle('is-active', match);
        if (match) {
          panel.scrollLeft = 0;
        }
      });
      requestAnimationFrame(updateCarouselButtons);
    });
  });

  if (prevBtn && nextBtn) {
    prevBtn.addEventListener('click', () => {
      const active = getActivePanel();
      if (!active) return;
      const step = Math.min(484, Math.max(280, active.clientWidth * 0.75));
      active.scrollBy({ left: -step, behavior: 'smooth' });
    });
    nextBtn.addEventListener('click', () => {
      const active = getActivePanel();
      if (!active) return;
      const step = Math.min(484, Math.max(280, active.clientWidth * 0.75));
      active.scrollBy({ left: step, behavior: 'smooth' });
    });
  }

  panels.forEach((panel) => {
    panel.addEventListener('scroll', updateCarouselButtons, { passive: true });

    // Smooth mouse drag-to-scroll on desktop without breaking links
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;

    panel.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target.closest('a, button')) return;
      isDown = true;
      moved = false;
      startX = e.pageX - panel.offsetLeft;
      startScroll = panel.scrollLeft;
      panel.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const x = e.pageX - panel.offsetLeft;
      const walk = x - startX;
      if (Math.abs(walk) > 4) moved = true;
      panel.scrollLeft = startScroll - walk * 1.15;
    });

    window.addEventListener('mouseup', () => {
      if (!isDown) return;
      isDown = false;
      panel.classList.remove('is-dragging');
    });

    panel.addEventListener('click', (e) => {
      if (moved) {
        e.preventDefault();
        moved = false;
      }
    });
  });

  window.addEventListener('resize', updateCarouselButtons);
  updateCarouselButtons();
})();
