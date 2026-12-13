import {
  User,
  groupUsersByFriendCount,
  getUniqueFriends,
  findUsersWithFriend,
  findUsersAboveFriendCount,
  findUsersWithoutFriends,
} from './model.js';

const storageKey = 'variant-11-task-04-users';
const message = document.querySelector('#message');
const addUserForm = document.querySelector('#add-user');
const cards = document.querySelector('#users');
const groups = document.querySelector('#groups');
const uniqueFriends = document.querySelector('#unique-friends');
const commonFriendInput = document.querySelector('#friend-id');
const thresholdInput = document.querySelector('#threshold');
const commonFriendResult = document.querySelector('#common-friend');
const thresholdResult = document.querySelector('#above-threshold');
const noFriends = document.querySelector('#no-friends');
const cardTemplate = document.querySelector('#user-card');

let users = loadUsers();
let busy = false;

function loadUsers() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      return JSON.parse(saved).map(
        ({id, name, friends}) => new User(id, name, friends),
      );
    }
  } catch {
    showMessage(
      'Не удалось загрузить сохранённых пользователей. Показаны примеры.',
      true,
    );
  }

  return [
    new User(1, 'Анна', [2, 3]),
    new User(2, 'Борис', [3]),
    new User(3, 'Вера', [1]),
    new User(4, 'Денис'),
  ];
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.toggleAttribute('data-error', isError);
}

async function changeUsers(action, successMessage) {
  if (busy) {
    return;
  }

  busy = true;
  addUserForm.querySelector('button').disabled = true;
  cards.querySelectorAll('button').forEach((button) => {
    button.disabled = true;
  });
  showMessage('Сохранение…');

  try {
    // Задержка имитирует асинхронное обновление данных.
    await new Promise((resolve) => setTimeout(resolve, 250));
    action();
    try {
      localStorage.setItem(storageKey, JSON.stringify(users));
      showMessage(successMessage);
    } catch {
      showMessage(
        'Изменения применены, но браузер не сохранил их между сеансами.',
        true,
      );
    }
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    busy = false;
    addUserForm.querySelector('button').disabled = false;
    renderUsers();
    renderReports();
  }
}

function userLabel(person) {
  return `${person.name} (ID ${person.id})`;
}

function listUsers(people) {
  return people.map(userLabel).join(', ') || 'Нет';
}

function configureFriendForm(form, options, action, successMessage) {
  const select = form.elements.friend;
  for (const person of options) {
    const option = new Option('', String(person.id));
    option.label = userLabel(person);
    select.add(option);
  }
  if (options.length === 0) {
    select.add(new Option('Нет доступных пользователей', ''));
    select.disabled = true;
    form.querySelector('button').disabled = true;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (select.value !== '') {
      const friendId = Number(select.value);
      changeUsers(() => action(friendId), successMessage);
    }
  });
}

function renderUsers() {
  cards.replaceChildren();
  if (users.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'Список пуст.';
    cards.append(empty);
    return;
  }

  for (const person of users) {
    const card = cardTemplate.content.cloneNode(true);
    const friends = person.friends
      .map((id) => users.find((candidate) => candidate.id === id))
      .filter(Boolean);
    const candidates = users.filter(
      (candidate) =>
        candidate.id !== person.id && !person.friends.includes(candidate.id),
    );

    card.querySelector('h3').textContent = person.name;
    card.querySelector('.user-id').textContent = `ID ${person.id}`;
    card.querySelector('.friend-list').textContent =
      `Друзья: ${listUsers(friends)}`;

    configureFriendForm(
      card.querySelector('.add-friend'),
      candidates,
      (friendId) => person.addFriend(friendId),
      'Друг добавлен.',
    );
    configureFriendForm(
      card.querySelector('.remove-friend'),
      friends,
      (friendId) => person.removeFriend(friendId),
      'Друг удалён.',
    );

    card.querySelector('.remove-user').addEventListener('click', () => {
      changeUsers(() => {
        users = users.filter((candidate) => candidate.id !== person.id);
        users.forEach((candidate) => candidate.removeFriend(person.id));
      }, 'Пользователь удалён.');
    });

    cards.append(card);
  }
}

function renderFilters() {
  const friendId = commonFriendInput.valueAsNumber;
  const threshold = thresholdInput.valueAsNumber;

  commonFriendResult.textContent = Number.isSafeInteger(friendId)
    ? listUsers(findUsersWithFriend(users, friendId))
    : 'Введите целое число.';
  thresholdResult.textContent = Number.isSafeInteger(threshold)
    ? listUsers(findUsersAboveFriendCount(users, threshold))
    : 'Введите целое число.';
}

function renderReports() {
  const sortedGroups = [...groupUsersByFriendCount(users)].sort(
    ([a], [b]) => a - b,
  );
  groups.replaceChildren();
  for (const [count, people] of sortedGroups) {
    const term = document.createElement('dt');
    term.textContent = String(count);
    const definition = document.createElement('dd');
    definition.textContent = listUsers(people);
    groups.append(term, definition);
  }

  uniqueFriends.textContent =
    getUniqueFriends(users)
      .sort((a, b) => a - b)
      .join(', ') || 'Нет';
  noFriends.textContent = listUsers(findUsersWithoutFriends(users));
  renderFilters();
}

addUserForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = addUserForm.elements.id.valueAsNumber;
  const name = addUserForm.elements.name.value.trim();

  changeUsers(() => {
    if (!Number.isSafeInteger(id) || name === '') {
      throw new Error('Укажите целочисленный ID и имя пользователя.');
    }
    if (users.some((person) => person.id === id)) {
      throw new Error('Пользователь с таким ID уже существует.');
    }

    users.push(new User(id, name));
    addUserForm.reset();
  }, 'Пользователь добавлен.');
});

commonFriendInput.addEventListener('input', renderFilters);
thresholdInput.addEventListener('input', renderFilters);

renderUsers();
renderReports();
