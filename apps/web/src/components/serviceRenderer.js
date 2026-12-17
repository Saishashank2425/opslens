import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function mountScene(host) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-6, 6, 4.5, -4.5, 0.1, 60);
  camera.position.set(10, 11, 10);
  camera.lookAt(0, 0.35, 0);
  const world = new T.Group();
  scene.add(world, new T.HemisphereLight(0xffffff, 0x96baff, 1.85));
  const sun = new T.DirectionalLight(0xfffaff, 2.4);
  sun.position.set(-3, 9, 5);
  scene.add(sun);

  const metal = (color) => new T.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.18 });
  const bright = (color) => new T.MeshBasicMaterial({ color });
  const silver = metal(0xe5efff);
  const dark = metal(0x123592);
  const blue = metal(0x2866ef);
  const white = bright(0xffffff);
  const slab = new RoundedBoxGeometry(1.53, 0.25, 1.53, 3, 0.08);
  const disk = new T.CylinderGeometry(1, 1, 0.32, 64);
  const led = new T.SphereGeometry(0.047, 10, 8);
  function add(parent, geo, material, x, y, z) {
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const nodes = [
    ["Database", 0, 0, 0], ["Payments", -2.7, 2.7, 1],
    ["Inventory", 2.7, -2.7, 1], ["Checkout", -3.6, -1.8, 2],
    ["Storefront", 3.6, 1.8, 3],
  ].map(([name, x, z, depth]) => {
    const stack = new T.Group();
    world.add(stack);
    stack.position.set(x, 0, z);
    const light = bright(0x12f6bf);
    const core = metal(0x1754db);
    const base = add(world, new RoundedBoxGeometry(1.95, .16, 1.95, 3, .07), silver, x, -.08, z);
    base.scale.setScalar(depth ? 1 : 1.23);
    const shadow = add(world, new T.CircleGeometry(depth ? 1.28 : 1.62, 48),
      new T.MeshBasicMaterial({ color: 0x7497e8, transparent: true, opacity: .14 }), x, -.18, z);
    shadow.rotation.x = -Math.PI / 2;
    for (let i = 0; i < (depth ? 3 : 4); i++) {
      const y = .2 + i * (depth ? .31 : .39);
      add(stack, depth ? slab : disk, depth ? (i === 2 ? silver : blue) : core, 0, y, 0);
      if (depth) {
        add(stack, new T.BoxGeometry(1.31, .13, .025), dark, 0, y, .76);
        for (let j = 0; j < 3; j++) add(stack, led, light, -.51 + j * .14, y, .78);
        for (let j = 0; j < 6; j++) add(stack, new T.BoxGeometry(.03, .075, .015), silver, .12 + j * .08, y, .78);
      } else {
        add(stack, new T.CylinderGeometry(.96, .96, .06, 64), i === 3 ? silver : white, 0, y + .18, 0);
      }
    }
    const ring = add(stack, new T.TorusGeometry(depth ? .28 : .48, .038, 8, 48), depth ? core : blue, 0, depth ? .96 : 1.6, 0);
    ring.rotation.x = Math.PI / 2;
    const label = document.createElement("span");
    label.textContent = name;
    host.append(label);
    return { stack, label, core, light, depth };
  });

  const links = [[0,1],[0,2],[1,3],[2,3],[3,4]].map(([a,b]) => {
    const start = nodes[a].stack.position.clone();
    const end = nodes[b].stack.position.clone();
    const middle = start.clone().lerp(end, .5);
    // Route the storefront connection around the database.
    if (a === 3) middle.set(-1.1, .05, 2.1);
    const path = new T.CatmullRomCurve3([start, middle, end]);
    const line = add(world, new T.TubeGeometry(path, 64, .026, 8), bright(0x709cff), 0, 0, 0);
    const packet = add(world, new T.SphereGeometry(.085, 12, 8), bright(0x134cff), 0, 0, 0);
    return { path, packet, line, depth: nodes[a].depth };
  });
  host.prepend(renderer.domElement);
  let failed = false, paused = false, visible = true, frame, start = 0, target = 0;
  const projected = new T.Vector3();
  function draw(now) {
    const time = paused ? 0 : now / 1000;
    world.rotation.y = paused ? 0 : world.rotation.y * .94 + .06 * (target + .055 * Math.sin(time * .6));
    const reached = (depth) => failed && (paused || now - start >= depth * 470);
    nodes.forEach(({ stack, light, core, depth, label }, i) => {
      stack.position.y = .065 + .055 * Math.sin(time * 1.65 + i);
      light.color.set(reached(depth) ? 0xff702f : 0x12f6bf);
      core.color.set(reached(depth) ? (depth ? 0xff9021 : 0xed3c29) : 0x1754db);
      label.classList.toggle("at-risk", reached(depth));
    });
    links.forEach(({ path, packet, line, depth }) => {
      path.getPointAt((time * .43 + depth * .33) % 1, packet.position);
      line.material.color.set(reached(depth) ? 0xff894a : 0x709cff);
      packet.material.color.set(reached(depth) ? 0xee4614 : 0x134cff);
    });
    renderer.render(scene, camera);
    for (const { label, stack } of nodes) {
      projected.set(0, 1.9, 0).applyMatrix4(stack.matrixWorld).project(camera);
      label.style.left = (50 + projected.x * 50) + "%";
      label.style.top = (50 - projected.y * 50) + "%";
    }
    if (visible && !paused) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    draw(performance.now());
  }
  const resize = new ResizeObserver(() => {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    refresh();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  resize.observe(host);
  visibility.observe(host);
  host.onpointermove = (event) => {
    target = ((event.clientX - host.getBoundingClientRect().left) / host.clientWidth - .5) * .5;
  };
  host.onpointerleave = () => { target = 0; };
  return {
    update(next, stop) {
      if (next !== failed) start = performance.now();
      failed = next;
      paused = stop;
      refresh();
    },
    dispose() {
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      host.onpointermove = host.onpointerleave = null;
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      renderer.dispose();
      host.replaceChildren();
    },
  };
}
