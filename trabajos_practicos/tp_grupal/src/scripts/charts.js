const gdp2024 = {ABW:38591,AFE:1628,AFG:417,AFW:1416,AGO:2721,ALB:11374,AND:49357,ARB:7602,ARE:50274,ARG:13970,ARM:8556,ATG:23060,AUS:64610,AUT:58269,AZE:7295,BDI:216,BEL:56582,BEN:1485,BFA:982,BGD:2593,BGR:17597,BHR:29717,BHS:39455,BIH:9398,BLR:8606,BLZ:7681,BMU:142250,BOL:4421,BRA:10311,BRB:26897,BRN:33153,BTN:4228,BWA:7650,CAF:516,CAN:55016,CEB:24616,CHE:107702,CHL:16659,CHN:13293,CIV:2728,CMR:1830,COD:693,COG:2482,COL:7951,COM:1858,CPV:5170,CRI:18853,CSS:19924,CUW:22833,CYM:104293,CYP:38674,CZE:31828,DEU:56104,DJI:3553,DMA:10405,DNK:71026,DOM:10876,DZA:5753,EAP:10391,EAR:4405,EAS:13482,ECA:9802,ECS:31631,ECU:6827,EGY:3338,EMU:46424,ESP:35327,EST:31428,ETH:1134,EUU:43314,FCV:1770,FIN:53156,FJI:6426,FRA:46103,FRO:74175,FSM:4252,GAB:8230,GBR:53341,GEO:8968,GHA:2419,GIN:1695,GMB:871,GNB:998,GNQ:7004,GRC:24626,GRD:11529,GTM:6151,GUY:29675,HIC:50907,HKG:54275,HND:3416,HPC:1221,HRV:24050,HTI:2060,HUN:23305,IBD:8187,IBT:6304,IDA:1487,IDB:1659,IDN:4925,IDX:1396,IND:2592,IRL:112895,IRN:5190,IRQ:6074,ISL:85863,ISR:54217,ITA:40430,JAM:7754,JOR:5074,JPN:33797,KAZ:14155,KEN:2133,KGZ:2515,KHM:2628,KIR:2551,KNA:23961,KOR:36239,KWT:32856,LAC:10066,LAO:2124,LBN:4473,LBR:851,LBY:6569,LCA:14494,LCN:10705,LDC:1299,LIC:809,LIE:220167,LKA:4545,LMC:2354,LMY:5874,LSO:1023,LTE:12875,LTU:29604,LUX:137782,LVA:23579,MAC:72005,MAR:4153,MCO:288002,MDA:7579,MDG:550,MDV:13379,MEA:6275,MEX:13988,MHL:7590,MIC:6507,MKD:9292,MLI:1093,MLT:44024,MMR:1359,MNA:2963,MNE:13270,MNG:6751,MOZ:657,MRT:2105,MUS:11991,MWI:522,MYS:11874,NAC:82808,NAM:4502,NCL:29213,NER:730,NGA:1084,NIC:2848,NLD:67465,NOR:89889,NPL:1460,NRU:14048,NZL:49432,OED:48882,OMN:20285,OSS:16112,PAK:1479,PAN:19161,PER:8526,PHL:3985,PLW:18169,PNG:2912,POL:25104,PRE:1373,PRI:39353,PRT:29328,PRY:6457,PSE:3028,PSS:4528,PST:56385,PYF:22440,QAT:75685,ROU:20080,RUS:14962,RWA:1060,SAS:2602,SAU:35528,SDN:985,SEN:1739,SGP:94897,SLB:1934,SLE:807,SLV:5503,SOM:630,SRB:13678,SSA:1541,SSF:1543,SST:15409,STP:3503,SUR:6962,SVK:25993,SVN:34301,SWE:57223,SWZ:3910,SXM:41473,SYC:18365,TCA:37507,TCD:981,TEA:10508,TEC:13364,TGO:1266,THA:7387,TJK:1362,TKM:5904,TLA:10441,TLS:1332,TMN:2963,TON:6215,TSA:2602,TSS:1543,TTO:18733,TUN:4188,TUR:15893,TUV:5884,TZA:1193,UGA:1078,UKR:5392,UMC:10443,URY:24308,USA:86170,UZB:3337,VCT:11501,VEN:4244,VNM:4717,VUT:3960,WLD:13717,WSM:5393,XKX:7027,ZAF:6267,ZMB:1187,ZWE:2496};

const money = new Intl.NumberFormat("es-AR");
const regionNames = new Intl.DisplayNames(["es"], { type: "region" });
const tip = document.createElement("div");
tip.className = "map-tip";
document.body.appendChild(tip);

function ink(value) {
  if (value == null) return "#efeae0";
  if (value < 2000) return "#d4cec2";
  if (value < 10000) return "#a39b8c";
  if (value < 30000) return "#5e584e";
  return "#1c1c1c";
}

function showTip(event, code) {
  const value = code ? gdp2024[code] : undefined;
  const name = code ? regionNames.of(code) : "Sin nombre";
  const readout = event.currentTarget.ownerSVGElement.closest(".frame").nextElementSibling;
  const line = value == null
    ? name + ": sin dato en 2024"
    : name + ": " + money.format(value) + " d\u00f3lares";
  tip.textContent = line;
  readout.textContent = value == null
    ? name + ". Sin dato en 2024."
    : name + ". " + money.format(value) + " d\u00f3lares por habitante.";
  tip.style.left = (event.clientX + 14) + "px";
  tip.style.top = (event.clientY + 14) + "px";
  tip.classList.add("is-on");
}

function hideTip() {
  tip.classList.remove("is-on");
}

function drawCountries(svg, path, countries, byCode) {
  return svg.selectAll("path.country")
    .data(countries)
    .join("path")
    .attr("class", "country")
    .attr("d", path)
    .attr("fill", (d) => ink(gdp2024[byCode.get(Number(d.id))]))
    .attr("stroke", "#1c1c1c")
    .attr("stroke-width", 0.4)
    .on("pointermove", (event, d) => showTip(event, byCode.get(Number(d.id))))
    .on("pointerleave", hideTip);
}

async function drawMaps() {
  const [world, iso] = await Promise.all([
    d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"),
    d3.json("https://cdn.jsdelivr.net/gh/lukes/ISO-3166-Countries-with-Regional-Codes@master/all/all.json")
  ]);
  const countries = topojson.feature(world, world.objects.countries).features;
  const byCode = new Map(iso.map((row) => [Number(row["country-code"]), row["alpha-3"]]));

  const globeHost = document.getElementById("chart-globe");
  const globeWidth = globeHost.clientWidth || 640;
  const globeHeight = Math.round(globeWidth * 0.72);
  const globeSvg = d3.select(globeHost).append("svg")
    .attr("viewBox", [0, 0, globeWidth, globeHeight]);
  const projection = d3.geoOrthographic()
    .scale(globeWidth * 0.36)
    .translate([globeWidth / 2, globeHeight / 2])
    .rotate([60, -20])
    .clipAngle(90);
  const globePath = d3.geoPath(projection);
  const ocean = globeSvg.append("path")
    .datum({ type: "Sphere" })
    .attr("fill", "#f7f3ea")
    .attr("stroke", "#1c1c1c")
    .attr("d", globePath);
  const grid = globeSvg.append("path")
    .datum(d3.geoGraticule10())
    .attr("fill", "none")
    .attr("stroke", "#1c1c1c")
    .attr("stroke-opacity", 0.25)
    .attr("d", globePath);
  const land = drawCountries(globeSvg, globePath, countries, byCode);

  globeSvg.call(d3.drag()
    .on("start", () => globeSvg.style("cursor", "grabbing"))
    .on("drag", (event) => {
      const rotation = projection.rotate();
      projection.rotate([
        rotation[0] + event.dx * 0.4,
        Math.max(-90, Math.min(90, rotation[1] - event.dy * 0.4))
      ]);
      ocean.attr("d", globePath);
      grid.attr("d", globePath);
      land.attr("d", globePath);
    })
    .on("end", () => globeSvg.style("cursor", "grab")));

  const mapHost = document.getElementById("chart-map");
  const mapWidth = mapHost.clientWidth || 640;
  const mapHeight = Math.round(mapWidth * 0.52);
  const mapSvg = d3.select(mapHost).append("svg")
    .attr("viewBox", [0, 0, mapWidth, mapHeight]);
  const flat = d3.geoEqualEarth().fitExtent([[8, 8], [mapWidth - 8, mapHeight - 8]], { type: "Sphere" });
  const flatPath = d3.geoPath(flat);
  mapSvg.append("path")
    .datum({ type: "Sphere" })
    .attr("fill", "#f7f3ea")
    .attr("stroke", "#1c1c1c")
    .attr("d", flatPath);
  drawCountries(mapSvg, flatPath, countries, byCode);
}

drawMaps();
