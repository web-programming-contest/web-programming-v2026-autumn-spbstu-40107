export class Travel {
  constructor(id, travelerName, visitedCountries = []) {
    this.id = id;
    this.travelerName = travelerName;
    this.visitedCountries = [];
    for (const country of visitedCountries) {
      this.addCountry(country);
    }
  }

  addCountry(country) {
    const name = country.trim();
    if (name && !this.visitedCountries.includes(name)) {
      this.visitedCountries.push(name);
    }
  }

  removeCountry(country) {
    this.visitedCountries = this.visitedCountries.filter(
      (name) => name !== country.trim(),
    );
  }

  get visitedCount() {
    return this.visitedCountries.length;
  }
}

function appendToGroup(groups, key, value) {
  if (!groups.has(key)) {
    groups.set(key, []);
  }
  groups.get(key).push(value);
}

export function groupTravelsByCountryCount(travels) {
  const groups = new Map();
  for (const travel of travels) {
    appendToGroup(groups, travel.visitedCountries.length, travel);
  }
  return groups;
}

export function getUniqueCountries(travels) {
  return [...new Set(travels.flatMap((travel) => travel.visitedCountries))];
}

export function findTravelsByCountry(travels, country) {
  return travels.filter((travel) => travel.visitedCountries.includes(country));
}

export function groupTravelersByCountry(travels) {
  const groups = new Map();
  for (const travel of travels) {
    for (const country of travel.visitedCountries) {
      appendToGroup(groups, country, travel.travelerName);
    }
  }
  return groups;
}

export function findTravelsAboveCountryCount(travels, count) {
  return travels.filter((travel) => travel.visitedCountries.length > count);
}
