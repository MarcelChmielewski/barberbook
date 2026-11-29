import { Navigate } from 'react-router';
import { hasValidToken } from '../auth/tokenStorage.js';

// "Strażnik" strony: wpuszcza tylko zalogowanego administratora,
// a pozostałych odsyła na stronę logowania.
function ProtectedRoute({ children }) {
  if (!hasValidToken()) {
    return (
      <Navigate to="/admin/login" replace state={{ message: 'Zaloguj się, aby wejść do panelu.' }} />
    );
  }
  return children;
}

export default ProtectedRoute;
