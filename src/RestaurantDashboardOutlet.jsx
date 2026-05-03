import { useOutletContext } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';

export default function RestaurantDashboardOutlet() {
  const { restaurantId, restaurant, onSignOut } = useOutletContext();
  return <Dashboard restaurantId={restaurantId} restaurant={restaurant} onSignOut={onSignOut} />;
}
