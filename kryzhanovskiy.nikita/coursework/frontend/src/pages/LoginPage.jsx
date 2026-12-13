import {useState} from 'react';
import {Navigate, useLocation, useNavigate} from 'react-router-dom';
import {useAuth} from '../AuthContext.jsx';
import {ApiError} from '../api.js';
import Modal from '../components/Modal.jsx';
import {usePageTitle} from '../lib/usePageTitle.js';

export default function LoginPage() {
  usePageTitle('Вход');
  const {user, login} = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    typeof location.state?.from === 'string' && location.state.from !== '/login'
      ? location.state.from
      : '/';

  const [form, setForm] = useState({username: '', password: ''});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) {
    return <Navigate to={from} replace />;
  }

  function handleChange(event) {
    const {name, value} = event.target;
    setForm((previous) => ({...previous, [name]: value}));
    setErrors((previous) => ({...previous, [name]: undefined}));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.username.trim()) {
      nextErrors.username = 'Заполните обязательное поле';
    }
    if (!form.password) {
      nextErrors.password = 'Заполните обязательное поле';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }

    setSubmitting(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(from, {replace: true});
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        setErrors(error.fields);
      }
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-inner">
        <h1 className="login-title">Добро пожаловать!</h1>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className={`login-field${errors.username ? ' has-error' : ''}`}>
            <label htmlFor="login-username">
              Логин <span className="required">*</span>
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
            />
            {errors.username ? (
              <span className="field-error">{errors.username}</span>
            ) : null}
          </div>

          <div className={`login-field${errors.password ? ' has-error' : ''}`}>
            <label htmlFor="login-password">
              Пароль <span className="required">*</span>
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password ? (
              <span className="field-error">{errors.password}</span>
            ) : null}
          </div>

          <button
            className="button button-primary login-submit"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Входим…' : 'Войти'}
          </button>

          <p className="login-hint">Демо-доступ: demo / demo123</p>
        </form>
      </div>

      {serverError ? (
        <Modal
          onClose={() => setServerError('')}
          className="error-modal"
          labelledBy="login-error-title"
        >
          <h2 id="login-error-title">Не удалось войти</h2>
          <p className="modal-message">{serverError}</p>
          <div className="modal-actions">
            <button
              className="button button-primary"
              type="button"
              onClick={() => setServerError('')}
            >
              Понятно
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
