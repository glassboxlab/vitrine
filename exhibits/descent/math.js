// A smooth loss surface with two valleys and a saddle, its exact gradient, and three optimizers.
const WELLS = [[1.35, 1.0, -1.7, 0.75], [-1.3, -0.7, -1.15, 0.6], [-0.2, 1.5, 0.7, 0.35]];   // x, y, height, width

export function loss(x, y) {
  let f = 0.09 * (x * x + 2.2 * y * y) + 0.05 * Math.sin(3 * x) * Math.cos(2 * y);
  for (const [cx, cy, h, w] of WELLS) f += h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w));
  return f;
}

export function grad(x, y) {
  let gx = 0.18 * x + 0.15 * Math.cos(3 * x) * Math.cos(2 * y);
  let gy = 0.396 * y - 0.1 * Math.sin(3 * x) * Math.sin(2 * y);
  for (const [cx, cy, h, w] of WELLS) {
    const g = h * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * w));
    gx -= (g * (x - cx)) / w;
    gy -= (g * (y - cy)) / w;
  }
  return [gx, gy];
}

export const start = (x, y) => ({ x, y, mx: 0, my: 0, vx: 0, vy: 0, t: 0 });

export const optimizers = {
  sgd(s, lr) {
    const [gx, gy] = grad(s.x, s.y);
    return { ...s, x: s.x - lr * gx, y: s.y - lr * gy, t: s.t + 1 };
  },
  momentum(s, lr, beta = 0.9) {
    const [gx, gy] = grad(s.x, s.y), mx = beta * s.mx + gx, my = beta * s.my + gy;
    return { ...s, mx, my, x: s.x - lr * mx, y: s.y - lr * my, t: s.t + 1 };
  },
  adam(s, lr, b1 = 0.9, b2 = 0.999, eps = 1e-8) {
    const [gx, gy] = grad(s.x, s.y), t = s.t + 1;
    const mx = b1 * s.mx + (1 - b1) * gx, my = b1 * s.my + (1 - b1) * gy;
    const vx = b2 * s.vx + (1 - b2) * gx * gx, vy = b2 * s.vy + (1 - b2) * gy * gy;
    const c1 = 1 - b1 ** t, c2 = 1 - b2 ** t;
    return { mx, my, vx, vy, t, x: s.x - (lr * mx / c1) / (Math.sqrt(vx / c2) + eps),
      y: s.y - (lr * my / c1) / (Math.sqrt(vy / c2) + eps) };
  },
};
