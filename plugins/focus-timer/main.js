const minutes = (ctx) => ctx.state.minutes ?? 25;

function remaining(ctx) {
  const total = minutes(ctx) * 60;
  if (ctx.state.endsAt) return Math.max(0, (ctx.state.endsAt - Date.now()) / 1000);
  return ctx.state.left ?? total;
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function history() {
  return storage.get("history") ?? {};
}

function lastWeek() {
  const all = history();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    days.push(all[`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`] ?? 0);
  }
  return days;
}

// Redraw every second while running; count a round when it ends.
setInterval(() => {}, 1000);

widget("timer", {
  render(ctx) {
    const total = minutes(ctx) * 60;
    let left = remaining(ctx);
    if (ctx.state.endsAt && left <= 0) {
      const all = history();
      all[today()] = (all[today()] ?? 0) + 1;
      storage.set("history", all);
      ctx.state.endsAt = null;
      ctx.state.left = total;
      left = total;
    }
    const running = !!ctx.state.endsAt;
    const label = format.duration(left);
    const rounds = history()[today()] ?? 0;
    const ring = Ring(1 - left / total, {
      color: running ? "orange" : "accent",
      label,
      thickness: ctx.size === "tiny" ? 5 : 9,
    });
    if (ctx.size === "tiny") return ZStack([ring]);
    const controls = HStack({ spacing: 8 }, [
      Button("", { action: running ? "pause" : "start", icon: running ? "pause.fill" : "play.fill", style: "filled", color: running ? "orange" : "accent", size: 14 }),
      Button("", { action: "reset", icon: "arrow.clockwise", style: "gray", size: 14 }),
    ]);
    if (ctx.size === "small") {
      return VStack({ spacing: 8 }, [ring, controls]);
    }
    const details = VStack({ align: "start", spacing: 6 }, [
      HStack({ spacing: 6 }, [Icon("timer", { size: 15, color: "orange" }), Text("专注", { size: 15, weight: "semibold" })]),
      Text(running ? "正在专注" : left < total ? "已暂停" : `${minutes(ctx)} 分钟一轮`, { size: 13, color: "secondary" }),
      Text(`今天 ${rounds} 轮`, { size: 13, color: "secondary" }),
      Spacer(),
      controls,
    ]);
    if (ctx.size === "medium") {
      return HStack({ spacing: 14, padding: [4, 6] }, [ring, details, Spacer()]);
    }
    return VStack({ spacing: 10, padding: 4 }, [
      HStack({ spacing: 14 }, [ring, details]),
      Divider(),
      HStack({ spacing: 10 }, [Text("本周", { size: 13, weight: "semibold", color: "secondary" }), Sparkline(lastWeek(), { color: "orange", fill: true, height: 28, maxWidth: true })]),
      HStack({ spacing: 10 }, [Text(`${minutes(ctx)} 分`, { size: 13, weight: "medium" }), Slider((minutes(ctx) - 5) / 55, { action: "length", color: "orange", maxWidth: true })]),
      HStack([Text("结束时提醒", { size: 13 }), Spacer(), Toggle(ctx.state.notify ?? true, { action: "notify" })]),
    ]);
  },

  onAction(ctx, action, value) {
    const total = minutes(ctx) * 60;
    if (action === "start") ctx.state.endsAt = Date.now() + remaining(ctx) * 1000;
    if (action === "pause") { ctx.state.left = remaining(ctx); ctx.state.endsAt = null; }
    if (action === "reset") { ctx.state.endsAt = null; ctx.state.left = total; }
    if (action === "length") { ctx.state.minutes = Math.round(5 + value * 55); ctx.state.left = ctx.state.minutes * 60; ctx.state.endsAt = null; }
    if (action === "notify") ctx.state.notify = value;
  },
});
