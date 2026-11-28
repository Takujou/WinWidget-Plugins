const SIZE = 4;

// Tile colors by value; text turns dark on the light tiles.
const TILES = {
  2: ["#eee4da", "#776e65"],
  4: ["#ede0c8", "#776e65"],
  8: ["#f2b179", "#ffffff"],
  16: ["#f59563", "#ffffff"],
  32: ["#f67c5f", "#ffffff"],
  64: ["#f65e3b", "#ffffff"],
  128: ["#edcf72", "#ffffff"],
  256: ["#edcc61", "#ffffff"],
  512: ["#edc850", "#ffffff"],
  1024: ["#edc53f", "#ffffff"],
  2048: ["#edc22e", "#ffffff"],
};

function empty() {
  return Array.from({ length: SIZE * SIZE }, () => 0);
}

function addTile(cells) {
  const free = cells.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!free.length) return;
  cells[free[Math.floor(Math.random() * free.length)]] = Math.random() < 0.9 ? 2 : 4;
}

function newGame(ctx) {
  const cells = empty();
  addTile(cells);
  addTile(cells);
  ctx.state.cells = cells;
  ctx.state.score = 0;
  ctx.state.over = false;
  ctx.state.won = false;
  ctx.state.keepGoing = false;
}

// Slides one line toward its start, merging equal neighbours once; returns the points made.
function slide(line) {
  const values = line.filter((v) => v);
  let points = 0;
  for (let i = 0; i < values.length - 1; i++) {
    if (values[i] === values[i + 1]) {
      values[i] *= 2;
      points += values[i];
      values.splice(i + 1, 1);
    }
  }
  while (values.length < SIZE) values.push(0);
  return { values, points };
}

// The cell indices of each line, in the order tiles slide along it.
function lines(direction) {
  const result = [];
  for (let a = 0; a < SIZE; a++) {
    const line = [];
    for (let b = 0; b < SIZE; b++) {
      if (direction === "left") line.push(a * SIZE + b);
      if (direction === "right") line.push(a * SIZE + (SIZE - 1 - b));
      if (direction === "up") line.push(b * SIZE + a);
      if (direction === "down") line.push((SIZE - 1 - b) * SIZE + a);
    }
    result.push(line);
  }
  return result;
}

function move(cells, direction) {
  const next = cells.slice();
  let points = 0;
  for (const line of lines(direction)) {
    const slid = slide(line.map((i) => cells[i]));
    points += slid.points;
    line.forEach((i, k) => (next[i] = slid.values[k]));
  }
  const moved = next.some((v, i) => v !== cells[i]);
  return { next, points, moved };
}

function stuck(cells) {
  return ["left", "right", "up", "down"].every((d) => !move(cells, d).moved);
}

function tile(value, side, dark) {
  const [background, color] = TILES[value] ?? (value ? ["#3c3a32", "#ffffff"] : [dark ? "#ffffff1a" : "#ffffff59", "#ffffff"]);
  const digits = String(value).length;
  const size = side * (digits <= 2 ? 0.42 : digits === 3 ? 0.34 : 0.27);
  return ZStack({ width: side, height: side, cornerRadius: side * 0.16, background }, value ? [Text(String(value), { size, weight: "heavy", color })] : []);
}

function score(label, value, dark) {
  return VStack({ spacing: 0, padding: [4, 10], background: dark ? "#ffffff1f" : "#0000000f", cornerRadius: 8 }, [
    Text(label, { size: 10, weight: "semibold", color: "secondary" }),
    Text(String(value), { size: 15, weight: "bold" }),
  ]);
}

widget("board", {
  render(ctx) {
    if (!Array.isArray(ctx.state.cells)) newGame(ctx);
    const cells = ctx.state.cells;
    const gap = 6;
    const controlsHeight = 40;
    const headerHeight = 44;
    const room = Math.min(ctx.width, ctx.height - headerHeight - controlsHeight - 16);
    const side = Math.floor((room - gap * (SIZE - 1)) / SIZE);
    const rows = [];
    for (let r = 0; r < SIZE; r++) {
      rows.push(HStack({ spacing: gap }, cells.slice(r * SIZE, r * SIZE + SIZE).map((v) => tile(v, side, ctx.dark))));
    }
    const best = Math.max(storage.get("best") ?? 0, ctx.state.score);
    const message = ctx.state.over ? "没有可以走的了" : ctx.state.won && !ctx.state.keepGoing ? "合成了 2048！" : null;
    const arrows = HStack({ spacing: 8 }, [
      Button("", { action: "left", icon: "arrow.left", style: "gray", size: 15 }),
      Button("", { action: "up", icon: "arrow.up", style: "gray", size: 15 }),
      Button("", { action: "down", icon: "arrow.down", style: "gray", size: 15 }),
      Button("", { action: "right", icon: "arrow.right", style: "gray", size: 15 }),
    ]);
    return VStack({ spacing: 8 }, [
      HStack({ spacing: 8 }, [
        Text("2048", { size: 26, weight: "heavy", color: ctx.dark ? "#edc22e" : "#b8860b" }),
        Spacer(),
        score("分数", ctx.state.score, ctx.dark),
        score("最高", best, ctx.dark),
      ]),
      ZStack([
        VStack({ spacing: gap, padding: gap, background: ctx.dark ? "#00000033" : "#0000001a", cornerRadius: side * 0.2 }, rows),
        ...(message
          ? [VStack({ spacing: 8, padding: [12, 16], background: "#000000b3", cornerRadius: 14 }, [
              Text(message, { size: 17, weight: "bold" }),
              HStack({ spacing: 8 }, [
                ...(ctx.state.over ? [] : [Button("继续", { action: "continue", style: "gray", size: 14 })]),
                Button("再来一局", { action: "new", style: "filled", color: "orange", size: 14 }),
              ]),
            ])]
          : []),
      ]),
      HStack({ spacing: 8 }, [arrows, Spacer(), Button("", { action: "new", icon: "arrow.clockwise", style: "plain", size: 15 })]),
    ]);
  },

  onAction(ctx, action) {
    if (action === "new") {
      newGame(ctx);
      return;
    }
    if (action === "continue") {
      ctx.state.keepGoing = true;
      return;
    }
    if (ctx.state.over || !Array.isArray(ctx.state.cells)) return;
    const { next, points, moved } = move(ctx.state.cells, action);
    if (!moved) return;
    addTile(next);
    ctx.state.cells = next;
    ctx.state.score += points;
    if (!ctx.state.won && next.includes(2048)) ctx.state.won = true;
    if (stuck(next)) ctx.state.over = true;
    if (ctx.state.score > (storage.get("best") ?? 0)) storage.set("best", ctx.state.score);
  },
});
