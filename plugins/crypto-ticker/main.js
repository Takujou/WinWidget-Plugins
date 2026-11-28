const COINS = [
  { id: "bitcoin", symbol: "BTC", name: "比特币", icon: "bitcoinsign.circle", color: "orange" },
  { id: "ethereum", symbol: "ETH", name: "以太坊", icon: "bolt.fill", color: "indigo" },
  { id: "solana", symbol: "SOL", name: "Solana", icon: "sparkles", color: "purple" },
];
const URL =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=" +
  COINS.map((c) => c.id).join(",") +
  "&sparkline=true&price_change_percentage=24h";

function price(value) {
  if (value == null) return "—";
  if (value >= 1000) return "$" + format.number(Math.round(value), 0);
  return "$" + value.toFixed(2);
}

function change(value) {
  if (value == null) return Badge("—", { color: "gray" });
  const up = value >= 0;
  return Badge(`${up ? "▲" : "▼"} ${Math.abs(value).toFixed(2)}%`, { color: up ? "green" : "red" });
}

// The change as plain colored text, for rows too short for a badge.
function changeText(value) {
  if (value == null) return Text("—", { size: 11, color: "secondary" });
  const up = value >= 0;
  return Text(`${up ? "▲" : "▼"} ${Math.abs(value).toFixed(2)}%`, { size: 11, weight: "semibold", color: up ? "green" : "red" });
}

// Thins 168 hourly points to `count` for the chart.
function thin(values, count) {
  if (!values || values.length <= count) return values ?? [];
  const step = (values.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => values[Math.round(i * step)]);
}

function market() {
  return storage.get("market") ?? {};
}

// Every ticker on the desktop shares one request: CoinGecko's free tier allows only a few
// calls a minute, and each widget asks on its own refresh.
let loading = null;

function load() {
  // At most one attempt a minute, whether the last one worked or not.
  if (Date.now() - (storage.get("attempted") ?? 0) < 60000) return Promise.resolve();
  if (!loading) {
    storage.set("attempted", Date.now());
    loading = fetchMarket()
      .catch((error) => storage.set("error", `Network error: ${String(error?.message ?? error).slice(0, 40)}`))
      .finally(() => (loading = null));
  }
  return loading;
}

async function fetchMarket() {
  const response = await fetch(URL, { headers: { accept: "application/json" } });
  if (!response.ok) {
    // Rate-limited or down: the last prices stay up, marked with the error.
    storage.set("error", response.status === 429 ? "Rate limit exceeded. Try again later." : `CoinGecko ${response.status}`);
    return;
  }
  const list = await response.json();
  const byId = {};
  for (const coin of list) {
    byId[coin.id] = {
      price: coin.current_price,
      change: coin.price_change_percentage_24h,
      spark: thin(coin.sparkline_in_7d?.price, 48),
      high: coin.high_24h,
      low: coin.low_24h,
    };
  }
  storage.set("market", byId);
  storage.set("updated", Date.now());
  storage.set("error", null);
}

function status() {
  const error = storage.get("error");
  if (error) return Text(`Update failed: ${error}`, { size: 11, color: "red" });
  const updated = storage.get("updated");
  return Text(updated ? `${format.time(new Date(updated))} 更新 · CoinGecko` : "正在获取…", { size: 11, color: "faint" });
}

function row(coin, data) {
  return HStack({ spacing: 8 }, [
    Icon(coin.icon, { size: 18, color: coin.color }),
    VStack({ align: "start", spacing: 1, width: 58 }, [
      Text(coin.symbol, { size: 14, weight: "bold" }),
      Text(coin.name, { size: 11, color: "secondary" }),
    ]),
    Sparkline(data?.spark ?? [], { color: (data?.change ?? 0) >= 0 ? "green" : "red", fill: true, height: 26, maxWidth: true }),
    VStack({ align: "end", spacing: 1, width: 92 }, [Text(price(data?.price), { size: 14, weight: "semibold" }), changeText(data?.change)]),
  ]);
}

widget("ticker", {
  render(ctx) {
    const all = market();
    const pick = COINS[ctx.state.coin ?? 0] ?? COINS[0];
    const data = all[pick.id];
    if (ctx.size === "small") {
      return VStack({ align: "start", spacing: 4, padding: 2, onTap: "next" }, [
        HStack({ spacing: 5 }, [Icon(pick.icon, { size: 16, color: pick.color }), Text(pick.symbol, { size: 14, weight: "bold" }), Spacer(), change(data?.change)]),
        Text(price(data?.price), { size: 22, weight: "bold" }),
        Spacer(),
        Sparkline(data?.spark ?? [], { color: (data?.change ?? 0) >= 0 ? "green" : "red", fill: true, height: 40, maxWidth: true }),
      ]);
    }
    if (ctx.size === "medium") {
      return VStack({ spacing: 6, padding: [0, 2] }, COINS.map((coin) => row(coin, all[coin.id])));
    }
    // Large: one coin in detail, with the others as a picker.
    const up = (data?.change ?? 0) >= 0;
    return VStack({ align: "start", spacing: 8, padding: 2 }, [
      Segmented(COINS.map((c) => c.symbol), { selected: ctx.state.coin ?? 0, action: "coin", maxWidth: true }),
      HStack({ spacing: 8 }, [
        Icon(pick.icon, { size: 26, color: pick.color }),
        VStack({ align: "start", spacing: 0 }, [Text(pick.name, { size: 13, color: "secondary" }), Text(price(data?.price), { size: 28, weight: "bold" })]),
        Spacer(),
        change(data?.change),
      ]),
      Sparkline(data?.spark ?? [], { color: up ? "green" : "red", fill: true, height: 92, maxWidth: true }),
      HStack({ spacing: 12 }, [
        Text(`24h 高 ${price(data?.high)}`, { size: 12, color: "secondary" }),
        Text(`低 ${price(data?.low)}`, { size: 12, color: "secondary" }),
        Spacer(),
        Button("", { action: "open", icon: "arrow.up.right", style: "gray", size: 12 }),
      ]),
      Spacer(),
      status(),
    ]);
  },

  async onAction(ctx, action, value) {
    if (action === "next") ctx.state.coin = ((ctx.state.coin ?? 0) + 1) % COINS.length;
    if (action === "coin") ctx.state.coin = value;
    if (action === "open") openURL(`https://www.coingecko.com/en/coins/${COINS[ctx.state.coin ?? 0].id}`);
  },

  async refresh(ctx) {
    await load();
    ctx.refresh();
  },
});
