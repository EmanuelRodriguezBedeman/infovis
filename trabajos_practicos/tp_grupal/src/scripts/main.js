// Gráfico 1 (Altair / Vega-Lite).
// eda.ipynb genera src/graphs/pbi_lineas.json con los datos ya procesados;
// acá se incrusta en el contenedor #chart-lines con Vega-Embed.
vegaEmbed("#chart-lines", "src/graphs/pbi_lineas.json", { actions: false });
