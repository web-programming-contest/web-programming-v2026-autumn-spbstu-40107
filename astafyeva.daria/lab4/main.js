import {Travel} from './model.js';

const storageKey = 'astafyeva.lab4.travels';
const entityForm = document.querySelector('[data-testid="entity-form"]');
const list = document.querySelector('[data-testid="entity-list"]');
const template = document.querySelector('template');
const status = document.querySelector('[role="status"]');

function restoreTravels() {
  const rows = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  return rows.map(
    ({id, travelerName, visitedCountries}) =>
      new Travel(id, travelerName, visitedCountries),
  );
}

let travels = restoreTravels();

async function change(action) {
  await new Promise((resolve) => setTimeout(resolve, 120));
  try {
    const next = travels.map(
      (trip) => new Travel(trip.id, trip.travelerName, trip.visitedCountries),
    );
    const message = action(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    travels = next;
    render();
    status.textContent = message;
  } catch (error) {
    status.textContent = error.message;
  }
}

entityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = entityForm.elements.id.valueAsNumber;
  const name = entityForm.elements.travelerName.value.trim();
  if (!name || !Number.isSafeInteger(id)) {
    status.textContent = 'Введите имя и целый номер путешествия.';
    return;
  }
  change((next) => {
    if (next.some((trip) => trip.id === id)) {
      throw new Error('Путешествие с таким номером уже есть.');
    }
    next.push(new Travel(id, name));
    entityForm.reset();
    return 'Путешествие добавлено.';
  });
});

function makeCard(trip) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.querySelector('.trip-number').textContent = `Путешествие № ${trip.id}`;
  card.querySelector('h3').textContent = trip.travelerName;
  card.querySelector('.total').textContent =
    `Посещено стран: ${trip.visitedCount}`;
  const countries = card.querySelector('ul');

  function updateTrip(action) {
    change((next) => {
      const current = next.find((item) => item.id === trip.id);
      if (!current) {
        throw new Error('Это путешествие уже удалено.');
      }
      return action(current);
    });
  }

  for (const name of trip.visitedCountries) {
    const row = document.createElement('li');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete';
    remove.textContent = 'Удалить страну';
    remove.setAttribute('aria-label', `Удалить страну: ${name}`);
    remove.addEventListener('click', () =>
      updateTrip((current) => {
        current.removeCountry(name);
        return 'Страна удалена.';
      }),
    );
    row.append(name, remove);
    countries.append(row);
  }

  const countryForm = card.querySelector('form');
  countryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = countryForm.elements.country.value.trim();
    if (!name) {
      status.textContent = 'Введите название страны.';
      return;
    }
    updateTrip((current) => {
      if (current.visitedCountries.includes(name)) {
        throw new Error('Эта страна уже есть в списке.');
      }
      current.addCountry(name);
      return 'Страна добавлена.';
    });
  });
  card
    .querySelector('[data-testid="delete-entity"]')
    .addEventListener('click', () => {
      change((next) => {
        const index = next.findIndex((item) => item.id === trip.id);
        if (index >= 0) {
          next.splice(index, 1);
        }
        return 'Путешествие удалено.';
      });
    });
  return card;
}

function render() {
  list.replaceChildren(...travels.map(makeCard));
  if (!travels.length) {
    list.textContent = 'Пока нет путешествий.';
  }
}

render();
