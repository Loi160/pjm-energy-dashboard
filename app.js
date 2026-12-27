(() => {
  const REGION_ORDER = ["PJME", "AEP", "DOM"];
  const REGION_COLORS = {
    PJME: { solid: "#2563eb", soft: "rgba(37, 99, 235, 0.14)", bar: "rgba(37, 99, 235, 0.85)" },
    AEP: { solid: "#0d9488", soft: "rgba(13, 148, 136, 0.14)", bar: "rgba(13, 148, 136, 0.85)" },
    DOM: { solid: "#d97706", soft: "rgba(217, 119, 6, 0.14)", bar: "rgba(217, 119, 6, 0.85)" },
  };
  const BUCKET_COLORS = ["#1e3a8a", "#0284c7", "#0d9488", "#d97706"];

  const state = {
    data: null,
    selectedYear: "all",
    selectedRegion: "ALL",
    lineMode: "timeline",
    barMode: "region",
    pieMode: "region",
    charts: { line: null, bar: null, pie: null },
  };

  const fmtNum = (val, digits = 0) =>
    Number(val).toLocaleString("id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

  const getActiveRegions = () =>
    state.selectedRegion === "ALL" ? REGION_ORDER : [state.selectedRegion];

  async function loadData() {
    if (window.PJM_ENERGY_DATA) return window.PJM_ENERGY_DATA;
    const res = await fetch("./data/pjm_energy_summary.json");
    if (!res.ok) throw new Error("Gagal memuat data energi PJM.");
    return res.json();
  }

  function populateYearOptions(years) {
    const select = document.getElementById("yearFilter");
    years.forEach((yr) => {
      const opt = document.createElement("option");
      opt.value = yr;
      opt.textContent = yr === "2018" ? "Tahun 2018 (Jan–Agu)" : `Tahun ${yr}`;
      select.appendChild(opt);
    });
  }

  function updateKPIs() {
    const { regions } = state.data;
    const active = getActiveRegions();
    const yr = state.selectedYear;

    let totalTWh = 0;
    let sumMeanMW = 0;
    let peakMW = 0;
    let peakOwner = "";
    let topCode = active[0];
    let topTWh = -1;

    active.forEach((code) => {
      const r = regions[code];
      let twh = 0;
      let mean = 0;
      let max = 0;

      if (yr === "all") {
        twh = r.summary.overlapTotalTWh;
        mean = r.summary.overlapMeanMW;
        // Max across 2006-2017
        for (let y = 2006; y <= 2017; y++) {
          const yObj = r.annual[String(y)];
          if (yObj && yObj.maxMW > max) max = yObj.maxMW;
        }
      } else {
        const yObj = r.annual[yr];
        twh = yObj ? yObj.totalTWh : 0;
        mean = yObj ? yObj.meanMW : 0;
        max = yObj ? yObj.maxMW : 0;
      }

      totalTWh += twh;
      sumMeanMW += mean;
      if (max > peakMW) {
        peakMW = max;
        peakOwner = code;
      }
      if (twh > topTWh) {
        topTWh = twh;
        topCode = code;
      }
    });

    const topShare = totalTWh > 0 ? ((topTWh / totalTWh) * 100).toFixed(1) : "0.0";
    const periodLabel = yr === "all" ? "Periode 2006–2017" : `Tahun ${yr}`;

    document.getElementById("kpiTotalTWh").textContent = `${fmtNum(totalTWh, 1)} TWh`;
    document.getElementById("kpiTotalMeta").textContent = `${periodLabel} (${active.join(", ")})`;

    document.getElementById("kpiMeanMW").textContent = `${fmtNum(sumMeanMW, 0)} MW`;
    document.getElementById("kpiMeanMeta").textContent =
      active.length > 1 ? "Total beban rata-rata per jam gabungan" : `Rata-rata beban per jam ${active[0]}`;

    document.getElementById("kpiPeakMW").textContent = `${fmtNum(peakMW, 0)} MW`;
    document.getElementById("kpiPeakMeta").textContent = `Tercatat pada wilayah ${peakOwner}`;

    document.getElementById("kpiTopRegion").textContent = topCode;
    document.getElementById("kpiTopMeta").textContent = `${topShare}% dari total (${fmtNum(topTWh, 1)} TWh)`;
  }

  function buildLineConfig() {
    const { metadata, regions } = state.data;
    const active = getActiveRegions();
    const yr = state.selectedYear;
    const titleEl = document.getElementById("lineChartTitle");
    const descEl = document.getElementById("lineChartDesc");

    let labels = [];
    let xTitle = "";
    let datasets = [];

    if (state.lineMode === "timeline") {
      if (yr === "all") {
        labels = [
          "2006", "2007", "2008", "2009", "2010", "2011",
          "2012", "2013", "2014", "2015", "2016", "2017",
        ];
        xTitle = "Tahun";
        titleEl.textContent = "Tren Rata-Rata Beban Listrik Tahunan (2006–2017)";
        descEl.textContent =
          "Memantau perubahan rata-rata konsumsi energi per jam (MW) pada 12 tahun penuh yang setara.";
        datasets = active.map((code) => ({
          label: regions[code].name,
          data: labels.map((y) => regions[code].annual[y]?.meanMW ?? null),
          borderColor: REGION_COLORS[code].solid,
          backgroundColor: REGION_COLORS[code].soft,
          borderWidth: 2.8,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.25,
          fill: active.length === 1,
        }));
      } else {
        labels = metadata.months;
        xTitle = `Bulan (${yr})`;
        titleEl.textContent = `Tren Rata-Rata Beban Listrik Bulanan Tahun ${yr}`;
        descEl.textContent =
          "Menampilkan fluktuasi konsumsi energi bulanan (MW) sepanjang tahun terpilih.";
        datasets = active.map((code) => ({
          label: regions[code].name,
          data: labels.map((_, idx) => {
            const key = `${yr}-${String(idx + 1).padStart(2, "0")}`;
            return regions[code].yearMonth[key] ?? null;
          }),
          borderColor: REGION_COLORS[code].solid,
          backgroundColor: REGION_COLORS[code].soft,
          borderWidth: 2.8,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.3,
          spanGaps: false,
          fill: active.length === 1,
        }));
      }
    } else if (state.lineMode === "hourly") {
      labels = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
      xTitle = "Jam (Waktu Lokal)";
      titleEl.textContent = "Profil Beban Listrik Harian (Jam 00:00–23:00)";
      descEl.textContent =
        "Rata-rata beban listrik per jam sepanjang hari untuk seluruh histori rekaman dataset.";
      datasets = active.map((code) => ({
        label: regions[code].name,
        data: regions[code].hourly,
        borderColor: REGION_COLORS[code].solid,
        backgroundColor: REGION_COLORS[code].soft,
        borderWidth: 2.8,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.35,
        fill: active.length === 1,
      }));
    } else {
      labels = metadata.months;
      xTitle = "Bulan (Rata-Rata Multi-Tahun)";
      titleEl.textContent = "Pola Musiman Konsumsi Listrik Bulanan (Jan–Des)";
      descEl.textContent =
        "Rata-rata beban listrik tiap bulan memperlihatkan puncak musim panas (Jul–Agu) dan musim dingin (Jan).";
      datasets = active.map((code) => ({
        label: regions[code].name,
        data: regions[code].seasonalMonth,
        borderColor: REGION_COLORS[code].solid,
        backgroundColor: REGION_COLORS[code].soft,
        borderWidth: 2.8,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.3,
        fill: active.length === 1,
      }));
    }

    return {
      type: "line",
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "top", labels: { usePointStyle: true, boxWidth: 10, padding: 14 } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                return v == null ? `${ctx.dataset.label}: Data tidak tersedia` : `${ctx.dataset.label}: ${fmtNum(v, 1)} MW`;
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: xTitle, font: { weight: "600" } },
            grid: { display: false },
          },
          y: {
            title: { display: true, text: "Rata-Rata Beban (MW)", font: { weight: "600" } },
            beginAtZero: false,
            ticks: { callback: (val) => fmtNum(val) },
          },
        },
      },
    };
  }

  function buildBarConfig() {
    const { metadata, regions } = state.data;
    const active = getActiveRegions();
    const yr = state.selectedYear;
    const titleEl = document.getElementById("barChartTitle");
    const descEl = document.getElementById("barChartDesc");

    if (state.barMode === "region") {
      const periodText = yr === "all" ? "2006–2017" : yr;
      titleEl.textContent = `Perbandingan Beban Rata-Rata & Puncak (${periodText})`;
      descEl.textContent =
        "Membandingkan rata-rata konsumsi per jam dan beban puncak tertinggi antar wilayah (MW).";

      const labels = active.map((c) => regions[c].name);
      const meanValues = active.map((c) =>
        yr === "all" ? regions[c].summary.overlapMeanMW : regions[c].annual[yr]?.meanMW ?? 0
      );
      const maxValues = active.map((c) => {
        if (yr !== "all") return regions[c].annual[yr]?.maxMW ?? 0;
        let max = 0;
        for (let y = 2006; y <= 2017; y++) {
          const v = regions[c].annual[String(y)]?.maxMW ?? 0;
          if (v > max) max = v;
        }
        return max;
      });

      return {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              label: "Rata-Rata Beban (MW)",
              data: meanValues,
              backgroundColor: active.map((c) => REGION_COLORS[c].bar),
              borderRadius: 6,
            },
            {
              label: "Beban Puncak Maksimum (MW)",
              data: maxValues,
              backgroundColor: "rgba(30, 41, 59, 0.78)",
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: "top", labels: { usePointStyle: true, boxWidth: 10 } },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, 1)} MW`,
              },
            },
          },
          scales: {
            x: {
              title: { display: true, text: "Wilayah Utilitas PJM", font: { weight: "600" } },
              grid: { display: false },
            },
            y: {
              title: { display: true, text: "Daya Listrik (MW)", font: { weight: "600" } },
              beginAtZero: true,
              ticks: { callback: (val) => fmtNum(val) },
            },
          },
        },
      };
    }

    // Weekday comparison
    titleEl.textContent = "Perbandingan Konsumsi Berdasarkan Hari (Senin–Minggu)";
    descEl.textContent =
      "Rata-rata beban listrik harian menunjukkan aktivitas lebih tinggi pada hari kerja dibanding akhir pekan.";

    return {
      type: "bar",
      data: {
        labels: metadata.weekdays,
        datasets: active.map((code) => ({
          label: regions[code].code,
          data: regions[code].weekday,
          backgroundColor: REGION_COLORS[code].bar,
          borderRadius: 4,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "top", labels: { usePointStyle: true, boxWidth: 10 } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, 1)} MW`,
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: "Hari dalam Seminggu", font: { weight: "600" } },
            grid: { display: false },
          },
          y: {
            title: { display: true, text: "Rata-Rata Beban (MW)", font: { weight: "600" } },
            beginAtZero: true,
            ticks: { callback: (val) => fmtNum(val) },
          },
        },
      },
    };
  }

  function buildPieConfig() {
    const { metadata, regions } = state.data;
    const active = getActiveRegions();
    const yr = state.selectedYear;
    const titleEl = document.getElementById("pieChartTitle");
    const descEl = document.getElementById("pieChartDesc");

    let labels = [];
    let values = [];
    let colors = [];

    if (state.pieMode === "region") {
      const periodText = yr === "all" ? "2006–2017" : yr;
      titleEl.textContent = `Proporsi Total Konsumsi Energi (${periodText})`;
      descEl.textContent =
        "Komposisi kontribusi total energi listrik (TWh) masing-masing wilayah utilitas.";

      labels = REGION_ORDER.map((c) => regions[c].name);
      values = REGION_ORDER.map((c) =>
        yr === "all" ? regions[c].summary.overlapTotalTWh : regions[c].annual[yr]?.totalTWh ?? 0
      );
      colors = REGION_ORDER.map((c) => REGION_COLORS[c].solid);
    } else {
      titleEl.textContent = `Komposisi Konsumsi Menurut Periode Waktu (${active.join(", ")})`;
      descEl.textContent =
        "Distribusi total konsumsi energi (TWh) berdasarkan empat rentang waktu harian.";

      labels = metadata.timeBuckets;
      values = labels.map((bucket) =>
        Number(
          active
            .reduce((acc, code) => acc + (regions[code].timeBucketTWh[bucket] ?? 0), 0)
            .toFixed(2)
        )
      );
      colors = BUCKET_COLORS;
    }

    const sum = values.reduce((a, b) => a + b, 0);

    return {
      type: "pie",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderColor: "#ffffff",
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: { usePointStyle: true, boxWidth: 10, padding: 14 },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed;
                const pct = sum > 0 ? ((v / sum) * 100).toFixed(1) : "0.0";
                return `${ctx.label}: ${fmtNum(v, 2)} TWh (${pct}%)`;
              },
            },
          },
        },
      },
    };
  }

  function renderChart(key, canvasId, configBuilder) {
    const canvas = document.getElementById(canvasId);
    if (state.charts[key]) {
      state.charts[key].destroy();
    }
    state.charts[key] = new Chart(canvas, configBuilder());
  }

  function renderAll() {
    updateKPIs();
    renderChart("line", "lineChartCanvas", buildLineConfig);
    renderChart("bar", "barChartCanvas", buildBarConfig);
    renderChart("pie", "pieChartCanvas", buildPieConfig);
  }

  function bindControls() {
    document.getElementById("yearFilter").addEventListener("change", (e) => {
      state.selectedYear = e.target.value;
      renderAll();
    });

    document.getElementById("regionFilter").addEventListener("change", (e) => {
      state.selectedRegion = e.target.value;
      renderAll();
    });

    const bindTabs = (attr, stateKey, chartKey, canvasId, builder) => {
      document.querySelectorAll(`[${attr}]`).forEach((btn) => {
        btn.addEventListener("click", () => {
          document.querySelectorAll(`[${attr}]`).forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          state[stateKey] = btn.getAttribute(attr);
          renderChart(chartKey, canvasId, builder);
        });
      });
    };

    bindTabs("data-line-mode", "lineMode", "line", "lineChartCanvas", buildLineConfig);
    bindTabs("data-bar-mode", "barMode", "bar", "barChartCanvas", buildBarConfig);
    bindTabs("data-pie-mode", "pieMode", "pie", "pieChartCanvas", buildPieConfig);
  }

  async function init() {
    try {
      Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";
      Chart.defaults.color = "#334155";
      state.data = await loadData();
      populateYearOptions(state.data.metadata.yearsOverlap);
      bindControls();
      renderAll();
    } catch (err) {
      console.error(err);
      document.querySelector(".dashboard-main").innerHTML =
        `<div class="insight-panel"><h3>Terjadi Kesalahan</h3><p>${err.message}</p></div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
