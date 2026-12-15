import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/**
 * Goes back one page in the app's own history. A page opened directly (a reload, a typed or shared link) has no
 * previous page in the app, so it goes to the home page instead of leaving the site. Needs the router.
 */
export const useGoBack = (): (() => void) => {
  const navigate = useNavigate();
  // The first entry of the session has the key "default"; any page reached by a click has its own key.
  const hasPreviousPage = useLocation().key !== 'default';
  return useCallback(() => {
    if (hasPreviousPage) void navigate(-1);
    else void navigate('/');
  }, [navigate, hasPreviousPage]);
};
