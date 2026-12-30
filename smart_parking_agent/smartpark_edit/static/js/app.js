
    let rows = 10, cols = 14;
    let start = { r: 1, c: 1 }, goal = { r: 8, c: 12 };
    let grid = [];
    let currentMode = null;
    let isRunning = false;
    let treeZoom = 0.85;
    let lastTreeData = null;
    let treeVisibleKeys = null;
    let treeAnimationToken = 0;
    let searchRunToken = 0;

    const ALGO_INFO = {
      bfs: { name: 'Breadth-First Search', type: 'UNINFORMED', desc: 'Explores level by level. Ignores terrain costs (assumes cost = 1).' },
      dfs: { name: 'Depth-First Search', type: 'UNINFORMED', desc: 'Explores deep branches first. Non-optimal paths.' },
      astar: { name: 'A* Search', type: 'INFORMED', desc: 'Uses path cost and an admissible heuristic to find a minimum-cost route.' },
      idastar: { name: 'IDA* Search', type: 'INFORMED', desc: 'Uses iterative deepening over f-cost thresholds with a depth-first search to find a minimum-cost route.' }
    };

    function getRoughCost() {
      const input = document.getElementById('rough-cost-input');
      const raw = input.value.trim();
      if (raw === '') { input.value = '5'; updateRoughCostLabels(); return 5; }
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 1) {
        throw new Error('Rough terrain cost must be a positive integer (1 or greater).');
      }
      return value;
    }

    function updateRoughCostLabels() {
      const input = document.getElementById('rough-cost-input');
      const value = input.value.trim() === '' ? 5 : Number(input.value);
      const label = Number.isInteger(value) && value >= 1 ? String(value) : (input.value.trim() === '' ? '5' : input.value);
      document.getElementById('rough-cost-label').textContent = label;
      document.getElementById('rough-cost-legend').textContent = label;
    }

    function initGrid(keepData = false) {
      const oldGrid = grid;
      grid = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (keepData && oldGrid[r]?.[c]) ? oldGrid[r][c] : 'empty')
      );
      if (start.r >= rows) start.r = rows - 1;
      if (start.c >= cols) start.c = cols - 1;
      if (goal.r >= rows) goal.r = rows - 1;
      if (goal.c >= cols) goal.c = cols - 1;
      grid[start.r][start.c] = 'empty';
      grid[goal.r][goal.c] = 'empty';
      renderGrid();
    }

    const CELL_SIZE = 54;
    const CAR_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" class="cell-icon car-icon" aria-hidden="true"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.08 3.11H5.77L6.85 7zM19 17H5v-5h14v5z"/><circle cx="7.5" cy="14.5" r="1.5"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>`;
    const FLAG_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" class="cell-icon flag-icon" aria-hidden="true"><path d="M6 3a1 1 0 0 1 1 1v1h11.382a1 1 0 0 1 .894 1.447L17.618 9.764a1 1 0 0 0 0 .894l1.658 3.317A1 1 0 0 1 18.382 15H7v5a1 1 0 1 1-2 0V4a1 1 0 0 1 1-1z"/></svg>`;

    function renderAxes() {
      const colsEl = document.getElementById('grid-cols-axis');
      const rowsEl = document.getElementById('grid-rows-axis');
      if (!colsEl || !rowsEl) return;
      colsEl.style.gridTemplateColumns = `repeat(${cols}, ${CELL_SIZE}px)`;
      rowsEl.style.gridTemplateRows = `repeat(${rows}, ${CELL_SIZE}px)`;
      colsEl.innerHTML = Array.from({ length: cols }, (_, c) => `<span>${c}</span>`).join('');
      rowsEl.innerHTML = Array.from({ length: rows }, (_, r) => `<span>${r}</span>`).join('');
    }

    const PARKED_CAR_COLORS = [
      { body: '#3b82f6', roof: '#93c5fd', trim: '#1d4ed8' }, // blue
      { body: '#f59e0b', roof: '#fde68a', trim: '#b45309' }, // yellow
      { body: '#ef4444', roof: '#fca5a5', trim: '#b91c1c' }, // red
      { body: '#f1f5f9', roof: '#ffffff', trim: '#64748b' }, // white
      { body: '#60a5fa', roof: '#bfdbfe', trim: '#2563eb' }  // sky
    ];

    function getParkedCarSvg(r, c) {
      const palette = PARKED_CAR_COLORS[(r * 7 + c * 13) % PARKED_CAR_COLORS.length];
      return `<svg class="parked-car-svg" viewBox="0 0 40 58" aria-hidden="true">
        <ellipse cx="20" cy="30" rx="14" ry="25" fill="rgba(0,0,0,0.42)"/>
        <rect x="4.5" y="17" width="3.5" height="7" rx="1.5" fill="${palette.trim}"/>
        <rect x="32" y="17" width="3.5" height="7" rx="1.5" fill="${palette.trim}"/>
        <rect x="8" y="4" width="24" height="48" rx="9" fill="${palette.body}" stroke="${palette.trim}" stroke-width="1.6"/>
        <rect x="10.5" y="12" width="19" height="30" rx="5.5" fill="#0f172a"/>
        <rect x="12" y="19" width="16" height="14.5" rx="3.5" fill="${palette.roof}"/>
        <rect x="10.5" y="6" width="5.5" height="3" rx="1.4" fill="#fef9c3"/>
        <rect x="24" y="6" width="5.5" height="3" rx="1.4" fill="#fef9c3"/>
        <rect x="10.5" y="47" width="5.5" height="2.6" rx="1.3" fill="#f87171"/>
        <rect x="24" y="47" width="5.5" height="2.6" rx="1.3" fill="#f87171"/>
        <path d="M12 19 Q20 15 28 19" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>
      </svg>`;
    }

    
    let carDriveTimer = null;

    function getStartCarSvg(extraClass = 'start-car-svg') {
      return `<svg class="${extraClass}" viewBox="0 0 40 58" aria-hidden="true">
        <ellipse cx="20" cy="30" rx="14" ry="25" fill="rgba(0,0,0,0.45)"/>
        <rect x="4.5" y="17" width="3.5" height="7" rx="1.5" fill="#15803d"/>
        <rect x="32" y="17" width="3.5" height="7" rx="1.5" fill="#15803d"/>
        <rect x="8" y="4" width="24" height="48" rx="9" fill="#22c55e" stroke="#dcfce7" stroke-width="1.8"/>
        <rect x="10.5" y="12" width="19" height="30" rx="5.5" fill="#0f172a"/>
        <rect x="12" y="19" width="16" height="14.5" rx="3.5" fill="#86efac"/>
        <rect x="10.5" y="6" width="5.5" height="3" rx="1.4" fill="#fef9c3"/>
        <rect x="24" y="6" width="5.5" height="3" rx="1.4" fill="#fef9c3"/>
        <rect x="10.5" y="47" width="5.5" height="2.6" rx="1.3" fill="#f87171"/>
        <rect x="24" y="47" width="5.5" height="2.6" rx="1.3" fill="#f87171"/>
        <path d="M12 19 Q20 15 28 19" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.3"/>
      </svg>`;
    }

    function stopMovingCar() {
      if (carDriveTimer) {
        clearTimeout(carDriveTimer);
        carDriveTimer = null;
      }
      const gridEl = document.getElementById('parking-grid');
      if (gridEl) {
        const overlay = gridEl.querySelector('.moving-car-overlay');
        if (overlay) overlay.remove();
        gridEl.querySelectorAll('.cell.start.is-driving').forEach(el => el.classList.remove('is-driving'));
      }
    }

    function animateCarAlongPath(path, runToken) {
      stopMovingCar();
      const gridEl = document.getElementById('parking-grid');
      if (!gridEl || !Array.isArray(path) || path.length < 2) return;

      const startCell = gridEl.querySelector(`.cell.start`);
      if (startCell) startCell.classList.add('is-driving');

      const overlay = document.createElement('div');
      overlay.className = 'moving-car-overlay is-active';
      overlay.innerHTML = `<span class="moving-car-pulse"></span><span class="moving-car-pulse moving-car-pulse-2"></span>${getStartCarSvg('moving-car-svg')}`;
      gridEl.appendChild(overlay);

      const getCellPose = (i) => {
        const pt = path[i];
        const cell = gridEl.querySelector(`.cell[data-r="${pt.r}"][data-c="${pt.c}"]`);
        if (!cell) return null;
        const cellRect = cell.getBoundingClientRect();
        const currentGridRect = gridEl.getBoundingClientRect();
        const x = (cellRect.left - currentGridRect.left) + cellRect.width / 2;
        const y = (cellRect.top - currentGridRect.top) + cellRect.height / 2;

        let angle = 0;
        if (i + 1 < path.length) {
          const nxt = path[i + 1];
          const dr = nxt.r - pt.r;
          const dc = nxt.c - pt.c;
          if (dc > 0) angle = 90;
          else if (dc < 0) angle = -90;
          else if (dr > 0) angle = 180;
          else angle = 0;
        } else if (i > 0) {
          const prev = path[i - 1];
          const dr = pt.r - prev.r;
          const dc = pt.c - prev.c;
          if (dc > 0) angle = 90;
          else if (dc < 0) angle = -90;
          else if (dr > 0) angle = 180;
          else angle = 0;
        }
        return { x, y, angle };
      };

      const startPose = getCellPose(0);
      if (!startPose) return;

      // Place the car directly inside the start cell with no transition from (0, 0).
      overlay.style.transition = 'none';
      overlay.style.transform = `translate(${startPose.x}px, ${startPose.y}px) rotate(${startPose.angle}deg)`;
      overlay.getBoundingClientRect();

      const getCarStepMs = () => {
        const sliderVal = Number(document.getElementById('speed-slider')?.value ?? 50);
        // 1% (slowest) -> 800ms per cell, 50% -> ~315ms, 100% (fastest) -> 90ms per cell
        return Math.round(800 - ((sliderVal - 1) / 99) * 710);
      };

      requestAnimationFrame(() => {
        if (runToken !== searchRunToken) return;
        let idx = 1;
        const moveStep = () => {
          if (runToken !== searchRunToken) {
            stopMovingCar();
            return;
          }
          if (idx >= path.length) {
            carDriveTimer = null;
            return;
          }
          const stepMs = getCarStepMs();
          overlay.style.transition = `transform ${Math.max(70, stepMs - 20)}ms linear`;
          const pose = getCellPose(idx);
          if (!pose) return;
          overlay.style.transform = `translate(${pose.x}px, ${pose.y}px) rotate(${pose.angle}deg)`;
          idx++;
          if (idx < path.length) {
            carDriveTimer = setTimeout(moveStep, stepMs);
          } else {
            carDriveTimer = null;
          }
        };

        moveStep();
      });
    }

    function renderGrid() {
      const container = document.getElementById('parking-grid');
      container.style.gridTemplateColumns = `repeat(${cols}, ${CELL_SIZE}px)`;
      container.innerHTML = '';
      renderAxes();

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = document.createElement('div');
          cell.className = 'cell';
          if (r === 0) cell.classList.add('edge-top');
          if (r === rows - 1) cell.classList.add('edge-bottom');
          if (c === 0) cell.classList.add('edge-left');
          if (c === cols - 1) cell.classList.add('edge-right');
          cell.dataset.r = r;
          cell.dataset.c = c;

          const type = grid[r][c];
          if (r === start.r && c === start.c) {
            cell.classList.add('start');
            cell.innerHTML = `<span class="lot-marker lot-marker-s start-s-label">S</span><span class="start-car-pulse"></span><span class="start-car-pulse start-car-pulse-2"></span>${getStartCarSvg()}`;
          } else if (r === goal.r && c === goal.c) {
            cell.classList.add('goal');
            cell.innerHTML = `<span class="lot-marker lot-marker-p">P</span>`;
          } else if (type === 'rough') {
            cell.classList.add('rough');
            cell.innerHTML = `<svg class="rough-warning-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2L2.4 20h19.2L12 3.2z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.2" stroke-linejoin="round"/><rect x="11" y="9.2" width="2" height="5.8" rx="1" fill="#1e293b"/><circle cx="12" cy="17.2" r="1.15" fill="#1e293b"/></svg>`;
          } else if (type === 'obstacle') {
            cell.classList.add('wall');
            cell.innerHTML = getParkedCarSvg(r, c);
          } else {
            cell.innerHTML = '';
          }

          cell.addEventListener('click', () => handleCellClick(r, c));
          container.appendChild(cell);
        }
      }

      document.getElementById('grid-stat').textContent = `${rows} × ${cols}`;
      const pgs = document.getElementById('parking-grid-size'); if (pgs) pgs.textContent = `${rows} × ${cols}`;
      const coordChip = document.getElementById('coordinate-chip'); if (coordChip) coordChip.textContent = `${rows} ROWS × ${cols} COLS`;
      document.getElementById('cell-count').textContent = `${rows * cols} CELLS`;
      document.getElementById('start-position').textContent = `(${start.r}, ${start.c})`;
      document.getElementById('goal-position').textContent = `(${goal.r}, ${goal.c})`;
    }

    function handleCellClick(r, c) {
      if (isRunning || !currentMode) return;
      const isStartCell = r === start.r && c === start.c;
      const isGoalCell = r === goal.r && c === goal.c;
      let changed = false;

      if (currentMode === 'start') {
        if (isGoalCell) return;
        start = { r, c };
        grid[r][c] = 'empty';
        changed = true;
      } else if (currentMode === 'goal') {
        if (isStartCell) return;
        goal = { r, c };
        grid[r][c] = 'empty';
        changed = true;
      } else {
        if (isStartCell || isGoalCell) return;
        if (currentMode === 'rough') { grid[r][c] = 'rough'; changed = true; }
        else if (currentMode === 'obstacle') { grid[r][c] = 'obstacle'; changed = true; }
        else if (currentMode === 'erase') { grid[r][c] = 'empty'; changed = true; }
      }
      if (!changed) return;
      clearSearchVisuals();
      renderGrid();
    }

    function syncToolbarActiveState() {
      const toolbar = document.getElementById('edit-toolbar');
      if (!toolbar) return;
      toolbar.classList.toggle('is-active-selection', Boolean(currentMode));
    }

    function clearToolbarSelection() {
      currentMode = null;
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      syncToolbarActiveState();
    }

    function clearSearchVisuals() {
      stopMovingCar();
      treeAnimationToken++;
      searchRunToken++;
      isRunning = false;
      treeVisibleKeys = null;
      treeZoom = 0.85;
      document.getElementById('zoom-label').textContent = '85%';
      document.querySelectorAll('.cell').forEach(el => el.classList.remove('explored', 'path'));
      document.getElementById('tree-viewport').innerHTML = '<div class="tree-empty">Run an algorithm to generate and visualize its Search Tree.</div>';
      document.getElementById('tree-node-count').textContent = '';
      lastTreeData = null;
      document.getElementById('result-algorithm').textContent = '—';
      document.getElementById('result-status').textContent = 'AWAITING RUN';
      ['metric-status','metric-cost','metric-length','metric-expanded','metric-time','metric-frontier'].forEach(id => {
        document.getElementById(id).textContent = '—';
      });
      document.getElementById('path-sequence').textContent = 'No path generated yet.';
      const optBannerC = document.getElementById('optimal-banner');
      const optTitleC = document.getElementById('optimal-banner-title');
      const optCostC = document.getElementById('optimal-cost');
      const optLenC = document.getElementById('optimal-length');
      if (optBannerC) optBannerC.hidden = true;
      closePathModal();
      const pmAlgo = document.getElementById('path-modal-algo');
      const pmCost = document.getElementById('path-modal-cost');
      const pmLen = document.getElementById('path-modal-length');
      if (pmAlgo) pmAlgo.textContent = '—';
      if (pmCost) pmCost.textContent = '—';
      if (pmLen) pmLen.textContent = '—';
      if (optTitleC) optTitleC.textContent = 'Optimal Path Found!';
      if (optCostC) optCostC.textContent = '—';
      if (optLenC) optLenC.textContent = '—';
      document.getElementById('comparison-body').innerHTML = '<tr><td colspan="5">No comparison yet. Click <strong>Compare All</strong> to begin.</td></tr>';
      document.getElementById('analysis-content').innerHTML = `
        <div class="section-kicker">AI RECOMMENDATION & VERDICT</div>
        <h3>Which algorithm should we use and why?</h3>
        <p id="analysis-text" style="color:var(--muted); font-size:0.88rem; margin-top:0.25rem;">Click <strong>Run comparison</strong> to evaluate all four algorithms on the current environment and get a data-backed recommendation.</p>`;
      closeTreePanel();
    }

    async function runAlgorithm(type) {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          algorithm: type, grid, rows, cols, start, goal, roughCost: getRoughCost()
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Search request failed');
      return data;
    }

    function openTreePanel() {
      document.getElementById('tree-panel').classList.add('is-open');
      document.getElementById('tree-toggle-btn').setAttribute('aria-expanded', 'true');
    }

    function closeTreePanel() {
      document.getElementById('tree-panel').classList.remove('is-open');
      document.getElementById('tree-toggle-btn').setAttribute('aria-expanded', 'false');
    }


    function centerTreeViewport() {
      const viewport = document.getElementById('tree-viewport');
      requestAnimationFrame(() => {
        // Keep the whole drawing centered whenever zoom changes or the tree is redrawn.
        viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
        viewport.scrollTop = Math.max(0, (viewport.scrollHeight - viewport.clientHeight) / 2);
      });
    }

    function followTreeGrowth() {
      const viewport = document.getElementById('tree-viewport');
      requestAnimationFrame(() => {
        // During step-by-step construction, follow the newest/deepest level.
        viewport.scrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
      });
    }

    function renderSearchTree(res, visibleKeys = null, followGrowth = false, newestKeys = null) {
      lastTreeData = res;
      treeVisibleKeys = visibleKeys ? new Set(visibleKeys) : null;
      const viewport = document.getElementById('tree-viewport');
      const key = (r, c) => `${r},${c}`;
      const pathKeys = new Set((res.path || []).map(p => key(p.r, p.c)));
      const startKey = key(start.r, start.c);
      const goalKey = key(goal.r, goal.c);
      const parent = res.parent || {};
      const allowed = visibleKeys ? new Set(visibleKeys) : null;
      const showFinalPath = pathKeys.size > 0;
      const nodesMap = new Map();
      const rootNode = { id: startKey, r: start.r, c: start.c, children: [], depth: 0 };
      nodesMap.set(startKey, rootNode);
      const allKeys = Object.keys(parent);
      if (!allowed) {
        (res.exploredOrder || []).forEach(n => allKeys.push(key(n.r, n.c)));
        pathKeys.forEach(k => allKeys.push(k));
      }
      [...new Set(allKeys)].forEach(k => {
        if (k === startKey || (allowed && !allowed.has(k))) return;
        const [r, c] = k.split(',').map(Number);
        nodesMap.set(k, { id: k, r, c, children: [], depth: 0 });
      });
      nodesMap.forEach((node, k) => {
        if (k === startKey) return;
        const p = parent[k];
        if (!p) return;
        const parentNode = nodesMap.get(key(p.r, p.c));
        if (parentNode) parentNode.children.push(node);
      });
      nodesMap.forEach(node => node.children.sort((a,b) => {
        const order = new Map((res.exploredOrder || []).map((n,i) => [key(n.r,n.c),i]));
        return (order.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.id) ?? Number.MAX_SAFE_INTEGER);
      }));

      let leafCounter = 0;
      const nodeSpacingX = 68, levelHeightY = 78;
      function layoutTree(node, depth) {
        node.depth = depth;
        if (!node.children.length) { node.x = leafCounter * nodeSpacingX + 36; leafCounter++; }
        else {
          node.children.forEach(child => layoutTree(child, depth + 1));
          node.x = (node.children[0].x + node.children[node.children.length - 1].x) / 2;
        }
        node.y = depth * levelHeightY + 34;
      }
      layoutTree(rootNode, 0);
      let maxDepth = 0;
      nodesMap.forEach(n => { maxDepth = Math.max(maxDepth, n.depth); });
      const contentWidth = Math.max(520, leafCounter * nodeSpacingX + 72);
      const contentHeight = Math.max(280, (maxDepth + 1) * levelHeightY + 64);
      document.getElementById('tree-node-count').textContent = `(${nodesMap.size} nodes · Depth ${maxDepth})`;

      let edgesSvg = '', nodesSvg = '';
      nodesMap.forEach(node => node.children.forEach(child => {
        const dx = child.x - node.x, dy = child.y - node.y;
        const length = Math.max(1, Math.hypot(dx, dy));
        const ux = dx / length, uy = dy / length;
        const radius = 16;
        const isPathEdge = showFinalPath && pathKeys.has(node.id) && pathKeys.has(child.id);
        const isNew = newestKeys && newestKeys.has(child.id);
        const edgeClass = `tree-edge${isNew ? ' is-emerging' : ''}${isPathEdge ? ' is-path-edge' : ''}`;
        const edgeColor = isPathEdge ? '#16a34a' : '#64748b';
        edgesSvg += `<line class="${edgeClass}" x1="${node.x + ux * radius}" y1="${node.y + uy * radius}" x2="${child.x - ux * radius}" y2="${child.y - uy * radius}" stroke="${edgeColor}" stroke-width="${isPathEdge ? 3.5 : 1.8}" stroke-linecap="round" style="${isNew ? `stroke-dasharray:${length};stroke-dashoffset:${length};` : ''}" />`;
      }));
      nodesMap.forEach(node => {
        const isStart = node.id === startKey, isGoal = node.id === goalKey;
        const isPath = showFinalPath && pathKeys.has(node.id);
        const isExpanded = (res.exploredOrder || []).some(e => key(e.r,e.c) === node.id);
        const isNew = newestKeys && newestKeys.has(node.id);
        let fill = '#1e293b', stroke = '#64748b', textColor = '#f8fafc';
        if (isStart) { fill = '#2563eb'; stroke = '#1d4ed8'; textColor = '#fff'; }
        else if (isGoal) { fill = '#16a34a'; stroke = '#15803d'; textColor = '#fff'; }
        else if (isPath) { fill = '#22c55e'; stroke = '#15803d'; textColor = '#052e16'; }
        else if (isExpanded) { fill = '#0284c7'; stroke = '#38bdf8'; textColor = '#fff'; }
        const score = res.type === 'astar' || res.type === 'idastar'
          ? `f:${Number.isFinite(res.fScore?.[node.id]) ? res.fScore[node.id] : '-'}`
          : `g:${Number.isFinite(res.gScore?.[node.id]) ? res.gScore[node.id] : '-'}`;
        const pObj = parent[node.id];
        const pNode = pObj ? nodesMap.get(key(pObj.r, pObj.c)) : null;
        const offsetX = (isNew && pNode) ? (pNode.x - node.x) : 0;
        const offsetY = (isNew && pNode) ? (pNode.y - node.y) : 0;
        const pulseSvg = isGoal ? `<circle r="16" class="tree-goal-pulse" fill="none" stroke="#16a34a" stroke-width="2.5" /><circle r="16" class="tree-goal-pulse tree-goal-pulse-2" fill="none" stroke="#22c55e" stroke-width="2" />` : '';
        nodesSvg += `<g class="tree-node${isNew ? ' is-emerging' : ''}${isPath ? ' is-path-node' : ''}" transform="translate(${node.x}, ${node.y})">
          <g class="tree-node-inner" style="${isNew ? `--from-x:${offsetX}px;--from-y:${offsetY}px;` : ''}">
            ${pulseSvg}
            <circle r="16" fill="${fill}" stroke="${stroke}" stroke-width="${isPath || isGoal || isStart ? 2.4 : 1.7}" />
            <text y="-2" text-anchor="middle" font-size="8.5" font-weight="700" fill="${textColor}" font-family="monospace">(${node.r},${node.c})</text>
            <text y="8" text-anchor="middle" font-size="7.5" fill="${textColor}">${score}</text>
          </g>
        </g>`;
      });
      const svgWidth = contentWidth * treeZoom, svgHeight = contentHeight * treeZoom;
      viewport.innerHTML = `<svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${contentWidth} ${contentHeight}" xmlns="http://www.w3.org/2000/svg">${edgesSvg}${nodesSvg}</svg>`;
      if (followGrowth) followTreeGrowth();
      else centerTreeViewport();
    }

    async function animateSearchTree(res) {
      const token = ++treeAnimationToken;
      const key = (r,c) => `${r},${c}`;
      const startKey = key(start.r,start.c);
      const childrenByParent = new Map();
      Object.entries(res.parent || {}).forEach(([child,p]) => {
        const pk = key(p.r,p.c);
        if (!childrenByParent.has(pk)) childrenByParent.set(pk, []);
        childrenByParent.get(pk).push(child);
      });
      const visible = new Set([startKey]);
      renderSearchTree(res, visible, true, new Set([startKey]));
      const expanded = res.exploredOrder || [];
      for (const step of expanded) {
        if (token !== treeAnimationToken || !document.getElementById('tree-panel').classList.contains('is-open')) return;
        const speedVal = Number(document.getElementById('tree-speed-slider')?.value ?? document.getElementById('speed-slider').value);
        const speed = Math.max(40, 520 - speedVal * 4.6);
        const parentKey = key(step.r,step.c);
        const newest = new Set();
        (childrenByParent.get(parentKey) || []).forEach(child => {
          if (!visible.has(child)) newest.add(child);
          visible.add(child);
        });
        visible.add(parentKey);
        renderSearchTree(res, visible, true, newest);
        await new Promise(resolve => setTimeout(resolve, speed));
      }
      // Reveal all final path nodes (including goal) with green highlight & pulse
      const finalNew = new Set();
      (res.path || []).forEach(p => {
        const pk = key(p.r, p.c);
        if (!visible.has(pk)) finalNew.add(pk);
        visible.add(pk);
      });
      renderSearchTree(res, visible, true, finalNew);
    }

    async function visualize(type) {
      if (isRunning) return;
      isRunning = true;
      clearSearchVisuals();
      const runToken = ++searchRunToken;
      isRunning = true;
      let res;
      try { res = await runAlgorithm(type); } catch (err) { isRunning = false; alert(err.message); return; }
      if (runToken !== searchRunToken) return;
      const animate = document.getElementById('animation-toggle').checked;
      const speed = 105 - document.getElementById('speed-slider').value;
      lastTreeData = res;
      treeVisibleKeys = null;

      if (animate) {
        for (const node of res.exploredOrder) {
          if ((node.r === start.r && node.c === start.c) || (node.r === goal.r && node.c === goal.c)) continue;
          document.querySelector(`.cell[data-r="${node.r}"][data-c="${node.c}"]`)?.classList.add('explored');
          await new Promise(r => setTimeout(r, speed * 0.3));
          if (runToken !== searchRunToken) return;
        }
      } else {
        res.exploredOrder.forEach(node => {
          if (!(node.r === start.r && node.c === start.c) && !(node.r === goal.r && node.c === goal.c)) {
            document.querySelector(`.cell[data-r="${node.r}"][data-c="${node.c}"]`)?.classList.add('explored');
          }
        });
      }

      res.path.forEach(node => {
        if (!(node.r === start.r && node.c === start.c) && !(node.r === goal.r && node.c === goal.c)) {
          document.querySelector(`.cell[data-r="${node.r}"][data-c="${node.c}"]`)?.classList.add('path');
        }
      });

      document.getElementById('result-algorithm').textContent = `— ${ALGO_INFO[type].name}`;
      document.getElementById('result-status').textContent = res.found ? 'SUCCESS' : 'NO PATH';
      document.getElementById('metric-status').textContent = res.found ? 'Found' : 'Blocked';
      document.getElementById('metric-cost').textContent = (type === 'bfs' || type === 'dfs') ? '-' : (res.found ? res.totalCost : '∞');
      document.getElementById('metric-length').textContent = res.found ? `${res.path.length - 1} steps` : '0';
      document.getElementById('metric-expanded').textContent = res.expanded;
      document.getElementById('metric-time').textContent = `${res.time} ms`;
      document.getElementById('metric-frontier').innerHTML = `${res.peakMemoryNodes} nodes<br>(${res.memoryKB} KB)`;
      const optBanner = document.getElementById('optimal-banner');
      const optTitle = document.getElementById('optimal-banner-title');
      const optCost = document.getElementById('optimal-cost');
      const optLen = document.getElementById('optimal-length');
      if (optBanner) optBanner.hidden = !res.found;
      if (optTitle) optTitle.textContent = res.found ? 'Optimal Path Found!' : 'No Path Found';
      if (optCost) optCost.textContent = (type === 'bfs' || type === 'dfs') ? '-' : (res.found ? res.totalCost : '∞');
      if (optLen) optLen.textContent = res.found ? `${res.path.length - 1}` : '0';
      document.getElementById('path-sequence').textContent = res.found
        ? res.path.map(p => `(${p.r},${p.c})`).join(' → ')
        : 'No valid path exists.';
      const pmAlgoV = document.getElementById('path-modal-algo');
      const pmCostV = document.getElementById('path-modal-cost');
      const pmLenV = document.getElementById('path-modal-length');
      if (pmAlgoV) pmAlgoV.textContent = ALGO_INFO[type].name;
      if (pmCostV) pmCostV.textContent = (type === 'bfs' || type === 'dfs') ? '-' : (res.found ? res.totalCost : '∞');
      if (pmLenV) pmLenV.textContent = res.found ? `${res.path.length - 1} steps` : '0';

      if (res.found && Array.isArray(res.path) && res.path.length > 1) {
        animateCarAlongPath(res.path, runToken);
      }
      if (runToken === searchRunToken) isRunning = false;
    }

    async function compareAll() {
      const compareToken = searchRunToken;
      let results;
      try {
        const response = await fetch('/api/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grid, rows, cols, start, goal, roughCost: getRoughCost() })
        });
        results = await response.json();
        if (compareToken !== searchRunToken) return;
        if (!response.ok) throw new Error(results.error || 'Comparison failed');
      } catch (err) { alert(err.message); return; }
      const { bfs, dfs, astar, idastar } = results;
      const tbody = document.getElementById('comparison-body');
      tbody.innerHTML = `
        <tr><td>Path Found</td><td>${bfs.found ? 'Yes' : 'No'}</td><td>${dfs.found ? 'Yes' : 'No'}</td><td>${astar.found ? 'Yes' : 'No'}</td><td>${idastar.found ? 'Yes' : 'No'}</td></tr>
        <tr><td>Solution Cost</td><td>-</td><td>-</td><td>${astar.found ? astar.totalCost : '∞'}</td><td>${idastar.found ? idastar.totalCost : '∞'}</td></tr>
        <tr><td>Path Length (Steps)</td><td>${bfs.found ? bfs.path.length - 1 : 0}</td><td>${dfs.found ? dfs.path.length - 1 : 0}</td><td>${astar.found ? astar.path.length - 1 : 0}</td><td>${idastar.found ? idastar.path.length - 1 : 0}</td></tr>
        <tr><td>Expanded Nodes</td><td>${bfs.expanded}</td><td>${dfs.expanded}</td><td>${astar.expanded}</td><td>${idastar.expanded}</td></tr>
        <tr><td>Memory Usage</td><td>${bfs.peakMemoryNodes} nodes (~${bfs.memoryKB} KB)</td><td>${dfs.peakMemoryNodes} nodes (~${dfs.memoryKB} KB)</td><td>${astar.peakMemoryNodes} nodes (~${astar.memoryKB} KB)</td><td>${idastar.peakMemoryNodes} nodes (~${idastar.memoryKB} KB)</td></tr>
        <tr><td>Execution Time</td><td>${bfs.time} ms</td><td>${dfs.time} ms</td><td>${astar.time} ms</td><td>${idastar.time} ms</td></tr>
      `;

      const analysisContainer = document.getElementById('analysis-content');
      if (!astar.found) {
        analysisContainer.innerHTML = `
          <div class="section-kicker">AI RECOMMENDATION & VERDICT</div>
          <h3>No Valid Route Found</h3>
          <p style="color:var(--muted); font-size:0.88rem; margin-top:0.25rem;">
            The parking spot is completely surrounded by obstacles. All four algorithms exhausted every reachable cell without finding a path. Remove some obstacles and try again.
          </p>
        `;
        return;
      }

      const costSavedVsBFS = bfs.totalCost - astar.totalCost;
      const nodesSavedVsBFS = bfs.expanded - astar.expanded;
      const memSavedVsBFS = bfs.peakMemoryNodes - astar.peakMemoryNodes;

      analysisContainer.innerHTML = `
        <div class="recommendation-badge">★ RECOMMENDED METHOD: A* SEARCH </div>
        <h3>Why is A* Search the best choice for this environment?</h3>
        <ul class="analysis-reasons">
          <li><strong>Optimal Cost Efficiency:</strong> A* achieved the lowest possible total cost of <strong>${astar.totalCost}</strong>${costSavedVsBFS > 0 ? ` (saving <strong>${costSavedVsBFS} cost units</strong> compared to BFS's ${bfs.totalCost} by avoiding high-cost rough roads)` : ' (matching the minimum cost path)'}, whereas DFS produced a sub-optimal cost of <strong>${dfs.totalCost}</strong> across <strong>${dfs.path.length - 1} steps</strong>.</li>
          <li><strong>Fewer Expanded Nodes (Faster Decision):</strong> Guided by the Manhattan heuristic, A* expanded only <strong>${astar.expanded} nodes</strong>${nodesSavedVsBFS > 0 ? ` — <strong>${nodesSavedVsBFS} fewer nodes</strong> than BFS (${bfs.expanded} nodes)` : ''}, focusing exploration directly toward the parking spot instead of searching blindly in all directions.</li>
          <li><strong>Balanced Memory Footprint:</strong> A* required <strong>${astar.peakMemoryNodes} nodes (~${astar.memoryKB} KB)</strong> in memory${memSavedVsBFS > 0 ? `, which is more memory-efficient than BFS (${bfs.peakMemoryNodes} nodes)` : ''}, while still guaranteeing optimality. IDA* also guarantees minimum cost while using iterative deepening to keep its search memory relatively low. DFS (${dfs.peakMemoryNodes} nodes) sacrifices by exploring deep, non-optimal detours.</li>
        </ul>
      `;
    }

    // Event Listeners
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const clickedMode = btn.dataset.mode;
        if (currentMode === clickedMode) {
          clearToolbarSelection();
          return;
        }
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = clickedMode;
        syncToolbarActiveState();
      });
    });

    document.addEventListener('click', e => {
      if (!e.target.isConnected) return;
      if (!e.target.closest('#edit-toolbar') && !e.target.closest('.grid-wrap')) {
        clearToolbarSelection();
      }
    });

    document.getElementById('rough-cost-input').addEventListener('input', () => {
      updateRoughCostLabels();
      clearSearchVisuals();
    });
    document.getElementById('rough-cost-input').addEventListener('blur', e => {
      if (e.target.value.trim() === '') e.target.value = '5';
      updateRoughCostLabels();
    });
    document.getElementById('algorithm-select').addEventListener('change', e => {
      const info = ALGO_INFO[e.target.value];
      const nameEl = document.getElementById('algo-name');
      const typeEl = document.getElementById('algo-type');
      const descEl = document.getElementById('algo-description');
      if (nameEl) nameEl.textContent = info.name;
      if (typeEl) typeEl.textContent = info.type;
      if (descEl) descEl.textContent = info.desc;
    });
    document.getElementById('speed-slider').addEventListener('input', e => {
      document.getElementById('speed-value').textContent = `${e.target.value}%`;
    });
    document.getElementById('zoom-in-btn').addEventListener('click', () => {
      treeZoom = Math.min(2, +(treeZoom + 0.1).toFixed(2));
      document.getElementById('zoom-label').textContent = `${Math.round(treeZoom * 100)}%`;
      if (lastTreeData) renderSearchTree(lastTreeData, treeVisibleKeys);
    });
    document.getElementById('zoom-out-btn').addEventListener('click', () => {
      treeZoom = Math.max(0.3, +(treeZoom - 0.1).toFixed(2));
      document.getElementById('zoom-label').textContent = `${Math.round(treeZoom * 100)}%`;
      if (lastTreeData) renderSearchTree(lastTreeData, treeVisibleKeys);
    });
    document.getElementById('randomize-btn').addEventListener('click', () => {
      clearSearchVisuals();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r === start.r && c === start.c) || (r === goal.r && c === goal.c)) continue;
          const rand = Math.random();
          grid[r][c] = rand < 0.15 ? 'rough' : rand < 0.25 ? 'obstacle' : 'empty';
        }
      }
      renderGrid();
    });
    document.getElementById('clear-search-btn').addEventListener('click', () => {
      clearToolbarSelection();
      clearSearchVisuals();
    });
    document.getElementById('reset-btn').addEventListener('click', () => { start = { r: 1, c: 1 }; goal = { r: rows - 2, c: cols - 2 }; clearSearchVisuals(); initGrid(false); });
    document.getElementById('tree-toggle-btn').addEventListener('click', () => {
      const panel = document.getElementById('tree-panel');
      if (panel.classList.contains('is-open')) closeTreePanel();
      else { openTreePanel(); if (lastTreeData) animateSearchTree(lastTreeData); }
    });
    document.getElementById('tree-close-btn').addEventListener('click', closeTreePanel);
    document.getElementById('run-btn').addEventListener('click', () => {
      clearToolbarSelection();
      visualize(document.getElementById('algorithm-select').value);
    });
    document.getElementById('run-all-btn').addEventListener('click', compareAll);
    document.getElementById('compare-btn').addEventListener('click', compareAll);


    document.getElementById('cost-dec-btn')?.addEventListener('click', () => {
      const input = document.getElementById('rough-cost-input');
      const val = Math.max(1, (parseInt(input.value, 10) || 5) - 1);
      input.value = String(val);
      updateRoughCostLabels();
      clearSearchVisuals();
    });
    document.getElementById('cost-inc-btn')?.addEventListener('click', () => {
      const input = document.getElementById('rough-cost-input');
      const val = (parseInt(input.value, 10) || 5) + 1;
      input.value = String(val);
      updateRoughCostLabels();
      clearSearchVisuals();
    });


    document.getElementById('tree-speed-slider')?.addEventListener('input', e => {
      document.getElementById('tree-speed-value').textContent = `${e.target.value}%`;
    });
    document.getElementById('tree-replay-btn')?.addEventListener('click', () => {
      if (lastTreeData) {
        openTreePanel();
        animateSearchTree(lastTreeData);
      }
    });

    function openPathModal() {
      const modal = document.getElementById('path-modal');
      if (!modal) return;
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
    }

    function closePathModal() {
      const modal = document.getElementById('path-modal');
      if (!modal) return;
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
    }

    document.getElementById('optimal-view-path-btn')?.addEventListener('click', openPathModal);
    document.getElementById('path-modal-close-btn')?.addEventListener('click', closePathModal);
    document.getElementById('path-modal')?.addEventListener('click', e => {
      if (e.target.id === 'path-modal') closePathModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closePathModal();
    });
    document.getElementById('copy-path-btn')?.addEventListener('click', async () => {
      const text = document.getElementById('path-sequence')?.textContent || '';
      const btn = document.getElementById('copy-path-btn');
      try {
        await navigator.clipboard.writeText(text);
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = orig; }, 1400);
        }
      } catch (_) {}
    });
    // Initialize
    updateRoughCostLabels();
    document.getElementById('algorithm-select').dispatchEvent(new Event('change'));
    initGrid(false);
    document.getElementById('randomize-btn').click();
  