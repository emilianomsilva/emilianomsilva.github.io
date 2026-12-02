import * as THREE from '/vendor/three.module.min.js';

const stage = document.getElementById('globe-stage');
const canvas = document.getElementById('globe-canvas');
const tooltip = document.getElementById('globe-tooltip');
const svgFallback = document.getElementById('globe-svg-fallback');
const dataScript = document.getElementById('globe-data');

if (stage && canvas && dataScript) {
  const reducedMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  let globeData = { highlightedIso: [], pins: [] };
  try {
    globeData = JSON.parse(dataScript.textContent || '{}');
  } catch (_) {
    globeData = { highlightedIso: [], pins: [] };
  }

  function enableFallback() {
    canvas.hidden = true;
    if (tooltip) tooltip.hidden = true;
    if (svgFallback) svgFallback.hidden = false;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (_) {
    enableFallback();
  }

  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 0, 5.15);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.35));
    const keyLight = new THREE.DirectionalLight(0xf6f8fb, 1.15);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd5dce6, 0.85);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    // Center initially on the Americas (Brazil, Colombia, Suriname, Canada)
    globeGroup.rotation.set(0.24, -0.26, 0);
    scene.add(globeGroup);

    const GLOBE_RADIUS = 1.32;

    // Subtle #937C00 gold orbital halo
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(GLOBE_RADIUS + 0.08, 0.005, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x937C00, transparent: true, opacity: 0.28 })
    );
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = 0.22;
    scene.add(orbitRing);

    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.06
    });
    const sphereMesh = new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48),
      sphereMat
    );
    globeGroup.add(sphereMesh);

    function drawCountriesTexture(geojson) {
      const W = 2048;
      const H = 1024;
      const texCanvas = document.createElement('canvas');
      texCanvas.width = W;
      texCanvas.height = H;
      const ctx = texCanvas.getContext('2d');

      // Crisp cool-slate ocean
      ctx.fillStyle = '#F5F7FA';
      ctx.fillRect(0, 0, W, H);

      // Subtle slate-silver graticule lines (every 30 deg)
      ctx.strokeStyle = 'rgba(96, 110, 128, 0.16)';
      ctx.lineWidth = 1;
      for (let lon = -150; lon <= 150; lon += 30) {
        const x = ((lon + 180) / 360) * W;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        const y = ((90 - lat) / 180) * H;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      const highlighted = new Set((globeData.highlightedIso || []).map(String));

      function traceRing(ring) {
        if (!ring || !ring.length) return;
        for (let i = 0; i < ring.length; i++) {
          const [lon, lat] = ring[i];
          const x = ((lon + 180) / 360) * W;
          const y = ((90 - lat) / 180) * H;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            // Avoid horizontal wrap artifacts across antimeridian
            const prevLon = ring[i - 1][0];
            if (Math.abs(lon - prevLon) > 180) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
      }

      function renderFeature(feature, isHighlight) {
        const geom = feature.geometry;
        if (!geom) return;

        ctx.beginPath();
        if (geom.type === 'Polygon') {
          geom.coordinates.forEach(traceRing);
        } else if (geom.type === 'MultiPolygon') {
          geom.coordinates.forEach((poly) => poly.forEach(traceRing));
        }

        if (isHighlight) {
          ctx.fillStyle = '#244166';
          ctx.strokeStyle = '#162A44';
          ctx.lineWidth = 1.6;
        } else {
          ctx.fillStyle = '#D5DCE5';
          ctx.strokeStyle = '#F5F7FA';
          ctx.lineWidth = 1.0;
        }
        ctx.fill('evenodd');
        ctx.stroke();
      }

      // Draw regular countries first, then highlighted countries on top
      const features = geojson.features || [];
      features.forEach((f) => {
        if (!highlighted.has(String(f.id))) renderFeature(f, false);
      });
      features.forEach((f) => {
        if (highlighted.has(String(f.id))) renderFeature(f, true);
      });

      const texture = new THREE.CanvasTexture(texCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      sphereMat.map = texture;
      sphereMat.needsUpdate = true;
    }

    fetch('/vendor/world-countries.json')
      .then((res) => {
        if (!res.ok) throw new Error('Map load failed');
        return res.json();
      })
      .then(drawCountriesTexture)
      .catch(enableFallback);

    /* ---------------------------------------------------------------------- */
    /* 3D Location Pins (hover displays only the location name)               */
    /* ---------------------------------------------------------------------- */
    function latLonToVector3(lat, lon, radius) {
      const phi = ((lon + 180) * Math.PI) / 180;
      const theta = ((90 - lat) * Math.PI) / 180;
      return new THREE.Vector3(
        -radius * Math.sin(theta) * Math.cos(phi),
        radius * Math.cos(theta),
        radius * Math.sin(theta) * Math.sin(phi)
      );
    }

    const pinHandles = [];
    const pinHitTargets = [];
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8);
    const headGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const pulseGeo = new THREE.RingGeometry(0.045, 0.062, 24);
    const hitGeo = new THREE.SphereGeometry(0.14, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const upVec = new THREE.Vector3(0, 1, 0);

    (globeData.pins || []).forEach((pin, idx) => {
      const surfacePos = latLonToVector3(pin.lat, pin.lon, GLOBE_RADIUS);
      const normal = surfacePos.clone().normalize();

      const anchor = new THREE.Group();
      anchor.position.copy(surfacePos);
      anchor.quaternion.setFromUnitVectors(upVec, normal);
      globeGroup.add(anchor);

      const stemMat = new THREE.MeshStandardMaterial({
        color: 0x8c701b,
        metalness: 0.65,
        roughness: 0.35
      });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.045;
      anchor.add(stem);

      const headMat = new THREE.MeshStandardMaterial({
        color: 0x937C00,
        emissive: new THREE.Color(0x52410d),
        emissiveIntensity: 0.3,
        metalness: 0.68,
        roughness: 0.26
      });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.092;
      anchor.add(head);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xc2a138,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      pulse.rotation.x = -Math.PI / 2;
      pulse.position.y = 0.006;
      anchor.add(pulse);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.y = 0.06;
      hit.userData.pinIndex = idx;
      anchor.add(hit);
      pinHitTargets.push(hit);

      pinHandles.push({
        idx,
        pin,
        anchor,
        head,
        headMat,
        pulse,
        pulseMat,
        scale: 1
      });
    });

    /* ---------------------------------------------------------------------- */
    /* Sizing, Pointer Dragging & Hover Tooltip                               */
    /* ---------------------------------------------------------------------- */
    function updateSize() {
      const rect = stage.getBoundingClientRect();
      const size = Math.max(180, Math.round(rect.width || 300));
      camera.aspect = 1;
      camera.updateProjectionMatrix();
      renderer.setSize(size, size, false);
    }

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(stage);
    updateSize();

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-9, -9);

    let hoveredPinIdx = -1;
    let isPointerInside = false;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let isVisible = true;
    let animFrameId = null;
    let time = 0;

    function setPointerNDC(event) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function pickPin() {
      if (!isPointerInside) return -1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(pinHitTargets, false);
      if (!hits.length) return -1;

      // Ignore pins on the far hemisphere of the globe
      for (const hit of hits) {
        const idx = hit.object.userData.pinIndex;
        const worldPos = new THREE.Vector3();
        pinHandles[idx].anchor.getWorldPosition(worldPos);
        const toCam = new THREE.Vector3().subVectors(camera.position, worldPos).normalize();
        const outward = worldPos.clone().normalize();
        if (outward.dot(toCam) > 0.05) {
          return idx;
        }
      }
      return -1;
    }

    canvas.addEventListener('pointerenter', (event) => {
      isPointerInside = true;
      setPointerNDC(event);
    });

    canvas.addEventListener('pointerleave', () => {
      isPointerInside = false;
      hoveredPinIdx = -1;
      if (tooltip) tooltip.hidden = true;
    });

    canvas.addEventListener('pointerdown', (event) => {
      isDragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
    });

    window.addEventListener('pointermove', (event) => {
      if (!isDragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      globeGroup.rotation.y += dx * 0.0075;
      globeGroup.rotation.x = Math.max(-1.05, Math.min(1.05, globeGroup.rotation.x + dy * 0.0075));
      lastX = event.clientX;
      lastY = event.clientY;
    });

    window.addEventListener('pointerup', () => {
      isDragging = false;
    });

    canvas.addEventListener('pointermove', (event) => {
      if (isDragging) return;
      isPointerInside = true;
      setPointerNDC(event);
      hoveredPinIdx = pickPin();
      canvas.style.cursor = hoveredPinIdx !== -1 ? 'pointer' : 'grab';
    });

    const worldVec = new THREE.Vector3();
    function updateTooltip() {
      if (!tooltip) return;
      if (hoveredPinIdx === -1) {
        tooltip.hidden = true;
        return;
      }

      const handle = pinHandles[hoveredPinIdx];
      handle.head.getWorldPosition(worldVec);
      worldVec.project(camera);

      const width = stage.clientWidth || 300;
      const height = stage.clientHeight || 300;
      const px = (worldVec.x * 0.5 + 0.5) * width;
      const py = (-worldVec.y * 0.5 + 0.5) * height;

      tooltip.textContent = handle.pin.label;
      tooltip.hidden = false;
      tooltip.style.left = `${Math.min(Math.max(px, 64), width - 64).toFixed(1)}px`;
      tooltip.style.top = `${Math.min(Math.max(py, 30), height - 10).toFixed(1)}px`;
    }

    function renderLoop() {
      if (!isVisible) {
        animFrameId = null;
        return;
      }
      animFrameId = window.requestAnimationFrame(renderLoop);
      time += 0.025;

      if (!reducedMotionMQ.matches && !isDragging && hoveredPinIdx === -1) {
        globeGroup.rotation.y += 0.0022;
      }

      pinHandles.forEach((p, idx) => {
        const isHovered = idx === hoveredPinIdx;
        const targetScale = isHovered ? 1.55 : 1.0;
        p.scale += (targetScale - p.scale) * 0.2;
        p.head.scale.setScalar(p.scale);

        if (!reducedMotionMQ.matches) {
          const wave = ((time * 0.7 + idx * 0.45) % 1);
          p.pulse.scale.setScalar(1 + wave * 1.15);
          p.pulseMat.opacity = isHovered ? 0.9 : (1 - wave) * 0.55;
        }
      });

      updateTooltip();
      renderer.render(scene, camera);
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible && animFrameId === null) {
          renderLoop();
        }
      });
    }, { threshold: 0.05 });

    observer.observe(stage);
    renderLoop();
  }
}
