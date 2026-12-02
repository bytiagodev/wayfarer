import { PLANETS } from "./data/planets.js";

export function buildCreditRows(planets) {
  return planets.map((planet) => ({
    planetName: planet.name,
    credit: planet.image.credit,
    sourceUrl: planet.image.sourceUrl,
  }));
}

export function renderCredits(listElement, rows) {
  listElement.replaceChildren(...rows.map(createCreditItem));
}

function createCreditItem(row) {
  const item = document.createElement("li");
  item.className = "credits__item";

  const planetName = document.createElement("span");
  planetName.className = "credits__planet";
  planetName.textContent = row.planetName;

  const creditLine = document.createElement("span");
  creditLine.className = "credits__line";
  creditLine.textContent = row.credit;

  const sourceLink = document.createElement("a");
  sourceLink.setAttribute("href", row.sourceUrl);
  sourceLink.textContent = "source";

  item.append(planetName, creditLine, sourceLink);
  return item;
}

const creditList = globalThis.document?.getElementById("credit-list");
if (creditList) {
  renderCredits(creditList, buildCreditRows(PLANETS));
}
