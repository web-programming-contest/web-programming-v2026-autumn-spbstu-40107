export class User {
  constructor(id, name, friends = []) {
    this.id = id;
    this.name = name;
    this.friends = [...new Set(friends)];
  }

  addFriend(friendId) {
    if (
      Number.isSafeInteger(friendId) &&
      friendId !== this.id &&
      !this.friends.includes(friendId)
    ) {
      this.friends.push(friendId);
    }
  }

  removeFriend(friendId) {
    this.friends = this.friends.filter((id) => id !== friendId);
  }

  get friendCount() {
    return this.friends.length;
  }
}

export function groupUsersByFriendCount(users) {
  const groups = new Map();
  for (const person of users) {
    const count = person.friendCount;
    if (!groups.has(count)) {
      groups.set(count, []);
    }
    groups.get(count).push(person);
  }
  return groups;
}

export function getUniqueFriends(users) {
  return [...new Set(users.flatMap((person) => person.friends))];
}

export function findUsersWithFriend(users, friendId) {
  return users.filter((person) => person.friends.includes(friendId));
}

export function findUsersAboveFriendCount(users, count) {
  return users.filter((person) => person.friendCount > count);
}

export function findUsersWithoutFriends(users) {
  return users.filter((person) => person.friendCount === 0);
}
