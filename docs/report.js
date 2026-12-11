const { date, lab, publicPages } = globalThis.labResults;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const replay = document.querySelector("#replay");
document.querySelector("#date").dateTime = date;
document.querySelector("#date").textContent = date;

function row(values) {
  const line = document.createElement("tr");
  for (const value of values) {
    const cell = document.createElement("td");
    cell.append(value);
    line.append(cell);
  }
  return line;
}

const inspected = publicPages.filter((site) => site.observed);
const formCount = inspected.reduce((count, site) => count + site.forms.length, 0);
const metrics = [[`${lab.filter((test) => test.passed).length}/${lab.length}`, "Lab checks passed"],
  [inspected.length, "Public pages inspected"], [formCount, "Public password forms observed"]];
document.querySelector("#metrics").replaceChildren(...metrics.map(([value, label]) => {
  const card = document.createElement("div");
  card.className = "metric";
  const number = document.createElement("strong");
  number.textContent = value;
  const name = document.createElement("span");
  name.textContent = label;
  card.append(number, name);
  return card;
}));

const bars = ["blocked", "allowed", "unknown"].map((outcome) => {
  const count = lab.filter((test) => test.observed === outcome).length;
  const item = document.createElement("div");
  item.className = "chart-row";
  const track = document.createElement("div");
  track.className = "track";
  const bar = document.createElement("span");
  bar.className = "bar";
  bar.style.width = `${100 * count / (lab.length || 1)}%`;
  track.append(bar);
  item.append(outcome[0].toUpperCase() + outcome.slice(1), track, String(count));
  document.querySelector("#bars").append(item);
  return bar;
});

function play() {
  for (const [index, bar] of bars.entries()) {
    bar.getAnimations().forEach((animation) => animation.cancel());
    if (!motion.matches) {
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        duration: 750, delay: index * 100, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards",
      });
    }
  }
}

replay.addEventListener("click", play);
motion.addEventListener("change", () => {
  replay.disabled = motion.matches;
  play();
});
replay.disabled = motion.matches;
play();

document.querySelector("#lab-results").replaceChildren(...lab.map((test) =>
  row([test.case, test.expected, test.observed, String(test.posts)])));

document.querySelector("#live-results").replaceChildren(...publicPages.map((site) => {
  const link = document.createElement("a");
  link.href = site.url;
  link.textContent = site.site;
  const origins = [...new Set(site.forms.map((form) => form.destinationOrigin || "Unknown"))];
  const warnings = site.forms.reduce((count, form) => count + form.warnings.length, 0);
  return row(site.observed ? [link, String(site.forms.length), origins.join(", ") || "—", String(warnings)] :
    [link, "Unavailable", "—", site.status ? `HTTP ${site.status}` : "Page unavailable"]);
}));
