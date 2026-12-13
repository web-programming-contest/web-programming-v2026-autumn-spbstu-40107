import React, {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import ConfirmModal from '../components/ConfirmModal';

export default function LoginPage() {
  const {login} = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({username: '', password: ''});
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      username: username.trim() ? '' : 'Заполните обязательное поле',
      password: password.trim() ? '' : 'Заполните обязательное поле',
    };
    setErrors(nextErrors);

    if (nextErrors.username || nextErrors.password) {
      return;
    }

    try {
      await login(username.trim(), password);
      navigate('/');
    } catch (err) {
      setServerError(err.message);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--color-login-bg)',
        minHeight: 'calc(100vh - 72px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 0',
      }}
    >
      <div style={{width: 380}}>
        <h1 className="h24" style={{textAlign: 'center', marginBottom: 24}}>
          Добро пожаловать!
        </h1>

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{
            background: '#ffffff',
            padding: 28,
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            boxShadow: '0 8px 24px rgba(17, 34, 102, 0.08)',
          }}
        >
          <div className="field-group">
            <label className="field-label">
              Логин<span className="req-star">*</span>
            </label>
            <input
              type="text"
              className={`input-control ${errors.username ? 'input-error' : ''}`}
              placeholder="Введите логин (admin)"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (errors.username) {
                  setErrors((p) => ({...p, username: ''}));
                }
              }}
            />
            {errors.username && (
              <span className="error-text">{errors.username}</span>
            )}
          </div>

          <div className="field-group">
            <label className="field-label">
              Пароль<span className="req-star">*</span>
            </label>
            <input
              type="password"
              className={`input-control ${errors.password ? 'input-error' : ''}`}
              placeholder="Введите пароль (123)"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) {
                  setErrors((p) => ({...p, password: ''}));
                }
              }}
            />
            {errors.password && (
              <span className="error-text">{errors.password}</span>
            )}
          </div>

          <button type="submit" className="btn btn-blue" style={{marginTop: 4}}>
            Войти
          </button>
        </form>
      </div>

      <ConfirmModal
        open={Boolean(serverError)}
        title="Ошибка авторизации"
        message={serverError}
        confirmText="Понятно"
        onConfirm={() => setServerError('')}
      />
    </div>
  );
}
