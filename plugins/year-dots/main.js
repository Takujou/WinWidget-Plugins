const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

function yearInfo(now) {
  const year = now.getFullYear();
  const start = new Date(year, 0, 1);
  const next = new Date(year + 1, 0, 1);
  const days = Math.round((next - start) / 86400000);
  const today = new Date(year, now.getMonth(), now.getDate());
  const dayOfYear = Math.round((today - start) / 86400000) + 1;
  return { year, days, dayOfYear, passed: (now - start) / (next - start) };
}

function daysIn(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

// One month as a row of dots, sized to fit `width` points.
function monthRow(year, month, now, dot, gap, labelWidth, dark) {
  const count = daysIn(year, month);
  const dots = [];
  for (let day = 1; day <= count; day++) {
    const date = new Date(year, month, day);
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const isToday = month === now.getMonth() && day === now.getDate();
    const past = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let color;
    if (isToday) color = "orange";
    else if (past) color = weekend ? "#8e8e93" : "accent";
    else if (dark) color = weekend ? "#ffffff14" : "#ffffff26";
    else color = weekend ? "#0000000f" : "#0000001f";
    dots.push(ZStack({ width: dot, height: dot, cornerRadius: dot / 2, background: color }, []));
  }
  const current = month === now.getMonth();
  return HStack({ spacing: gap }, [
    Text(MONTHS[month], { size: 9.5, weight: current ? "bold" : "medium", color: current ? "orange" : "secondary", width: labelWidth }),
    ...dots,
  ]);
}

function header(info, compact) {
  const percent = Math.floor(info.passed * 1000) / 10;
  return HStack({ spacing: 6 }, [
    Text(String(info.year), { size: compact ? 15 : 17, weight: "bold" }),
    Badge(`第 ${info.dayOfYear} 天`, { color: "orange" }),
    Spacer(),
    Text(`${percent.toFixed(1)}%`, { size: compact ? 15 : 17, weight: "semibold", color: "accent" }),
  ]);
}

widget("year", {
  render(ctx) {
    const now = new Date();
    const info = yearInfo(now);
    const left = info.days - info.dayOfYear;
    if (ctx.size === "small") {
      return VStack({ spacing: 6 }, [
        Ring(info.passed, { color: "accent", thickness: 10, size: 82, label: `${Math.floor(info.passed * 100)}%` }),
        Text(`${info.year} 还剩 ${left} 天`, { size: 12, weight: "medium", color: "secondary" }),
      ]);
    }
    if (ctx.size === "medium") {
      // Three months around this one, under the year's progress bar.
      const labelWidth = 26;
      const gap = 2;
      const dot = Math.max(4, Math.min(11, (ctx.width - 10 - labelWidth - gap * 31) / 31));
      const first = Math.min(Math.max(now.getMonth() - 1, 0), 9);
      const rows = [first, first + 1, first + 2].map((m) => monthRow(info.year, m, now, dot, gap, labelWidth, ctx.dark));
      return VStack({ align: "start", spacing: 7, padding: [2, 2] }, [
        header(info, true),
        Progress(info.passed, { color: "accent", thickness: 5, maxWidth: true }),
        Spacer(),
        ...rows,
      ]);
    }
    // Large and tower: the whole year.
    const labelWidth = 28;
    const gap = ctx.size === "tower" ? 3 : 2;
    // (Room for the padding and a little slack: a row that overflows is cut at the glass.)
    const dot = Math.max(4, Math.min(ctx.size === "tower" ? 8 : 7.5, (ctx.width - 10 - labelWidth - gap * 31) / 31));
    const rows = MONTHS.map((_, m) => monthRow(info.year, m, now, dot, gap, labelWidth, ctx.dark));
    // One node only: in a leap year this layout is 399 nodes (root, 5 header, 2 spacers,
    // 24 row nodes, 366 dots, footer) against the limit of 400. Add nothing here.
    const footer = Text(`还剩 ${left} 天 · ${format.date(now, { weekday: true })}`, { size: 12, weight: "medium", color: "secondary" });
    return VStack({ align: "start", spacing: ctx.size === "tower" ? 14 : 5, padding: [2, 2] }, [
      header(info, false),
      Spacer(),
      ...rows,
      Spacer(),
      footer,
    ]);
  },
});

// Past midnight the lit days move on.
setInterval(() => {}, 60000);
