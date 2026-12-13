import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const storageKey = 'astafyeva.lab5.notes';
const emptyDraft = {title: '', content: '', group: '', tags: ''};
const emptyFilters = {query: '', group: '', tag: '', date: ''};

function localDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function unique(values) {
  return [...new Set(values)].sort((left, right) =>
    left.localeCompare(right, 'ru'),
  );
}

function groupNotes(notes, byTag) {
  const groups = new Map();
  for (const note of notes) {
    const keys = byTag ? note.tags : [note.group];
    for (const key of keys.length ? keys : ['']) {
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(note);
    }
  }
  return groups;
}

function App() {
  const [notes, setNotes] = useState(() =>
    JSON.parse(localStorage.getItem(storageKey) ?? '[]'),
  );
  const [draft, setDraft] = useState(emptyDraft);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState(emptyFilters);
  const [byTag, setByTag] = useState(false);
  const [message, setMessage] = useState('');
  const groups = unique(notes.map((note) => note.group));
  const tags = unique(notes.flatMap((note) => note.tags));
  const query = filters.query.trim().toLocaleLowerCase('ru');
  const visible = notes.filter(
    (note) =>
      (!filters.group || filters.group === note.group) &&
      (!filters.tag || note.tags.includes(filters.tag)) &&
      (!filters.date || note.date === filters.date) &&
      `${note.title}\n${note.content}`.toLocaleLowerCase('ru').includes(query),
  );

  React.useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(notes));
  }, [notes]);

  function updateDraft(event) {
    const {name, value} = event.target;
    setDraft((current) => ({...current, [name]: value}));
  }

  function updateFilter(event) {
    const {name, value} = event.target;
    setFilters((current) => ({...current, [name]: value}));
  }

  function resetEditor() {
    setEditing(null);
    setDraft(emptyDraft);
  }

  function save(event) {
    event.preventDefault();
    const title = draft.title.trim();
    const content = draft.content.trim();
    if (!title || !content) {
      setMessage('Введите заголовок и текст заметки.');
      return;
    }
    const fields = {
      title,
      content,
      group: draft.group.trim() || 'Без группы',
      tags: unique(
        draft.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      ),
    };
    if (editing === null) {
      const note = {...fields, id: crypto.randomUUID(), date: localDate()};
      setNotes((current) => [note, ...current]);
    } else {
      setNotes((current) =>
        current.map((note) =>
          note.id === editing ? {...note, ...fields} : note,
        ),
      );
    }
    setMessage(
      editing === null ? 'Заметка добавлена.' : 'Изменения сохранены.',
    );
    setFilters(emptyFilters);
    resetEditor();
  }

  function edit(note) {
    setDraft({...note, tags: note.tags.join(', ')});
    setEditing(note.id);
    setMessage('');
    document.querySelector('[data-testid="note-title"]').focus();
  }

  function remove(note) {
    setNotes((current) => current.filter((item) => item.id !== note.id));
    if (editing === note.id) {
      resetEditor();
    }
    setMessage('Заметка удалена.');
  }

  return (
    <>
      <h1>Записная книжка</h1>
      <div className="workspace">
        <section className="editor">
          <h2>{editing === null ? 'Новая заметка' : 'Редактирование'}</h2>
          <form onSubmit={save}>
            <label>
              Заголовок
              <input
                name="title"
                data-testid="note-title"
                value={draft.title}
                onChange={updateDraft}
                required
              />
            </label>
            <label>
              Текст
              <textarea
                name="content"
                data-testid="note-content"
                value={draft.content}
                onChange={updateDraft}
                rows="5"
                required
              />
            </label>
            <label>
              Группа
              <input
                name="group"
                list="known-groups"
                value={draft.group}
                onChange={updateDraft}
                placeholder="Например, Учёба"
              />
            </label>
            <datalist id="known-groups">
              {groups.map((group) => (
                <option key={group} value={group} />
              ))}
            </datalist>
            <label>
              Теги через запятую
              <input
                name="tags"
                value={draft.tags}
                onChange={updateDraft}
                placeholder="лекция, идеи"
              />
            </label>
            <div className="actions">
              <button type="submit" data-testid="note-add">
                {editing === null ? 'Добавить заметку' : 'Сохранить изменения'}
              </button>
              {editing !== null && (
                <button
                  type="button"
                  className="secondary"
                  onClick={resetEditor}
                >
                  Отмена
                </button>
              )}
            </div>
          </form>
          <p role="status">{message}</p>
        </section>
        <section className="collection">
          <h2>Мои заметки</h2>
          <div className="filters">
            <label className="search">
              Поиск
              <input
                type="search"
                name="query"
                data-testid="note-search"
                value={filters.query}
                onChange={updateFilter}
                placeholder="По заголовку или тексту"
              />
            </label>
            <label>
              Группа
              <select
                name="group"
                value={filters.group}
                onChange={updateFilter}
              >
                <option value="">Все группы</option>
                {unique([...groups, filters.group].filter(Boolean)).map(
                  (group) => (
                    <option key={group}>{group}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Тег
              <select name="tag" value={filters.tag} onChange={updateFilter}>
                <option value="">Все теги</option>
                {unique([...tags, filters.tag].filter(Boolean)).map((tag) => (
                  <option key={tag}>{tag}</option>
                ))}
              </select>
            </label>
            <label>
              Дата создания
              <input
                type="date"
                name="date"
                value={filters.date}
                onChange={updateFilter}
              />
            </label>
          </div>
          <div className="toolbar">
            <label>
              Группировать
              <select
                value={byTag ? 'tag' : 'group'}
                onChange={(event) => setByTag(event.target.value === 'tag')}
              >
                <option value="group">По группам</option>
                <option value="tag">По тегам</option>
              </select>
            </label>
            {Object.values(filters).some(Boolean) && (
              <button
                type="button"
                className="secondary"
                onClick={() => setFilters(emptyFilters)}
              >
                Сбросить фильтры
              </button>
            )}
          </div>
          <div data-testid="note-list">
            {visible.length === 0 && (
              <p>
                {notes.length
                  ? 'По этим условиям ничего не найдено.'
                  : 'Пока нет заметок.'}
              </p>
            )}
            {Array.from(groupNotes(visible, byTag), ([key, items]) => (
              <section key={key} className="note-group">
                <h3>{key || 'Без тегов'}</h3>
                {items.map((note) => (
                  <article key={note.id} data-testid="note-item">
                    <time dateTime={note.date}>
                      {note.date.split('-').reverse().join('.')}
                    </time>
                    <h4>{note.title}</h4>
                    <p className="content">{note.content}</p>
                    <p className="metadata">
                      {note.group}
                      {note.tags.map((tag) => (
                        <span key={tag}> #{tag}</span>
                      ))}
                    </p>
                    <div className="actions">
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => edit(note)}
                      >
                        Редактировать
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => remove(note)}
                      >
                        Удалить
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

createRoot(document.querySelector('[data-testid="app"]')).render(<App />);
