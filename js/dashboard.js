/* BuildCore Intelligence — Dashboard charts (simulated CABA/GBA data) */

(function () {
  'use strict';

  const { BuildCore } = window;
  if (!BuildCore) return;

  const dashboard = document.querySelector('.intelligence-dashboard');
  if (!dashboard) return;

  const CONFIG = {
    colors: {
      accent: '#a88863',
      accentFill: 'rgba(168, 136, 99, 0.15)',
      axis: '#e4e1db',
      label: '#5c6775',
      labelMuted: '#8a939e',
      value: '#1a2433'
    },
    chart: {
      minWidth: 280,
      maxWidth: 900,
      resizeDebounce: 150,
      intersect: { threshold: 0.25, rootMargin: '0px 0px -32px 0px' },
      fontFamily: 'Source Sans 3, sans-serif'
    },
    price: {
      data: [
        { zone: 'Palermo', price: 3200 },
        { zone: 'Belgrano', price: 2850 },
        { zone: 'Recoleta', price: 3500 },
        { zone: 'Caballito', price: 2100 },
        { zone: 'Villa Crespo', price: 1950 },
        { zone: 'San Isidro', price: 2400 },
        { zone: 'Tigre', price: 1800 },
        { zone: 'La Plata', price: 1200 }
      ],
      animation: {
        staggerMs: 193,
        durationMs: 2100,
        labelDelayMs: 1400
      }
    },
    projection: {
      years: ['2024', '2025', '2026', '2027', '2028'],
      values: [100, 108, 115, 122, 128],
      valueMin: 95,
      valueRange: 40,
      animation: {
        lineDurationMs: 1100,
        pointStaggerMs: 120,
        pointDelayMs: 400,
        valueDelayMs: 520,
        totalMs: 1600
      }
    },
    demand: {
      intersect: { threshold: 0.3 }
    }
  };

  const fmtNumber = new Intl.NumberFormat('es-AR');
  const reducedMotion = BuildCore.prefersReducedMotion;

  function applyCssVariables() {
    const { animation } = CONFIG.price;
    dashboard.style.setProperty('--price-bar-stagger', `${animation.staggerMs}ms`);
    dashboard.style.setProperty('--price-bar-duration', `${animation.durationMs}ms`);
    dashboard.style.setProperty('--price-label-delay', `${animation.labelDelayMs}ms`);
  }

  function getChartWidth(container, fallback) {
    const width = container?.clientWidth || fallback;
    return Math.max(CONFIG.chart.minWidth, Math.min(width, CONFIG.chart.maxWidth));
  }

  function nextFrame() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  function createChartState() {
    return {
      played: reducedMotion,
      complete: reducedMotion,
      animating: false
    };
  }

  function markAnimationEnd(state, onEnd) {
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      state.animating = false;
      state.complete = true;
      onEnd?.();
    };
  }

  function renderPriceChart(container, grown) {
    if (!container) return;

    const { data } = CONFIG.price;
    const { colors, chart } = CONFIG;
    const totalWidth = getChartWidth(container, 640);
    const isCompact = totalWidth < 480;
    const barWidth = isCompact
      ? Math.max(24, Math.floor((totalWidth - 120) / data.length) - 12)
      : 48;
    const gap = isCompact ? 12 : 24;
    const chartHeight = isCompact ? 220 : 280;
    const padding = {
      top: 20,
      right: 16,
      bottom: isCompact ? 72 : 60,
      left: isCompact ? 52 : 70
    };
    const maxPrice = Math.max(...data.map((d) => d.price));
    const labelSize = isCompact ? 9 : 11;
    const baseline = padding.top + chartHeight;
    const rectClass = grown ? 'bar-chart__rect bar-chart__rect--grown' : 'bar-chart__rect bar-chart__rect--collapsed';
    const svgHeight = chartHeight + padding.top + padding.bottom;

    const bars = data.map((d, i) => {
      const barH = (d.price / maxPrice) * chartHeight;
      const x = padding.left + i * (barWidth + gap);
      const y = padding.top + chartHeight - barH;
      const labelClass = grown ? 'bar-chart__label-value is-visible' : 'bar-chart__label-value';

      return `<g class="bar-chart__bar">
        <rect class="${rectClass}" x="${x}" y="${y}" width="${barWidth}" height="${barH}" data-bar-index="${i}" rx="3" fill="${colors.accent}" opacity="0.85"/>
        <text x="${x + barWidth / 2}" y="${baseline + 16}" text-anchor="middle" fill="${colors.label}" font-size="${labelSize}" font-family="${chart.fontFamily}">${d.zone}</text>
        <text class="${labelClass}" x="${x + barWidth / 2}" y="${y - 8}" text-anchor="middle" fill="${colors.value}" font-size="${labelSize}" font-weight="600" font-family="${chart.fontFamily}" font-variant-numeric="tabular-nums">USD ${fmtNumber.format(d.price)}</text>
      </g>`;
    }).join('');

    container.innerHTML = `<svg viewBox="0 0 ${totalWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Precio promedio por metro cuadrado por zona" preserveAspectRatio="xMidYMid meet">
      ${bars}
      <line x1="${padding.left}" y1="${baseline}" x2="${totalWidth - padding.right}" y2="${baseline}" stroke="${colors.axis}" stroke-width="1"/>
      <text x="20" y="${padding.top + chartHeight / 2}" text-anchor="middle" fill="${colors.labelMuted}" font-size="10" font-family="${chart.fontFamily}" transform="rotate(-90, 20, ${padding.top + chartHeight / 2})">USD/m²</text>
    </svg>`;
  }

  function renderProjectionChart(container, complete) {
    if (!container) return;

    const { years, values, valueMin, valueRange } = CONFIG.projection;
    const { colors, chart } = CONFIG;
    const w = getChartWidth(container, 480);
    const h = w < 400 ? 200 : 220;
    const pad = { t: 20, r: 16, b: 40, l: w < 400 ? 40 : 50 };
    const chartW = w - pad.l - pad.r;
    const chartH = h - pad.t - pad.b;
    const floorY = pad.t + chartH;

    const points = values.map((v, i) => ({
      x: pad.l + (i / (values.length - 1)) * chartW,
      y: pad.t + chartH - ((v - valueMin) / valueRange) * chartH,
      v
    }));

    const areaPath = `M ${points[0].x},${floorY} ${points.map((p) => `L ${p.x},${p.y}`).join(' ')} L ${points[points.length - 1].x},${floorY} Z`;
    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');

    const hidden = complete ? '' : ' projection-chart__hidden';
    const visible = complete ? ' projection-chart__point--visible' : '';
    const areaVisible = complete ? ' projection-chart__area--visible' : '';

    const markers = points.map((p, i) => `
      <circle class="projection-chart__point${hidden}${visible}" cx="${p.x}" cy="${p.y}" r="4" fill="${colors.accent}"/>
      <text class="projection-chart__year" x="${p.x}" y="${h - 12}" text-anchor="middle" fill="${colors.labelMuted}" font-size="11" font-family="${chart.fontFamily}">${years[i]}</text>
      <text class="projection-chart__value${hidden}${visible}" x="${p.x}" y="${p.y - 12}" text-anchor="middle" fill="${colors.value}" font-size="10" font-weight="600" font-family="${chart.fontFamily}">+${p.v - 100}%</text>
    `).join('');

    container.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Proyección de valorización 2024-2028" preserveAspectRatio="xMidYMid meet">
      <path class="projection-chart__area${hidden}${areaVisible}" d="${areaPath}" fill="${colors.accentFill}"/>
      <path class="projection-chart__line" d="${linePath}" fill="none" stroke="${colors.accent}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${markers}
    </svg>`;

    if (!complete) {
      prepareProjectionLine(container);
    }
  }

  function prepareProjectionLine(container) {
    const line = container.querySelector('.projection-chart__line');
    if (!line?.getTotalLength) return;

    const length = line.getTotalLength();
    line.style.strokeDasharray = String(length);
    line.style.strokeDashoffset = String(length);
  }

  async function animatePriceChart(container, state) {
    const rects = container.querySelectorAll('.bar-chart__rect');
    if (!rects.length) return;

    const { staggerMs, durationMs, labelDelayMs } = CONFIG.price.animation;
    state.animating = true;
    const finish = markAnimationEnd(state);
    const maxDelay = (rects.length - 1) * staggerMs + durationMs;

    await nextFrame();

    rects.forEach((rect) => {
      const delay = Number(rect.dataset.barIndex || 0) * staggerMs;
      rect.style.transitionDelay = `${delay}ms`;
      rect.classList.replace('bar-chart__rect--collapsed', 'bar-chart__rect--grown');
    });

    container.querySelectorAll('.bar-chart__label-value').forEach((label) => {
      const rect = label.closest('.bar-chart__bar')?.querySelector('.bar-chart__rect');
      const delay = Number(rect?.dataset.barIndex || 0) * staggerMs + labelDelayMs;
      label.style.transitionDelay = `${delay}ms`;
      label.classList.add('is-visible');
    });

    rects[rects.length - 1].addEventListener('transitionend', (e) => {
      if (e.propertyName === 'transform') finish();
    }, { once: true });

    setTimeout(finish, maxDelay);
  }

  async function animateProjectionChart(container, state) {
    const { lineDurationMs, pointStaggerMs, pointDelayMs, valueDelayMs, totalMs } =
      CONFIG.projection.animation;

    state.animating = true;
    const finish = markAnimationEnd(state);

    const line = container.querySelector('.projection-chart__line');
    const area = container.querySelector('.projection-chart__area');

    await nextFrame();

    if (line) {
      line.style.transition = `stroke-dashoffset ${lineDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
      line.style.strokeDashoffset = '0';
    }

    if (area) {
      area.classList.remove('projection-chart__hidden');
      area.classList.add('projection-chart__area--visible');
    }

    container.querySelectorAll('.projection-chart__point').forEach((el, i) => {
      el.style.transitionDelay = `${i * pointStaggerMs + pointDelayMs}ms`;
      el.classList.remove('projection-chart__hidden');
      el.classList.add('projection-chart__point--visible');
    });

    container.querySelectorAll('.projection-chart__value').forEach((el, i) => {
      el.style.transitionDelay = `${i * pointStaggerMs + valueDelayMs}ms`;
      el.classList.remove('projection-chart__hidden');
      el.classList.add('projection-chart__point--visible');
    });

    setTimeout(finish, totalMs);
  }

  function initDemandBars() {
    const fills = document.querySelectorAll('.demand-item__fill');
    if (!fills.length) return;

    if (reducedMotion) {
      fills.forEach((fill) => {
        fill.style.width = `${fill.dataset.width}%`;
      });
      return;
    }

    fills.forEach((fill) => {
      fill.style.width = '0%';
    });

    BuildCore.observeOnce(
      fills,
      (fill) => {
        fill.style.width = `${fill.dataset.width}%`;
      },
      CONFIG.demand.intersect
    );
  }

  function initCharts() {
    applyCssVariables();

    const priceChart = document.getElementById('price-chart');
    const projectionChart = document.getElementById('projection-chart');
    const priceChartPanel = priceChart?.closest('.chart-panel');

    const priceState = createChartState();
    const projectionState = createChartState();

    const renderAll = () => {
      if (!priceState.animating) {
        renderPriceChart(priceChart, priceState.complete);
      }
      if (!projectionState.animating) {
        renderProjectionChart(projectionChart, projectionState.complete);
      }
    };

    renderAll();

    const debouncedRender = BuildCore.debounce(renderAll, CONFIG.chart.resizeDebounce);
    const chartContainers = [priceChart, projectionChart].filter(Boolean);

    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(debouncedRender);
      chartContainers.forEach((el) => resizeObserver.observe(el));
    } else {
      window.addEventListener('resize', debouncedRender, { passive: true });
    }

    if (reducedMotion) return;

    const scrollTargets = [];
    if (priceChartPanel) {
      scrollTargets.push({
        target: priceChartPanel,
        play: () => {
          priceState.played = true;
          animatePriceChart(priceChart, priceState);
        },
        state: priceState
      });
    }
    if (projectionChart) {
      scrollTargets.push({
        target: projectionChart,
        play: () => {
          projectionState.played = true;
          animateProjectionChart(projectionChart, projectionState);
        },
        state: projectionState
      });
    }

    BuildCore.observeOnce(
      scrollTargets.map((item) => item.target),
      (target) => {
        const item = scrollTargets.find((entry) => entry.target === target);
        if (!item || item.state.played) return;
        item.play();
      },
      CONFIG.chart.intersect
    );
  }

  BuildCore.onReady(() => {
    initCharts();
    initDemandBars();
  });
})();
