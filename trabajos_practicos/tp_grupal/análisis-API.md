# Analisis API World Bank Data

## Objetivo

Identificar, en la API Data360 del Banco Mundial, la serie de PBI por habitante en dólares corrientes y documentar la ruta de consulta que la recupera. 

## Definiciones

Van de la caja más grande a la más chica. El tópico no es una caja: es una etiqueta. La faceta tampoco: es un conteo.

**Catálogo.** La biblioteca entera. Data360 es el catálogo: adentro están todas las bases.

**Base.** Un estante de esa biblioteca. `WB_WDI` es una base. Si al lado dice `1546`, esa base tiene 1.546 indicadores. No hay 1.546 bases llamadas `WB_WDI`.

**Indicador.** Una medición. Por ejemplo: `GDP per capita (current US$)`. No es un tópico.

**Serie.** Esa medición, año tras año, para un lugar. La serie de Argentina es su PBI por habitante, un número por año.

**Observación.** Un solo número de la serie. Argentina registró unos `14.262` dólares en `2023`.

**Tópico.** La etiqueta de tema pegada al indicador. `Growth and Jobs` es un tópico. `GDP per capita (current US$)` no lo es. `WB_GS` es otra base, Gender Statistics: tiene una medición con el mismo nombre y sin esa etiqueta, por eso el filtro la deja afuera.

**Faceta.** Un conteo, sin abrir los números. Pregunta cuántos indicadores hay en cada base. No devuelve el PBI.

## Endpoints de la API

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
  "select": "series_description/idno, series_description/name, series_description/database_id",
  "search": "GDP per capita current US",
  "filter": "series_description/topics/any(t: t/name eq 'Growth and Jobs')",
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

## Procedimiento de busqueda 'GDP per capita (current US$)'

1. De la API utilizo el endpoint `/data360/searchv2` para buscar `GDP per capita (current US$)` utilizando el body:

```json
{
  "count": true,
  "select": "series_description/idno, series_description/name, series_description/database_id",
  "search": "GDP per capita (current US$)",
  "top": 10
}
```

2. La búsqueda textual ordena los resultados por similitud del nombre. El primer identificador es `WB_GS_NY_GDP_PCAP_CD`, sin tópicos.
3. Obtengo que la BD registra a `WB_WDI` entre las bases del índice, con 1.546 indicadores.
4. El filtro `topics/any(t: t/name eq 'Growth and Jobs')` retiene `WB_WDI_NY_GDP_PCAP_CD`.
5. `POST /data360/metadata` confirma el nombre, la periodicidad anual, la definición y el árbol Prosperity, Growth and Jobs, Growth.
6. `GET /data360/disaggregation` establece los cortes disponibles: área de referencia y año, en dólares.
7. `GET /data360/data` recupera las observaciones. El archivo consolidado incluye todas las áreas y todos los años de la serie.

El identificador del indicador es `WB_WDI_NY_GDP_PCAP_CD`. El tópico es `Growth and Jobs`. La sigla se lee así:
- **WB** (World Bank)
- **WDI** (World Development Indicators)
- **NY** (cuentas nacionales)
- **GDP** (gross domestic product)
- **PCAP** (per capita)
- **CD** (current US dollars). 

Pertenece a la base `WB_WDI`. En el catálogo temático del sitio queda bajo Prosperity, Growth and Jobs y Growth.