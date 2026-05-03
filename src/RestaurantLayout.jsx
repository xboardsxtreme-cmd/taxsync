import { Outlet, useParams, useNavigate } from 'react-router-dom';
import { useMemo, useState, useEffect } from 'react';
import { getSession, clearSession } from './lib/sheetsClient';
import PinRestaurant from './PinRestaurant.jsx';

export default function RestaurantLayout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  const session = useMemo(() => getSession(), [tick, id]);
  const authed = session?.id === id && session?.restaurant;

  useEffect(() => {
    setTick((n) => n + 1);
  }, [id]);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener('taxsync-session', bump);
    return () => window.removeEventListener('taxsync-session', bump);
  }, []);

  function afterPin() {
    setTick((n) => n + 1);
  }

  function onSignOut() {
    clearSession();
    setTick((n) => n + 1);
    navigate(`/restaurant/${id}`, { replace: true });
  }

  if (!authed) {
    return <PinRestaurant restaurantId={id} onAuthed={afterPin} />;
  }

  return <Outlet context={{ restaurantId: id, restaurant: session.restaurant, onSignOut }} />;
}
