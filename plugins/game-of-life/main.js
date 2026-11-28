const STEP_MS = 250;
const worlds = new Map(); // instance → { cols, rows, cells, age, generation, history }

function seed(cols, rows) {
  const cells = new Uint8Array(cols * rows);
  for (let i = 0; i < cells.length; i++) cells[i] = Math.random() < 0.3 ? 1 : 0;
  return { cols, rows, cells, age: new Uint16Array(cols * rows), generation: 0, history: [] };
}

function step(world) {
  const { cols, rows, cells, age } = world;
  const next = new Uint8Array(cells.length);
  const nextAge = new Uint16Array(cells.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx || dy) n += cells[((y + dy + rows) % rows) * cols + ((x + dx + cols) % cols)];
        }
      }
      const i = y * cols + x;
      const alive = cells[i] ? n === 2 || n === 3 : n === 3;
      next[i] = alive ? 1 : 0;
      nextAge[i] = alive ? Math.min(age[i] + 1, 999) : 0;
    }
  }
  world.cells = next;
  world.age = nextAge;
  world.generation++;
  // A board repeating one of its last few states has settled: start over.
  const key = next.join("");
  if (world.history.includes(key)) world.stale = (world.stale ?? 0) + 1;
  world.history.push(key);
  if (world.history.length > 6) world.history.shift();
  if ((world.stale ?? 0) > 12) Object.assign(world, seed(cols, rows), { stale: 0 });
}

function population(world) {
  return world.cells.reduce((sum, v) => sum + v, 0);
}

// Young cells are bright, old ones settle into the accent color.
function cellColor(alive, age, dark) {
  if (!alive) return dark ? "#ffffff0d" : "#0000000d";
  if (age < 2) return "mint";
  if (age < 6) return "teal";
  return "accent";
}

// Cells sized to the room; the grid keeps under the 400-node limit (cells + one row each).
function dims(ctx) {
  const gap = 1.5;
  const header = ctx.size === "small" ? 0 : 26;
  const width = ctx.width;
  const height = ctx.height - header;
  let cell = ctx.size === "small" ? 11 : 12;
  let cols = Math.floor((width + gap) / (cell + gap));
  let rows = Math.floor((height + gap) / (cell + gap));
  while (cols * rows + rows > 380) {
    cell += 1;
    cols = Math.floor((width + gap) / (cell + gap));
    rows = Math.floor((height + gap) / (cell + gap));
  }
  cell = Math.min((width + gap) / cols - gap, (height + gap) / rows - gap);
  return { cols, rows, cell, gap };
}

// Worlds of widgets that stopped drawing (removed, or covered for a while) are dropped; with
// none left the timer does nothing, so no redraws are asked for.
setInterval(() => {
  const now = Date.now();
  for (const [instance, world] of worlds) {
    if (now - world.seen > 5000) worlds.delete(instance);
    else step(world);
  }
}, STEP_MS);

widget("life", {
  render(ctx) {
    const { cols, rows, cell, gap } = dims(ctx);
    let world = worlds.get(ctx.instance);
    if (!world || world.cols !== cols || world.rows !== rows) {
      world = seed(cols, rows);
      worlds.set(ctx.instance, world);
    }
    world.seen = Date.now();
    const lines = [];
    for (let y = 0; y < rows; y++) {
      const row = [];
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        row.push(ZStack({ width: cell, height: cell, cornerRadius: cell * 0.3, background: cellColor(world.cells[i], world.age[i], ctx.dark) }, []));
      }
      lines.push(HStack({ spacing: gap }, row));
    }
    const grid = VStack({ spacing: gap, onTap: "reseed" }, lines);
    if (ctx.size === "small") return grid;
    // Within budget: the header adds 4 nodes to the grid's cells + rows + 1.
    return VStack({ spacing: 6 }, [
      HStack({ spacing: 6 }, [
        Text("生命游戏", { size: 14, weight: "bold" }),
        Spacer(),
        Text(`第 ${world.generation} 代 · ${population(world)} 个细胞`, { size: 11, weight: "medium", color: "secondary" }),
      ]),
      grid,
    ]);
  },

  onAction(ctx, action) {
    if (action === "reseed") worlds.delete(ctx.instance);
  },
});
