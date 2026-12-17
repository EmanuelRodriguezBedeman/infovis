const bands = [
  { label: "Menos de 2.000", n: 36, note: "Burundi, 216 dólares. Afganistán, 417." },
  { label: "De 2.000 a 10.000", n: 71, note: "Aquí cae la mediana, 7.951 dólares." },
  { label: "De 10.000 a 30.000", n: 45, note: "Argentina, 13.970 dólares. Brasil, 10.311." },
  { label: "Más de 30.000", n: 47, note: "47 países. Mónaco encabeza la lista y no estira esta barra: la barra cuenta países." }
];

const ns = "http://www.w3.org/2000/svg";

function el(name, attrs) {
  const node = document.createElementNS(ns, name);
  for (const key in attrs) node.setAttribute(key, attrs[key]);
  return node;
}

function text(x, y, value, size) {
  const node = el("text", {
    x,
    y,
    "font-family": "Times New Roman, Times, serif",
    "font-size": size || 14,
    fill: "#141414"
  });
  node.textContent = value;
  return node;
}

function drawBands() {
  const svg = document.getElementById("chart-bands");
  const max = 71;
  const base = 250;
  bands.forEach((band, i) => {
    const x = 70 + i * 145;
    const h = Math.round((band.n / max) * 180);
    const y = base - h;
    const rect = el("rect", {
      x,
      y,
      width: 84,
      height: h,
      fill: i === 2 ? "#141414" : "none",
      stroke: "#141414",
      "stroke-width": 1.4
    });
    rect.style.cursor = "pointer";
    const show = () => {
      document.getElementById("read-bands").textContent =
        band.label + " dólares: " + band.n + " países. " + band.note;
    };
    rect.addEventListener("pointerenter", show);
    rect.addEventListener("focus", show);
    svg.appendChild(rect);
    const count = text(x + 42, y - 8, String(band.n), 16);
    count.setAttribute("text-anchor", "middle");
    svg.appendChild(count);
    const label = text(x + 42, 274, band.label, 12);
    label.setAttribute("text-anchor", "middle");
    svg.appendChild(label);
  });
  svg.appendChild(el("line", { x1: 50, y1: base, x2: 610, y2: base, stroke: "#141414" }));
}

drawBands();
