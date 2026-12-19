// ============================================================================
// Gráficos 2 y 3 (Observable / D3)
//
// Los datos que se muestran salen procesados desde eda.ipynb:
//   - src/data/pobreza_pbi.json      -> gráfico 2 (dispersión)
//   - src/data/mapa_indicadores.json -> gráfico 3 (mapa plano)
//
// Los nombres llegan en el campo "nombre" desde REF_AREA_LABEL, la columna de
// los CSV de Data360, así que este archivo no cruza nombres con ninguna lista
// externa. La región también viene resuelta en "region" (en los agregados
// coincide con el propio nombre). El archivo se organiza en tres bloques:
//   1. Utilidades compartidas (formato de números y tooltip).
//   2. Gráfico 2: dispersión de pobreza vs. PBI con selector de año.
//   3. Gráfico 3: mapa plano con selección y comparación de países.
// ============================================================================

// ---------------------------------------------------------------------------
// 1. Utilidades compartidas
// ---------------------------------------------------------------------------

const fmtInteger = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmtDecimal = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

// Definición única de los indicadores del mapa: clave en el JSON, etiqueta
// visible y forma de formatear el valor.
const INDICATOR_SPECS = [
  {
    key: "pbi",
    label: "PBI por habitante",
    format: (value) => fmtInteger.format(value) + " USD",
  },
  {
    key: "pobreza",
    label: "Pobreza multidimensional",
    format: (value) => fmtDecimal.format(value) + "%",
  },
  {
    key: "gini",
    label: "Índice de Gini",
    format: (value) => fmtDecimal.format(value),
  },
  {
    key: "fem_labor",
    label: "Participación laboral femenina",
    format: (value) => fmtDecimal.format(value) + "%",
  },
  {
    key: "fecundidad",
    label: "Fecundidad",
    format: (value) => fmtDecimal.format(value) + " hijos por mujer",
  },
];

// Tooltip único, reutilizado por los dos gráficos D3.
const tooltip = document.createElement("div");
tooltip.className = "chart-tip";
document.body.appendChild(tooltip);

// Muestra un tooltip con una línea por elemento. La primera línea es el título.
function showTooltip(event, lines) {
  tooltip.replaceChildren();
  lines.forEach((line, index) => {
    const row = document.createElement("div");
    if (index === 0) row.className = "chart-tip-title";
    row.textContent = line;
    tooltip.appendChild(row);
  });
  tooltip.classList.add("is-on");
  moveTooltip(event);
}

// Ubica el tooltip junto al cursor sin que se salga de la ventana.
function moveTooltip(event) {
  const gap = 14;
  const margin = 8;
  tooltip.style.left = event.clientX + gap + "px";
  tooltip.style.top = event.clientY + gap + "px";

  const rect = tooltip.getBoundingClientRect();
  if (event.clientX + gap + rect.width > window.innerWidth - margin) {
    tooltip.style.left = Math.max(margin, event.clientX - rect.width - gap) + "px";
  }
  if (event.clientY + gap + rect.height > window.innerHeight - margin) {
    tooltip.style.top = Math.max(margin, event.clientY - rect.height - gap) + "px";
  }
}

function hideTooltip() {
  tooltip.classList.remove("is-on");
}

// Devuelve el valor formateado con su año, por ejemplo "13.970 USD (2024)".
function indicatorText(spec, entry) {
  return spec.format(entry.valor) + " (" + entry.anio + ")";
}

// Normaliza un registro de los JSON del EDA. El nombre ya viene desde
// REF_AREA_LABEL; si faltara, se usa el código. La región solo puede faltar en
// casos borde: se usa el nombre, igual que hace el EDA con los agregados.
function normalizeRecord(record) {
  const nombre = record.nombre || record.codigo;
  return {
    ...record,
    nombre,
    region: record.region || nombre,
  };
}

// Texto en minúsculas y sin tildes, para comparar nombres de forma laxa.
function normalizeName(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// ---------------------------------------------------------------------------
// 2. Gráfico 2: pobreza multidimensional vs. PBI por habitante
// ---------------------------------------------------------------------------

async function drawPovertyChart() {
  const host = document.getElementById("chart-poverty");
  if (!host) return;

  // Cada fila es un país con su dato de pobreza multidimensional y el PBI
  // del mismo año. La tabla tiene una observación por país (2019 a 2024).
  const rawData = await d3.json("src/data/pobreza_pbi.json");
  const data = rawData
    .map(normalizeRecord)
    .filter((d) => d.pbi != null && d.pobreza != null);
  if (!data.length) return;

  const years = [...new Set(data.map((d) => d.anio))].sort(d3.ascending);

  // Dimensiones SVG (relación fija con el ancho del contenedor).
  const margin = { top: 28, right: 28, bottom: 58, left: 78 };
  const width = host.clientWidth || 640;
  const height = Math.round(width * 0.52);
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Escalas fijas para todos los años: los puntos no cambian de lugar al
  // mover la barra deslizable, solo aparecen o desaparecen.
  const x = d3.scaleLog()
    .domain(d3.extent(data, (d) => d.pbi))
    .range([0, innerWidth])
    .nice();
  const y = d3.scaleLinear()
    .domain([0, d3.max(data, (d) => d.pobreza)])
    .nice()
    .range([innerHeight, 0]);

  const svg = d3.select(host).append("svg")
    .attr("viewBox", [0, 0, width, height])
    .attr("role", "img")
    .attr("aria-label", "Diagrama de dispersión de pobreza multidimensional en función del PBI por habitante");

  const g = svg.append("g")
    .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

  drawPovertyAxes(g, x, y, innerWidth, innerHeight);

  // Capa de puntos del año elegido y capa del resaltado de Argentina.
  const dotsLayer = g.append("g").attr("class", "poverty-dots");
  const highlightLayer = g.append("g").attr("class", "poverty-highlight");

  const slider = document.getElementById("poverty-year");
  const yearOutput = document.getElementById("poverty-year-value");
  const ticksHost = document.getElementById("poverty-year-ticks");
  const readout = document.getElementById("read-poverty");

  // Dibuja solamente los países del año seleccionado.
  function renderYear(year) {
    const rows = data.filter((d) => d.anio === year);

    dotsLayer.selectAll("circle")
      .data(rows, (d) => d.codigo)
      .join(
        (enter) => enter.append("circle")
          .attr("r", 6)
          .attr("fill", "#b23a2f")
          .attr("stroke", "#f3efe6")
          .attr("stroke-width", 1.5)
          .on("pointermove", (event, d) => showPovertyTooltip(event, d))
          .on("pointerleave", hideTooltip),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr("cx", (d) => x(d.pbi))
      .attr("cy", (d) => y(d.pobreza));

    drawArgentinaHighlight(highlightLayer, rows, x, y);

    if (yearOutput) yearOutput.textContent = year;
    if (readout) {
      readout.textContent =
        "Año " + year + ": " + rows.length +
        " países con dato. Pase el cursor sobre un punto.";
    }
    updateActiveTick(ticksHost, year);
  }

  // La barra usa índices 0..n-1 con paso 1, así se detiene en cada año.
  slider.min = 0;
  slider.max = years.length - 1;
  slider.step = 1;
  slider.value = years.length - 1;

  buildYearTicks(ticksHost, years);
  slider.addEventListener("input", () => {
    renderYear(years[Number(slider.value)]);
  });

  renderYear(years[years.length - 1]);
}

// Grilla horizontal, ejes y etiquetas del gráfico de dispersión.
function drawPovertyAxes(g, x, y, innerWidth, innerHeight) {
  g.append("g")
    .attr("class", "poverty-grid")
    .selectAll("line")
    .data(y.ticks(5))
    .join("line")
    .attr("x1", 0)
    .attr("x2", innerWidth)
    .attr("y1", (d) => y(d))
    .attr("y2", (d) => y(d));

  g.append("g")
    .attr("class", "poverty-axis")
    .attr("transform", "translate(0," + innerHeight + ")")
    .call(d3.axisBottom(x).ticks(6, "~s"));

  g.append("g")
    .attr("class", "poverty-axis")
    .call(d3.axisLeft(y).ticks(5).tickFormat((d) => d + "%"));

  g.append("text")
    .attr("class", "poverty-label")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 44)
    .attr("text-anchor", "middle")
    .text("PBI por habitante (USD corrientes, escala logarítmica)");

  g.append("text")
    .attr("class", "poverty-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -innerHeight / 2)
    .attr("y", -54)
    .attr("text-anchor", "middle")
    .text("Pobreza multidimensional (% de la población)");
}

// Anillo y etiqueta para destacar a Argentina cuando está en el año elegido.
function drawArgentinaHighlight(layer, rows, x, y) {
  layer.selectAll("*").remove();
  const argentina = rows.find((d) => d.codigo === "ARG");
  if (!argentina) return;

  layer.append("circle")
    .attr("cx", x(argentina.pbi))
    .attr("cy", y(argentina.pobreza))
    .attr("r", 11)
    .attr("fill", "none")
    .attr("stroke", "#1c1c1c")
    .attr("stroke-width", 2);

  layer.append("text")
    .attr("class", "poverty-note")
    .attr("x", x(argentina.pbi) + 15)
    .attr("y", y(argentina.pobreza) - 10)
    .text("Argentina " + argentina.anio);
}

// Crea las marcas de año debajo de la barra deslizable.
function buildYearTicks(host, years) {
  if (!host) return;
  host.replaceChildren();
  years.forEach((year, index) => {
    const tick = document.createElement("span");
    tick.textContent = year;
    tick.dataset.year = year;
    const position = years.length > 1 ? (index / (years.length - 1)) * 100 : 50;
    tick.style.left = position + "%";
    host.appendChild(tick);
  });
}

function updateActiveTick(host, activeYear) {
  if (!host) return;
  [...host.children].forEach((tick) => {
    tick.classList.toggle("is-active", Number(tick.dataset.year) === activeYear);
  });
}

function showPovertyTooltip(event, d) {
  showTooltip(event, [
    d.nombre + " (" + d.anio + ")",
    "PBI por habitante: " + fmtInteger.format(d.pbi) + " USD",
    "Pobreza multidimensional: " + fmtDecimal.format(d.pobreza) + "%",
  ]);

  const readout = document.getElementById("read-poverty");
  if (readout) {
    readout.textContent =
      d.nombre + " (" + d.anio + "). PBI: " + fmtInteger.format(d.pbi) +
      " dólares por habitante. Pobreza multidimensional: " +
      fmtDecimal.format(d.pobreza) + "% de la población.";
  }
}

// ---------------------------------------------------------------------------
// 3. Gráfico 3: mapa plano con detalle y comparación por país
// ---------------------------------------------------------------------------

// Color del mapa según el último PBI disponible (cuatro franjas).
function mapColor(pbiEntry) {
  if (!pbiEntry) return "#efeae0";
  const value = pbiEntry.valor;
  if (value < 2000) return "#d4cec2";
  if (value < 10000) return "#a39b8c";
  if (value < 30000) return "#5e584e";
  return "#1c1c1c";
}

function emptyMessage(text) {
  const paragraph = document.createElement("p");
  paragraph.className = "country-empty";
  paragraph.textContent = text;
  return paragraph;
}

// Ficha con el nombre, la región y los cinco indicadores disponibles.
function buildCountryDetail(record) {
  const detail = document.createElement("div");
  detail.className = "country-detail";

  const name = document.createElement("h5");
  name.className = "country-name";
  name.textContent = record.nombre;

  const meta = document.createElement("p");
  meta.className = "country-meta";
  meta.textContent = record.codigo + " · " + record.region;

  const list = document.createElement("dl");
  list.className = "indicator-list";

  INDICATOR_SPECS.forEach((spec) => {
    const row = document.createElement("div");
    row.className = "indicator-row";

    const term = document.createElement("dt");
    term.textContent = spec.label;

    const value = document.createElement("dd");
    const entry = record[spec.key];
    if (entry) {
      value.textContent = indicatorText(spec, entry);
    } else {
      value.textContent = "Sin dato";
      value.classList.add("is-missing");
    }

    row.append(term, value);
    list.appendChild(row);
  });

  detail.append(name, meta, list);
  return detail;
}

// Controla el recuadro de abajo del mapa: país seleccionado, país de
// comparación y botón CLEAR. Avisa de cada cambio con onChange(seleccion).
function setupCountryPanel(dataByCode, allRecords, onChange) {
  const primaryHost = document.getElementById("country-primary");
  const compareBody = document.getElementById("compare-body");
  const compareSelect = document.getElementById("compare-select");
  const clearButton = document.getElementById("clear-selection");
  const readout = document.getElementById("read-map");
  if (!primaryHost || !compareBody || !compareSelect || !clearButton) return null;

  const defaultReadout =
    "Haga clic en un país y luego en otro para verlos y compararlos.";
  const selection = { primary: null, compare: null };
  const sortedRecords = allRecords
    .slice()
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  function fillCompareOptions() {
    compareSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = selection.primary
      ? "Elija un país"
      : "Elija primero un país";
    compareSelect.appendChild(placeholder);

    if (!selection.primary) {
      compareSelect.disabled = true;
      return;
    }

    sortedRecords.forEach((record) => {
      if (record.codigo === selection.primary) return;
      const option = document.createElement("option");
      option.value = record.codigo;
      option.textContent = record.nombre;
      compareSelect.appendChild(option);
    });
    compareSelect.disabled = false;
    compareSelect.value = selection.compare || "";
  }

  function renderPrimary() {
    primaryHost.replaceChildren();
    if (!selection.primary) {
      primaryHost.appendChild(
        emptyMessage("Haga clic en un país del mapa para ver sus indicadores."),
      );
      return;
    }
    primaryHost.appendChild(buildCountryDetail(dataByCode.get(selection.primary)));
  }

  function renderCompare() {
    compareBody.replaceChildren();
    if (!selection.primary) {
      compareBody.appendChild(
        emptyMessage("Seleccione primero un país en el mapa."),
      );
      return;
    }
    if (!selection.compare) {
      compareBody.appendChild(
        emptyMessage(
          "Haga clic en otro país del mapa o elíjalo en el selector para comparar.",
        ),
      );
      return;
    }
    compareBody.appendChild(buildCountryDetail(dataByCode.get(selection.compare)));
  }

  function notify() {
    onChange({ primary: selection.primary, compare: selection.compare });
  }

  function selectPrimary(code) {
    if (!dataByCode.has(code)) return;
    selection.primary = code;
    if (selection.compare === code) selection.compare = null;
    fillCompareOptions();
    renderPrimary();
    renderCompare();
    if (readout) {
      readout.textContent =
        "Seleccionado: " + dataByCode.get(code).nombre +
        ". Haga clic en otro país para comparar o use CLEAR para deseleccionar.";
    }
    notify();
  }

  function setCompare(code) {
    const next =
      code && code !== selection.primary && dataByCode.has(code) ? code : null;
    selection.compare = next;
    compareSelect.value = next || "";
    renderCompare();
    if (readout) {
      if (next) {
        readout.textContent =
          "Comparando " + dataByCode.get(selection.primary).nombre +
          " con " + dataByCode.get(next).nombre +
          ". Haga clic en otro país para cambiar la comparación o use CLEAR.";
      } else if (selection.primary) {
        readout.textContent =
          "Seleccionado: " + dataByCode.get(selection.primary).nombre +
          ". Haga clic en otro país para comparar o use CLEAR para deseleccionar.";
      } else {
        readout.textContent = defaultReadout;
      }
    }
    notify();
  }

  // Un clic elige el país principal; el siguiente, el de comparación. Volver a
  // tocar un país ya elegido lo quita (el principal arrastra a la comparación).
  function toggleFromMap(code) {
    if (!dataByCode.has(code)) return;
    if (selection.primary === code) {
      clearSelection();
      return;
    }
    if (selection.compare === code) {
      setCompare(null);
      return;
    }
    if (!selection.primary) {
      selectPrimary(code);
      return;
    }
    setCompare(code);
  }

  function clearSelection() {
    selection.primary = null;
    selection.compare = null;
    fillCompareOptions();
    compareSelect.value = "";
    renderPrimary();
    renderCompare();
    if (readout) readout.textContent = defaultReadout;
    notify();
  }

  compareSelect.addEventListener("change", () => setCompare(compareSelect.value));
  clearButton.addEventListener("click", clearSelection);

  if (readout) readout.textContent = defaultReadout;
  fillCompareOptions();
  renderPrimary();
  renderCompare();

  return {
    selectPrimary,
    toggleFromMap,
    getSelection: () => ({ ...selection }),
  };
}

function showMapTooltip(event, record) {
  if (!record) {
    showTooltip(event, ["Sin datos disponibles"]);
    return;
  }

  const lines = [record.nombre];
  INDICATOR_SPECS.forEach((spec) => {
    const entry = record[spec.key];
    if (entry) lines.push(spec.label + ": " + indicatorText(spec, entry));
  });
  if (lines.length === 1) lines.push("Sin indicadores disponibles");
  showTooltip(event, lines);
}

async function drawMap() {
  const host = document.getElementById("chart-map");
  if (!host) return;

  // Datos procesados en el EDA (nombres desde REF_AREA_LABEL), geometría de
  // países e ISO numérico -> alfa-3.
  const [rawIndicators, iso, world] = await Promise.all([
    d3.json("src/data/mapa_indicadores.json"),
    d3.json("https://cdn.jsdelivr.net/gh/lukes/ISO-3166-Countries-with-Regional-Codes@master/all/all.json"),
    d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"),
  ]);

  const indicators = rawIndicators.map(normalizeRecord);
  const dataByCode = new Map(indicators.map((record) => [record.codigo, record]));
  // La lista ISO solo traduce el id numérico del TopoJSON a alfa-3, que es el
  // código REF_AREA de la base; los nombres visibles salen de los JSON del EDA.
  const alpha3ByNumber = new Map(
    iso.map((row) => [Number(row["country-code"]), row["alpha-3"]]),
  );
  // Respaldo para polígonos sin id numérico (por ejemplo Kosovo): se busca el
  // nombre del polígono contra el nombre que viene desde REF_AREA_LABEL.
  const codeByName = new Map(
    indicators.map((record) => [normalizeName(record.nombre), record.codigo]),
  );
  function featureCode(feature) {
    const byId = alpha3ByNumber.get(Number(feature.id));
    if (byId) return byId;
    return codeByName.get(normalizeName(feature.properties && feature.properties.name));
  }
  const countries = topojson.feature(world, world.objects.countries).features;

  const width = host.clientWidth || 640;
  const height = Math.round(width * 0.52);
  const svg = d3.select(host).append("svg")
    .attr("viewBox", [0, 0, width, height])
    .attr("role", "img")
    .attr("aria-label", "Mapa plano del PBI por habitante");
  const projection = d3.geoEqualEarth()
    .fitExtent([[8, 8], [width - 8, height - 8]], { type: "Sphere" });
  const path = d3.geoPath(projection);

  // Océano de fondo.
  svg.append("path")
    .datum({ type: "Sphere" })
    .attr("fill", "#f7f3ea")
    .attr("stroke", "#1c1c1c")
    .attr("d", path);

  // Países: color por PBI, tooltip con todos los indicadores y clic para
  // seleccionar el país en el recuadro de detalle.
  svg.selectAll("path.country")
    .data(countries)
    .join("path")
    .attr("class", "country")
    .attr("d", path)
    .attr("fill", (d) => {
      const code = featureCode(d);
      const record = code ? dataByCode.get(code) : null;
      return mapColor(record ? record.pbi : null);
    })
    .attr("stroke", "#1c1c1c")
    .attr("stroke-width", 0.4)
    .classed("has-data", (d) => {
      const code = featureCode(d);
      return code != null && dataByCode.has(code);
    })
    .on("pointermove", (event, d) => {
      const code = featureCode(d);
      showMapTooltip(event, code ? dataByCode.get(code) : null);
    })
    .on("pointerleave", hideTooltip)
    .on("click", (event, d) => {
      const code = featureCode(d);
      if (code && dataByCode.has(code) && panel) {
        panel.toggleFromMap(code);
      }
    });

  // Capa superior para resaltar los países elegidos: halo claro + borde de
  // color, por encima del resto del mapa (que se atenúa por CSS).
  const highlightLayer = svg.append("g")
    .attr("class", "map-highlight")
    .attr("aria-hidden", "true");

  // Resalta en el mapa el país seleccionado y el de comparación.
  function updateHighlights(selection) {
    svg.classed("has-selection", Boolean(selection.primary));
    svg.selectAll("path.country")
      .classed("is-primary", (d) => featureCode(d) === selection.primary)
      .classed("is-compare", (d) => featureCode(d) === selection.compare);

    highlightLayer.selectAll("*").remove();
    const selected = [
      { code: selection.primary, className: "is-primary" },
      { code: selection.compare, className: "is-compare" },
    ].filter((item) => item.code);
    const featuresFor = (code) =>
      countries.filter((feature) => featureCode(feature) === code);

    // Primero todos los halos y después los trazos de color, así el borde de
    // un país elegido no tapa el halo del otro.
    selected.forEach(({ code }) => {
      featuresFor(code).forEach((feature) => {
        highlightLayer.append("path")
          .attr("class", "highlight-halo")
          .attr("d", path(feature));
      });
    });
    selected.forEach(({ code, className }) => {
      featuresFor(code).forEach((feature) => {
        highlightLayer.append("path")
          .attr("class", "highlight-core " + className)
          .attr("d", path(feature));
      });
    });
  }

  const panel = setupCountryPanel(dataByCode, indicators, updateHighlights);
}

// ---------------------------------------------------------------------------
// Inicio: se dibujan los dos gráficos cuando el DOM ya existe.
// ---------------------------------------------------------------------------

drawPovertyChart();
drawMap();
