# Analisis API World Bank Data

## Objetivo

Identificar, en la API Data360 del Banco Mundial, la serie de PIB por habitante en dólares corrientes y documentar la ruta de consulta que la recupera. El identificador es `WB_WDI_NY_GDP_PCAP_CD`: **WB** (World Bank), **WDI** (World Development Indicators), **NY** (cuentas nacionales), **GDP** (gross domestic product), **PCAP** (per capita) y **CD** (current US dollars). Pertenece a la base `WB_WDI`. En el catálogo temático del sitio queda bajo Prosperity, Growth and Jobs y Growth.

## Definiciones

**Indicador.** Una medición con nombre, unidad y una lista de números. Es el termómetro, no cada lectura. "GDP per capita (current US$)" es el indicador. Que Argentina haya registrado unos 14.262 dólares en 2023 es una observación de ese indicador.

**Tópico.** La etiqueta de estante, distinta de la base que publica la serie. Dos bases pueden ofrecer el mismo nombre y solo una estar en el estante buscado. En WDI el estante es Prosperity, luego Growth and Jobs, luego Growth. `WB_GS_NY_GDP_PCAP_CD` se llama igual y no tiene estante. Por eso una búsqueda por texto no alcanza para llegar al camino del sitio.

**Faceta.** Un conteo del catálogo, sin abrir las series. Equivale a preguntar cuántos libros hay en cada estante, sin leerlos. Pedida sobre `database_id`, devuelve cada base y su cantidad de indicadores. No devuelve el PIB.

## Procedimiento

1. La faceta de `POST /data360/searchv2` registra a `WB_WDI` entre las bases del índice, con 1.546 indicadores.
2. La búsqueda textual "GDP per capita current US" ordena por similitud del nombre. El primer identificador es `WB_GS_NY_GDP_PCAP_CD`, sin tópicos.
3. El filtro `topics/any(t: t/name eq 'Growth and Jobs')` retiene `WB_WDI_NY_GDP_PCAP_CD`.
4. `POST /data360/metadata` confirma el nombre, la periodicidad anual, la definición y el árbol Prosperity, Growth and Jobs, Growth.
5. `GET /data360/disaggregation` establece los cortes disponibles: área de referencia y año, en dólares.
6. `GET /data360/data` recupera las observaciones. El archivo consolidado incluye todas las áreas y todos los años de la serie.

## Endpoints aplicados a esta serie

### `POST /data360/searchv2`

Localiza series en el catálogo y agrega conteos por faceta. En este trabajo cumple dos funciones: inventariar bases y aislar el indicador del tópico Growth and Jobs. No devuelve observaciones.

Inventario de bases:

```json
{
  "count": true,
  "search": "*",
  "top": 0,
  "facets": ["series_description/database_id,count:200"]
}
```

Selección por tópico:

```json
{
  "count": true,
  "search": "GDP per capita current US",
  "filter": "series_description/topics/any(t: t/name eq 'Growth and Jobs')",
  "select": "series_description/idno, series_description/name, series_description/database_id",
  "top": 5
}
```

El resultado relevante es `WB_WDI_NY_GDP_PCAP_CD`.

### `GET /data360/indicators`

Enumera los identificadores de una base. Verifica que la serie pertenezca a `WB_WDI`. No filtra por tópico.

```http
GET /data360/indicators?datasetId=WB_WDI
```

La respuesta contiene 1.546 identificadores, entre ellos `WB_WDI_NY_GDP_PCAP_CD`.

### `POST /data360/metadata`

Recupera la ficha: nombre, definición, periodicidad y tópicos. El criterio va en el cuerpo, campo `query`.

```json
{
  "query": "&$filter=series_description/idno eq 'WB_WDI_NY_GDP_PCAP_CD'&$select=series_description/idno,series_description/name,series_description/database_id,series_description/definition_long,series_description/periodicity,series_description/topics"
}
```

La ficha describe una serie anual: el ingreso generado en el territorio dividido por la población, expresado en dólares corrientes, sin ajuste por inflación.

### `GET /data360/disaggregation`

Informa las dimensiones por las que la serie puede partirse y los códigos válidos de cada una. No entrega montos.

```http
GET /data360/disaggregation?datasetId=WB_WDI&indicatorId=WB_WDI_NY_GDP_PCAP_CD
```

Para esta serie, `REF_AREA` reúne países y agregados (262 códigos), `TIME_PERIOD` cubre 1960–2025, `FREQ` es `A` y `UNIT_MEASURE` es `USD`. Sexo, edad y urbanización quedan en `_T` (total). Las dimensiones adicionales quedan en `_Z` (no aplica).

### `GET /data360/data`

Descarga las observaciones. Requiere base e indicador. Cada respuesta incluye hasta 1.000 filas. `skip` solicita la página siguiente.

```http
GET /data360/data?DATABASE_ID=WB_WDI&INDICATOR=WB_WDI_NY_GDP_PCAP_CD&timePeriodFrom=1960&timePeriodTo=2025&top=1000&skip=0
```

Cada fila trae `REF_AREA`, `TIME_PERIOD` y `OBS_VALUE`. Sin filtrar `REF_AREA`, la consulta abarca todas las áreas. El archivo `data/gdp_per_capita_current_usd.csv` consolida las páginas: 14.811 filas, 262 áreas, 1960–2025, con países (por ejemplo `ARG`) y agregados (`WLD`, `LCN`, `HIC`).
