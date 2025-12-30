const COINGECKO_ID = "monad";

const valueEl = document.getElementById("value");
const changeEl = document.getElementById("change");
const toggleBtn = document.getElementById("toggleBtn");

let chart;
let showingPrice = true;
let cached = {};

const daysMap = { "1h": 0.04, "1d": 1, "1m": 30, "1y": 365 };

function animateNumber(el, from, to, decimals = 2) {
  const duration = 600;
  const start = performance.now();

  function frame(now) {
    const progress = Math.min((now - start) / duration, 1);
    const value = from + (to - from) * progress;

    el.textContent = value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });

    if (progress < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

async function fetchData(range = "1d") {
  const [chartRes, coinRes] = await Promise.all([
    fetch(`https://api.coingecko.com/api/v3/coins/${COINGECKO_ID}/market_chart?vs_currency=usd&days=${daysMap[range]}`),
    fetch(`https://api.coingecko.com/api/v3/coins/${COINGECKO_ID}`)
  ]);

  const chartData = await chartRes.json();
  const coinData = await coinRes.json();

  cached.price = chartData.prices.map(p => p[1]);
  cached.marketCap = coinData.market_data.market_cap.usd;
  cached.supply = coinData.market_data.total_supply;

  updateDisplay();
  renderChart();
}

function updateDisplay() {
  if (showingPrice) {
   animateNumber(
  valueEl,
  Number(valueEl.textContent.replace(/,/g,'')) || 0,
  cached.price.at(-1),
  4
);

    toggleBtn.textContent = "View Market Cap";
  } else {
    animateNumber(valueEl, Number(valueEl.textContent.replace(/,/g,'')) || 0, cached.marketCap);
    toggleBtn.textContent = "View Price";
  }

  const start = cached.price[0];
  const end = cached.price.at(-1);
  const pct = ((end - start) / start) * 100;

  changeEl.textContent = `${pct.toFixed(2)}% · D`;
  changeEl.style.color = pct >= 0 ? "#00ff78" : "#ff4d4d";
  changeEl.style.background = pct >= 0
    ? "rgba(0,255,120,0.1)"
    : "rgba(255,77,77,0.1)";
}

function renderChart() {
  if (chart) chart.destroy();

  const up = cached.price.at(-1) >= cached.price[0];

  chart = new Chart(document.getElementById("priceChart"), {
    type: "line",
    data: {
      labels: cached.price.map((_, i) => i),
      datasets: [{
        data: cached.price,
        borderColor: up ? "#00ff78" : "#ff4d4d",
        borderWidth: 1,
        pointRadius: 0,
        tension: 0.35
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { x: { display: false }, y: { display: false } }
    }
  });
}

toggleBtn.onclick = () => {
  showingPrice = !showingPrice;
  updateDisplay();
};

document.querySelectorAll(".range").forEach(btn => {
  btn.onclick = () => {
    document.querySelector(".range.active").classList.remove("active");
    btn.classList.add("active");
    fetchData(btn.dataset.range);
  };
});

fetchData();
