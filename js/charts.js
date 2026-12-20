/**
 * ExpenZo - Zero-Dependency HTML5 Canvas Charts
 * Renders clean, HiDPI, responsive charts with interactive hover tooltips:
 *   1. drawBarChart()       - Income vs Expense grouped bar chart
 *   2. drawDoughnutChart()  - Expense by Category doughnut chart
 *   3. drawLineAreaChart()  - Monthly Spending Trend line + area chart
 */

function setupCanvasHiDPI(canvas) {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : canvas.width || 400;
    const height = Number(canvas.dataset.height) || (parent ? parent.clientHeight : 260) || 260;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
}

function getNiceStep(maxVal, targetTicks = 4) {
    if (maxVal <= 0) return 5000;
    const raw = maxVal / targetTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    if (norm <= 1) return mag;
    if (norm <= 2) return 2 * mag;
    if (norm <= 2.5) return 2.5 * mag;
    if (norm <= 5) return 5 * mag;
    return 10 * mag;
}

function formatAxisLabel(value) {
    if (value === 0) return "0";
    if (value >= 1000) {
        const k = value / 1000;
        return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
    }
    return String(value);
}

function getOrCreateTooltip(container) {
    if (!container) return null;
    container.style.position = "relative";
    let tip = container.querySelector(".chart-tooltip");
    if (!tip) {
        tip = document.createElement("div");
        tip.className = "chart-tooltip";
        container.appendChild(tip);
    }
    return tip;
}

function drawRoundedBar(ctx, x, y, width, height, radius) {
    if (height <= 0) return;
    const r = Math.min(radius, width / 2, height);
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
    ctx.fill();
}

/**
 * Draw a grouped bar chart comparing Income (green) and Expense (red).
 */
function drawBarChart(canvas, series) {
    if (!canvas) return;
    const { ctx, width, height } = setupCanvasHiDPI(canvas);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 18, right: 16, bottom: 32, left: 46 };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);

    const maxData = series.reduce((acc, item) => Math.max(acc, item.income, item.expense), 0);
    const step = getNiceStep(maxData || 10000, 4);
    const yMax = Math.max(step * 4, Math.ceil((maxData || step) / step) * step);

    // Gridlines and Y-axis labels
    ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let v = 0; v <= yMax; v += step) {
        const y = pad.top + plotH - (v / yMax) * plotH;
        ctx.strokeStyle = v === 0 ? "#cbd5e1" : "#eef2f6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.fillText(formatAxisLabel(v), pad.left - 10, y);
    }

    const groupCount = series.length || 1;
    const slotW = plotW / groupCount;
    const barW = Math.min(18, Math.max(6, slotW * 0.27));
    const gap = Math.min(6, Math.max(2, slotW * 0.08));
    const hitAreas = [];

    series.forEach((item, i) => {
        const centerX = pad.left + slotW * i + slotW / 2;
        const incH = (item.income / yMax) * plotH;
        const expH = (item.expense / yMax) * plotH;

        const incX = centerX - barW - gap / 2;
        const expX = centerX + gap / 2;

        // Income bar (green)
        ctx.fillStyle = "#16a34a";
        drawRoundedBar(ctx, incX, pad.top + plotH - incH, barW, incH, 5);

        // Expense bar (red)
        ctx.fillStyle = "#ef4444";
        drawRoundedBar(ctx, expX, pad.top + plotH - expH, barW, expH, 5);

        // X-axis label
        ctx.fillStyle = "#475569";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
        ctx.fillText(item.label, centerX, pad.top + plotH + 10);

        hitAreas.push({
            xStart: pad.left + slotW * i,
            xEnd: pad.left + slotW * (i + 1),
            centerX,
            label: item.label,
            income: item.income,
            expense: item.expense
        });
    });

    // Interactive hover tooltip
    const tooltip = getOrCreateTooltip(canvas.parentElement);
    canvas.onmousemove = (e) => {
        if (!tooltip) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const match = hitAreas.find((h) => mx >= h.xStart && mx <= h.xEnd);
        if (!match) {
            tooltip.classList.remove("visible");
            return;
        }
        tooltip.innerHTML = `
            <div class="chart-tooltip-title">${escapeHtml(match.label)}</div>
            <div class="chart-tooltip-row"><span class="dot dot-green"></span>Income: <strong>${formatCurrency(match.income)}</strong></div>
            <div class="chart-tooltip-row"><span class="dot dot-red"></span>Expense: <strong>${formatCurrency(match.expense)}</strong></div>
        `;
        const tipX = Math.min(Math.max(match.centerX, 70), width - 70);
        tooltip.style.left = `${tipX}px`;
        tooltip.style.top = `12px`;
        tooltip.classList.add("visible");
    };
    canvas.onmouseleave = () => {
        if (tooltip) tooltip.classList.remove("visible");
    };
}

/**
 * Draw a doughnut chart showing expense breakdown by category.
 */
function drawDoughnutChart(canvas, items, totalAmount) {
    if (!canvas) return;
    const { ctx, width, height } = setupCanvasHiDPI(canvas);
    ctx.clearRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const outerR = Math.max(40, Math.min(width, height) / 2 - 12);
    const innerR = outerR * 0.62;

    if (!items || items.length === 0 || totalAmount <= 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, (outerR + innerR) / 2, 0, Math.PI * 2);
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = outerR - innerR;
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
        ctx.fillText("No expenses", cx, cy);
        return;
    }

    let startAngle = -Math.PI / 2;
    const slices = [];

    items.forEach((item) => {
        const sliceAngle = (item.amount / totalAmount) * Math.PI * 2;
        const endAngle = startAngle + sliceAngle;

        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAngle, endAngle);
        ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();

        // Crisp white gap between slices
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();

        slices.push({ startAngle, endAngle, item });
        startAngle = endAngle;
    });

    // Center label
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "500 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText("Total", cx, cy - 11);

    ctx.fillStyle = "#0f172a";
    ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(formatCurrency(totalAmount), cx, cy + 12);

    // Interactive hover tooltip
    const tooltip = getOrCreateTooltip(canvas.parentElement);
    canvas.onmousemove = (e) => {
        if (!tooltip) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const dx = mx - cx;
        const dy = my - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < innerR || dist > outerR) {
            tooltip.classList.remove("visible");
            return;
        }

        let angle = Math.atan2(dy, dx);
        if (angle < -Math.PI / 2) angle += Math.PI * 2;

        const match = slices.find((s) => angle >= s.startAngle && angle <= s.endAngle);
        if (!match) {
            tooltip.classList.remove("visible");
            return;
        }
        tooltip.innerHTML = `
            <div class="chart-tooltip-title">${escapeHtml(match.item.name)}</div>
            <div class="chart-tooltip-row"><strong>${formatCurrency(match.item.amount)}</strong> (${match.item.percent}%)</div>
        `;
        tooltip.style.left = `${Math.min(Math.max(mx, 60), width - 60)}px`;
        tooltip.style.top = `${Math.max(0, my - 56)}px`;
        tooltip.classList.add("visible");
    };
    canvas.onmouseleave = () => {
        if (tooltip) tooltip.classList.remove("visible");
    };
}

/**
 * Draw a line + gradient area chart showing Monthly Spending Trend.
 */
function drawLineAreaChart(canvas, series) {
    if (!canvas) return;
    const { ctx, width, height } = setupCanvasHiDPI(canvas);
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 18, right: 20, bottom: 32, left: 48 };
    const plotW = Math.max(10, width - pad.left - pad.right);
    const plotH = Math.max(10, height - pad.top - pad.bottom);

    const maxData = series.reduce((acc, item) => Math.max(acc, item.income, item.expense), 0);
    const step = getNiceStep(maxData || 10000, 4);
    const yMax = Math.max(step * 4, Math.ceil((maxData || step) / step) * step);

    // Gridlines and Y-axis labels
    ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    for (let v = 0; v <= yMax; v += step) {
        const y = pad.top + plotH - (v / yMax) * plotH;
        ctx.strokeStyle = v === 0 ? "#cbd5e1" : "#eef2f6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.fillText(formatAxisLabel(v), pad.left - 10, y);
    }

    if (!series || series.length === 0) return;

    const xFor = (i) =>
        series.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (series.length - 1)) * plotW;
    const yFor = (val) => pad.top + plotH - (val / yMax) * plotH;

    const drawSeries = (key, strokeColor, fillTop, fillBottom) => {
        // Area fill
        const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
        grad.addColorStop(0, fillTop);
        grad.addColorStop(1, fillBottom);

        ctx.beginPath();
        series.forEach((item, i) => {
            const x = xFor(i);
            const y = yFor(item[key]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.lineTo(xFor(series.length - 1), pad.top + plotH);
        ctx.lineTo(xFor(0), pad.top + plotH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Line stroke
        ctx.beginPath();
        series.forEach((item, i) => {
            const x = xFor(i);
            const y = yFor(item[key]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.25;
        ctx.stroke();

        // Data point markers
        series.forEach((item, i) => {
            const x = xFor(i);
            const y = yFor(item[key]);
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = strokeColor;
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });
    };

    drawSeries("income", "#16a34a", "rgba(22, 163, 74, 0.22)", "rgba(22, 163, 74, 0.01)");
    drawSeries("expense", "#ef4444", "rgba(239, 68, 68, 0.20)", "rgba(239, 68, 68, 0.01)");

    // X-axis labels
    ctx.fillStyle = "#475569";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "12px 'Segoe UI', system-ui, sans-serif";
    series.forEach((item, i) => {
        ctx.fillText(item.label, xFor(i), pad.top + plotH + 10);
    });

    // Interactive hover tooltip
    const tooltip = getOrCreateTooltip(canvas.parentElement);
    canvas.onmousemove = (e) => {
        if (!tooltip) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        let closestIdx = 0;
        let minDist = Infinity;

        series.forEach((_, i) => {
            const dist = Math.abs(mx - xFor(i));
            if (dist < minDist) {
                minDist = dist;
                closestIdx = i;
            }
        });

        const item = series[closestIdx];
        const x = xFor(closestIdx);
        tooltip.innerHTML = `
            <div class="chart-tooltip-title">${escapeHtml(item.label)}</div>
            <div class="chart-tooltip-row"><span class="dot dot-green"></span>Income: <strong>${formatCurrency(item.income)}</strong></div>
            <div class="chart-tooltip-row"><span class="dot dot-red"></span>Expense: <strong>${formatCurrency(item.expense)}</strong></div>
        `;
        tooltip.style.left = `${Math.min(Math.max(x, 70), width - 70)}px`;
        tooltip.style.top = `10px`;
        tooltip.classList.add("visible");
    };
    canvas.onmouseleave = () => {
        if (tooltip) tooltip.classList.remove("visible");
    };
}
