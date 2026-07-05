let myChart = null,
  currentTab = 1,
  chartCache = null,
  currentAcctTab = 1;

/* ── Live Kurs ── */
async function ambilLiveKurs() {
  const sources = [
    {
      name: "ExchangeRate-API",
      url: "https://api.exchangerate-api.com/v4/latest/USD",
      parse: (d) => Math.round(d.rates.IDR),
    },
    {
      name: "JSDelivr CDN",
      url: "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      parse: (d) => Math.round(d.usd.idr),
    },
    {
      name: "Open ER-API",
      url: "https://open.er-api.com/v6/latest/USD",
      parse: (d) => Math.round(d.rates.IDR),
    },
  ];
  for (const src of sources) {
    try {
      el("kursStatus").innerText = `⏳ Mencoba ${src.name}...`;
      el("kursStatus").style.color = "#60a5fa";
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(src.url, { signal: ctrl.signal });
      clearTimeout(t);
      const data = await res.json();
      const idr = src.parse(data);
      if (idr && idr > 1000) {
        el("kurs").value = idr;
        el("kursStatus").innerText = `✓ Kurs live dari ${src.name}`;
        el("kursStatus").style.color = "#34d399";
        hitung();
        return;
      }
    } catch (e) {
      console.warn(`Gagal ${src.name}:`, e.message);
    }
  }
  el("kursStatus").innerText = "⚠ Gagal ambil live, gunakan kurs manual";
  el("kursStatus").style.color = "#f87171";
  hitung();
}

/* ── Helpers Format 3 Baris ── */
const el = (id) => document.getElementById(id);
const fmtN = (n, d = 0) =>
  n.toLocaleString("id-ID", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

function formatUsc3(val, prefix = "", colorCls = "c-white") {
  if (val === 0) return `<span class="c-gray">—</span>`;
  const strVal = fmtN(Math.round(val));
  const strUsd = fmtN(val / 100, 2);
  const strIdr = fmtN(
    Math.round((val / 100) * parseFloat(el("kurs").value)),
  );
  const sign = prefix ? prefix + " " : "";

  let subColor = colorCls;
  if (colorCls === "c-white" || colorCls === "c-blue") subColor = "c-gray";

  return `<div class="val-box">
      <span class="val-main ${colorCls}">${sign}${strVal} USC</span>
      <span class="val-sub ${subColor}">${sign}$${strUsd}</span>
      <span class="val-sub-it ${subColor}">${sign}Rp ${strIdr}</span>
  </div>`;
}

function formatUsd3(val, prefix = "", colorCls = "c-white") {
  if (val === 0) return `<span class="c-gray">—</span>`;
  const strUsd = fmtN(val, 2);
  const strIdr = fmtN(Math.round(val * parseFloat(el("kurs").value)));
  const sign = prefix ? prefix + " " : "";

  let subColor = colorCls;
  if (colorCls === "c-white" || colorCls === "c-purple") subColor = "c-gray";

  return `<div class="val-box">
      <span class="val-main ${colorCls}">${sign}$${strUsd}</span>
      <span class="val-sub-it ${subColor}">${sign}Rp ${strIdr}</span>
  </div>`;
}

function formatTopUpCent(val, idrVal) {
  if (val === 0) return `<span class="c-gray">—</span>`;
  const strUsd = fmtN(val / 100, 2);
  const strIdr = fmtN(Math.round(idrVal));
  return `<div class="val-box">
      <span class="val-main c-orange">+ ${fmtN(Math.round(val))} USC</span>
      <span class="val-sub c-orange">+ $${strUsd}</span>
      <span class="val-sub-it c-orange">+ Rp ${strIdr}</span>
  </div>`;
}

function formatTopUpStd(val, idrVal) {
  if (val === 0) return `<span class="c-gray">—</span>`;
  const strUsd = fmtN(val, 2);
  const strIdr = fmtN(Math.round(idrVal));
  return `<div class="val-box">
      <span class="val-main c-orange">+ $${strUsd}</span>
      <span class="val-sub-it c-orange">+ Rp ${strIdr}</span>
  </div>`;
}

/* ── Toggle tampilan field komisi saat checkbox diklik ── */
function toggleCommissionFields() {
  const centOn = el("applyCommissionCent").checked;
  const stdOn = el("applyCommissionStd").checked;
  el("commissionCentWrap").classList.toggle("disabled", !centOn);
  el("commissionCentBox").classList.toggle("active", centOn);
  el("commissionStdWrap").classList.toggle("disabled", !stdOn);
  el("commissionStdBox").classList.toggle("active", stdOn);
  hitung();
}

/* ── Tab Akun (Cent / Standard) ── */
function switchAccountTab(n, highlightMonth = null) {
  currentAcctTab = n;
  el("acctTab1").className = "tab-btn" + (n === 1 ? " active-blue" : "");
  el("acctTab2").className = "tab-btn" + (n === 2 ? " active-purple" : "");
  el("centTableWrap").style.display = n === 1 ? "" : "none";
  el("stdTableWrap").style.display = n === 2 ? "" : "none";

  if (highlightMonth) {
    const rowId = n === 1 ? `cent-row-${highlightMonth}` : `std-row-${highlightMonth}`;
    setTimeout(() => {
      const row = el(rowId);
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        row.classList.add("row-highlight");
        setTimeout(() => row.classList.remove("row-highlight"), 1600);
      }
    }, 50);
  }
}

/* ── Main Calculation ── */
function hitung() {
  const initBal = parseFloat(el("initialBalance").value) || 0;
  const kurs = parseFloat(el("kurs").value) || 16000;
  const depIdr = parseFloat(el("monthlyDeposit").value) || 0;
  const topupDur = parseInt(el("topupDuration").value) || 0;
  const pctCent = parseFloat(el("profitCent").value) || 0;
  const pctStd = parseFloat(el("profitStandard").value) || 0;
  const centStep = parseFloat(el("centLotStep").value) || 500;
  const stdStep = parseFloat(el("stdLotStep").value) || 500;
  const thresh = parseFloat(el("threshold").value) || 100000;
  const months = parseInt(el("duration").value) || 12;

  const wdStartMonth = parseInt(el("wdStartMonth").value) || 1;
  const wdPct = parseFloat(el("wdPct").value) || 0;

  const applyCommCent = el("applyCommissionCent").checked;
  const commCentPct = parseFloat(el("commissionCentPct").value) || 0;
  const applyCommStd = el("applyCommissionStd").checked;
  const commStdPct = parseFloat(el("commissionStdPct").value) || 0;

  const baseDepUsc = (depIdr * 100) / kurs;

  el("lbl_initial").innerText =
    `= $${fmtN(initBal / 100, 2)} | Rp ${fmtN(Math.round((initBal / 100) * kurs))}`;
  el("lbl_topup").innerText =
    `= ${fmtN(Math.round(baseDepUsc))} USC | $${fmtN(baseDepUsc / 100, 2)}`;

  let centBal = initBal;
  let stdBal = 0;
  let totalXfer = 0;
  let totalStdP = 0;
  let totalTopUpIdr = 0;
  let totalTopUpUsd = 0;
  let accumWdUsd = 0;
  let threshHit = false;
  let totalKomisiCentUsd = 0;
  let totalKomisiStdUsd = 0;

  if (initBal >= thresh) threshHit = true;

  const labels = [],
    centChart = [],
    stdChart = [],
    wdChart = [];
  const centBody = el("centResultBody");
  const stdBody = el("stdResultBody");
  centBody.innerHTML = "";
  stdBody.innerHTML = "";

  for (let m = 1; m <= months; m++) {
    /* ── Step 1: Saldo awal bulan ── */
    const centOpen = centBal;
    const stdOpen = stdBal;

    const isTopupActive = m <= topupDur;
    const currentDepIdr = isTopupActive ? depIdr : 0;
    const currentDepUsc = isTopupActive ? baseDepUsc : 0;

    totalTopUpIdr += currentDepIdr;
    totalTopUpUsd += currentDepUsc / 100;

    /* ── Step 2: Compound cent 4 minggu (komisi dipotong TIAP MINGGU dari profit kotor) ── */
    let centProfitGross = 0;
    let centProfitNet = 0;
    let centKomisiBulan = 0;
    let runBal = centBal;
    let startLotCent = Math.floor(runBal / centStep) * 0.01;
    if (startLotCent < 0.01) startLotCent = 0.01;

    for (let w = 1; w <= 4; w++) {
      let lots = Math.floor(runBal / centStep) * 0.01;
      if (lots < 0.01) lots = 0.01;
      const wpGross = (lots / 0.01) * centStep * (pctCent / 100);
      centProfitGross += wpGross;
      let wpNet = wpGross;
      if (applyCommCent) {
        const kom = wpGross * (commCentPct / 100);
        centKomisiBulan += kom;
        wpNet = wpGross - kom;
      }
      centProfitNet += wpNet;
      runBal += wpNet; // hanya profit BERSIH yang di-compound minggu berikutnya
    }
    totalKomisiCentUsd += centKomisiBulan / 100;
    const centProfit = centProfitNet; // dipakai untuk saldo selanjutnya

    /* ── Step 3: Alokasi Top Up ── */
    let topUpCent = 0;
    let topUpStdUsd = 0;

    if (threshHit) {
      topUpCent = 0;
      topUpStdUsd = currentDepUsc / 100;
    } else {
      topUpCent = currentDepUsc;
      topUpStdUsd = 0;
    }

    /* ── Step 4: Kalkulasi Threshold & Transfer ── */
    let totalCentBeforeXfer = centOpen + centProfit + topUpCent;
    let transferCent = 0;
    let transferUsdFromCent = 0;

    if (!threshHit && totalCentBeforeXfer >= thresh) {
      threshHit = true;
      transferCent = totalCentBeforeXfer - thresh;
      transferUsdFromCent = transferCent / 100;
    } else if (threshHit) {
      transferCent = centProfit;
      transferUsdFromCent = transferCent / 100;
    }

    const centClose = totalCentBeforeXfer - transferCent;
    centBal = centClose;

    /* ── Step 5: Standard account, komisi (opsional), & Pencairan (WD) ── */
    let totalInToStd = transferUsdFromCent + topUpStdUsd;
    totalXfer += totalInToStd;

    let stdProfitGross = 0;
    let stdProfitNet = 0;
    let stdKomisiBulan = 0;
    let stdCanRun = stdOpen >= stdStep;
    let startLotStd = 0;

    if (stdCanRun) {
      startLotStd = Math.floor(stdOpen / stdStep) * 0.01;
      let sRun = stdOpen;
      for (let w = 1; w <= 4; w++) {
        const wpGross = sRun * (pctStd / 100);
        stdProfitGross += wpGross;
        let wpNet = wpGross;
        if (applyCommStd) {
          const kom = wpGross * (commStdPct / 100);
          stdKomisiBulan += kom;
          wpNet = wpGross - kom;
        }
        stdProfitNet += wpNet;
        sRun += wpNet;
      }
    }
    totalKomisiStdUsd += stdKomisiBulan;
    const stdProfit = stdProfitNet;
    totalStdP += stdProfit;

    // WD HANYA JIKA bulan >= wdStartMonth dan ada profit
    let withdrawUsd = 0;
    if (m >= wdStartMonth && stdProfit > 0) {
      withdrawUsd = stdProfit * (wdPct / 100);
    }
    accumWdUsd += withdrawUsd;

    // Saldo Akhir Std
    stdBal = stdOpen + stdProfit - withdrawUsd + totalInToStd;

    /* ── Chart data ── */
    labels.push(`Bln ${m}`);
    centChart.push(+(centBal / 100).toFixed(2));
    stdChart.push(+stdBal.toFixed(2));
    wdChart.push(+accumWdUsd.toFixed(2));

    /* ── Build Cent row ── */
    const rowCls = threshHit ? "phase-locked" : "phase-grow";

    const centOpenLabel = formatUsc3(centOpen, "", "c-blue");
    const centVolLabel = `<span class="badge badge-wait val-main c-white" style="font-size:14px;">${startLotCent.toFixed(2)}</span>`;
    const centProfGrossLabel = formatUsc3(centProfitGross, "+", "c-green");
    const centKomisiLabel = applyCommCent
      ? formatUsc3(centKomisiBulan, "-", "c-red")
      : `<span class="c-gray">—</span>`;

    let topupLabelStr = `<span class="c-gray">—</span>`;
    if (topUpCent > 0) topupLabelStr = formatTopUpCent(topUpCent, currentDepIdr);
    else if (isTopupActive && threshHit)
      topupLabelStr = `<div class="val-box"><span class="c-gray" style="font-size:11px;">0 USC</span><span class="c-purple" style="font-size:10px;">→ Ke Std</span></div>`;
    else if (!isTopupActive)
      topupLabelStr = `<div class="val-box"><span class="c-gray" style="font-size:11px;">0 USC</span><span class="c-gray" style="font-size:10px;">Selesai</span></div>`;

    let transferCentLabel = formatUsc3(transferCent, "-", "c-red");
    if (transferCent > 0) {
      transferCentLabel += `<br/><span class="link-badge to-std" onclick="switchAccountTab(2, ${m})">→ Lihat di Std</span>`;
    }
    const centCloseLabel = formatUsc3(centClose, "", "c-blue");

    centBody.innerHTML += `<tr class="${rowCls}" id="cent-row-${m}">
        <td><strong style="color:#94a3b8;">Bln ${m}</strong></td>
        <td>${centOpenLabel}</td>
        <td style="text-align:center;">${centVolLabel}</td>
        <td>${centProfGrossLabel}</td>
        <td>${centKomisiLabel}</td>
        <td>${topupLabelStr}</td>
        <td>${transferCentLabel}</td>
        <td>${centCloseLabel}</td>
    </tr>`;

    /* ── Build Standard row ── */
    const stdOpenLabel = formatUsd3(stdOpen, "", "c-purple");
    let transferInLabel = formatUsd3(transferUsdFromCent, "+", "c-yellow");
    if (transferUsdFromCent > 0) {
      transferInLabel += `<br/><span class="link-badge to-cent" onclick="switchAccountTab(1, ${m})">← Lihat di Cent</span>`;
    }

    let topUpStdLabelStr = `<span class="c-gray">—</span>`;
    if (topUpStdUsd > 0) topUpStdLabelStr = formatTopUpStd(topUpStdUsd, currentDepIdr);
    else if (isTopupActive && !threshHit)
      topUpStdLabelStr = `<div class="val-box"><span class="c-gray" style="font-size:11px;">$0.00</span><span class="c-blue" style="font-size:10px;">→ Ke Cent</span></div>`;

    const stdVolLabel = stdCanRun
      ? `<span class="badge badge-wait val-main c-white" style="font-size:14px;">${startLotStd.toFixed(2)}</span>`
      : `<span class="badge badge-wait">Wait min $${fmtN(stdStep)}</span>`;

    const stdProfGrossLabel = formatUsd3(stdProfitGross, "+", "c-green");
    const stdKomisiLabel = applyCommStd
      ? formatUsd3(stdKomisiBulan, "-", "c-red")
      : `<span class="c-gray">—</span>`;
    const withdrawLabel = formatUsd3(withdrawUsd, "-", "c-red");
    const stdCloseLabel = formatUsd3(stdBal, "", "c-purple");
    const accumWdLabel = formatUsd3(accumWdUsd, "", "c-green");

    stdBody.innerHTML += `<tr class="${rowCls}" id="std-row-${m}">
        <td><strong style="color:#94a3b8;">Bln ${m}</strong></td>
        <td>${stdOpenLabel}</td>
        <td>${transferInLabel}</td>
        <td>${topUpStdLabelStr}</td>
        <td style="text-align:center;">${stdVolLabel}</td>
        <td>${stdProfGrossLabel}</td>
        <td>${stdKomisiLabel}</td>
        <td>${withdrawLabel}</td>
        <td>${stdCloseLabel}</td>
        <td style="border-left:1px dashed #334155;">${accumWdLabel}</td>
    </tr>`;
  }

  /* ── Summary ── */
  el("s_topup").innerText = "Rp " + fmtN(totalTopUpIdr);
  el("s_topup_usd").innerText = "$" + fmtN(totalTopUpUsd, 2);

  el("s_cent").innerText = fmtN(Math.round(centBal)) + " USC";
  el("s_cent_usd").innerText = "$" + fmtN(centBal / 100, 2);

  el("s_std").innerText = "$" + fmtN(stdBal, 2);
  el("s_std_idr").innerText = "Rp " + fmtN(Math.round(stdBal * kurs));

  el("s_wd").innerText = "$" + fmtN(accumWdUsd, 2);
  el("s_wd_idr").innerText = "Rp " + fmtN(Math.round(accumWdUsd * kurs));

  el("s_komisi_cent").innerText = "$" + fmtN(totalKomisiCentUsd, 2);
  el("s_komisi_cent_idr").innerText = "Rp " + fmtN(Math.round(totalKomisiCentUsd * kurs));

  el("s_komisi_std").innerText = "$" + fmtN(totalKomisiStdUsd, 2);
  el("s_komisi_std_idr").innerText = "Rp " + fmtN(Math.round(totalKomisiStdUsd * kurs));

  let lastLots = 0;
  let lastPassive = 0;
  if (stdBal >= stdStep) {
    lastLots = Math.floor(stdBal / stdStep) * 0.01;
    let pRun = stdBal;
    for (let w = 1; w <= 4; w++) {
      let lots = Math.floor(pRun / stdStep) * 0.01;
      let wpGross = (lots / 0.01) * stdStep * (pctStd / 100);
      let wpNet = wpGross;
      if (applyCommStd) wpNet = wpGross - wpGross * (commStdPct / 100);
      lastPassive += wpNet;
      pRun += wpNet;
    }
  }

  el("p_usd").innerText = "$" + fmtN(lastPassive, 2);
  el("p_idr").innerText = "Rp " + fmtN(Math.round(lastPassive * kurs));
  el("p_lots").innerText = lastLots.toFixed(2) + " lot";

  chartCache = { labels, centChart, stdChart, wdChart };
  renderChart();
}

/* ── Chart ── */
function switchTab(n) {
  currentTab = n;
  el("tab1").className = "tab-btn" + (n === 1 ? " active-blue" : "");
  el("tab2").className = "tab-btn" + (n === 2 ? " active-purple" : "");
  el("tab3").className = "tab-btn" + (n === 3 ? " active-green" : "");
  renderChart();
}

function renderChart() {
  if (!chartCache) return;
  const { labels, centChart, stdChart, wdChart } = chartCache;
  const ctx = el("growthChart").getContext("2d");
  if (myChart) myChart.destroy();

  let ds = [];
  if (currentTab === 1) {
    ds = [
      {
        label: "Cent Account (USD equiv)",
        data: centChart,
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.08)",
        borderWidth: 2,
        fill: true,
        tension: 0.3,
      },
    ];
  } else if (currentTab === 2) {
    ds = [
      {
        label: "Standard Account (USD)",
        data: stdChart,
        borderColor: "#a855f7",
        backgroundColor: "rgba(168,85,247,0.08)",
        borderWidth: 2,
        fill: true,
        tension: 0.3,
      },
    ];
  } else {
    ds = [
      {
        label: "Akumulasi Withdraw (USD)",
        data: wdChart,
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.08)",
        borderWidth: 2,
        fill: true,
        tension: 0.3,
      },
    ];
  }

  myChart = new Chart(ctx, {
    type: "line",
    data: { labels, datasets: ds },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: "#94a3b8", boxWidth: 12, font: { size: 11 } },
        },
      },
      scales: {
        y: {
          grid: { color: "#1e293b" },
          ticks: {
            color: "#64748b",
            font: { size: 10 },
            callback: (v) => "$" + v,
          },
        },
        x: {
          grid: { display: false },
          ticks: { color: "#64748b", font: { size: 10 } },
        },
      },
    },
  });
}

window.onload = ambilLiveKurs;
