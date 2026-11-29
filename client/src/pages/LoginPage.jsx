import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import FormField from '../components/FormField.jsx';
import { login } from '../api/authApi.js';
import { hasValidToken } from '../auth/tokenStorage.js';

// Strona logowania administratora.
function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ login: '', password: '' });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Komunikat przekazany przy przekierowaniu, np. "Sesja wygasła" albo "Wylogowano".
  const infoMessage = location.state?.message;

  if (hasValidToken()) {
    return <Navigate to="/admin" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!values.login.trim() || !values.password) {
      setError('Podaj login i hasło.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await login(values.login.trim(), values.password);
      navigate('/admin', { replace: true });
    } catch (apiError) {
      setError(apiError.message);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="app login-page">
      <form className="login-page__card" onSubmit={handleSubmit} noValidate>
        <h1 className="login-page__title">Panel administratora</h1>

        {infoMessage && !error && <p className="alert alert--info">{infoMessage}</p>}
        {error && <p className="alert alert--error" role="alert">{error}</p>}

        <FormField id="login" label="Login">
          <input id="login" name="login" autoComplete="username" value={values.login} onChange={handleChange} />
        </FormField>
        <FormField id="password" label="Hasło">
          <input id="password" name="password" type="password" autoComplete="current-password"
            value={values.password} onChange={handleChange} />
        </FormField>

        <button type="submit" className="button button--primary" disabled={isSubmitting}>
          {isSubmitting ? 'Logowanie…' : 'Zaloguj się'}
        </button>
        <Link to="/" className="login-page__back">← Wróć do rezerwacji</Link>
      </form>
    </main>
  );
}

export default LoginPage;
