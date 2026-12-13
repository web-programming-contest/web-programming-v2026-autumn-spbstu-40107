import {Navigate, useLocation} from 'react-router-dom';
import {useAuth} from '../AuthContext.jsx';

export default function ProtectedRoute({children}) {
  const {user, loading} = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-loader">
        <span className="spinner" aria-hidden="true" />
        <span>Загружаем страницу…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{from: `${location.pathname}${location.search}`}}
      />
    );
  }

  return children;
}
