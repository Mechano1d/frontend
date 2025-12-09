import React, { useState, useEffect } from 'react';
import { AlertCircle, Package, Users, LogOut, Plus, Truck } from 'lucide-react';

// Змініть на ваш правильний шлях, наприклад:
// const API_BASE = 'http://localhost:8000/api/v1';
const API_BASE = 'http://localhost:8000';

const App = () => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [currentUser, setCurrentUser] = useState(null);
  const [view, setView] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (token) {
      fetchCurrentUser();
    }
  }, [token]);

  useEffect(() => {
    if (currentUser) {
      if (view === 'orders') fetchOrders();
      if (view === 'users' && currentUser.role === 'admin') fetchUsers();
    }
  }, [view, currentUser]);

  const api = async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options.headers },
    });
    
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || 'Request failed');
    }
    
    return response.json();
  };

  const fetchCurrentUser = async () => {
    try {
      const user = await api('/users/me');
      setCurrentUser(user);
    } catch (err) {
      setError(err.message);
      logout();
    }
  };

  const fetchOrders = async () => {
    try {
      const data = await api('/orders/');
      setOrders(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = await api('/users/');
      setUsers(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const logout = () => {
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem('token');
  };

  if (!token) {
    return <AuthPage setToken={setToken} setError={setError} />;
  }

  if (!currentUser) {
    return <div className="flex items-center justify-center h-screen">Завантаження...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">Delivery System</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {currentUser.email} ({currentUser.role})
            </span>
            <button
              onClick={logout}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              <LogOut size={16} /> Вийти
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded flex items-center gap-2 text-red-800">
            <AlertCircle size={20} />
            {error}
            <button onClick={() => setError('')} className="ml-auto">×</button>
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded text-green-800">
            {success}
            <button onClick={() => setSuccess('')} className="ml-auto">×</button>
          </div>
        )}

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setView('orders')}
            className={`flex items-center gap-2 px-4 py-2 rounded ${
              view === 'orders' ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'
            }`}
          >
            <Package size={20} /> Замовлення
          </button>
          {currentUser.role === 'admin' && (
            <button
              onClick={() => setView('users')}
              className={`flex items-center gap-2 px-4 py-2 rounded ${
                view === 'users' ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'
              }`}
            >
              <Users size={20} /> Користувачі
            </button>
          )}
        </div>

        {view === 'orders' && (
          <OrdersView
            currentUser={currentUser}
            orders={orders}
            fetchOrders={fetchOrders}
            setError={setError}
            setSuccess={setSuccess}
            api={api}
          />
        )}

        {view === 'users' && currentUser.role === 'admin' && (
          <UsersView
            users={users}
            fetchUsers={fetchUsers}
            setError={setError}
            setSuccess={setSuccess}
            api={api}
          />
        )}
      </div>
    </div>
  );
};

const AuthPage = ({ setToken, setError }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');

  const handleSubmit = async () => {
    setError('');

    try {
      if (isLogin) {
        const formData = new FormData();
        formData.append('username', email);
        formData.append('password', password);

        const response = await fetch(`${API_BASE}/auth/token`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) throw new Error('Невірний email або пароль');

        const data = await response.json();
        localStorage.setItem('token', data.access_token);
        setToken(data.access_token);
      } else {
        const response = await fetch(`${API_BASE}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, name, role }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.detail || 'Помилка реєстрації');
        }

        const data = await response.json();
        localStorage.setItem('token', data.access_token);
        setToken(data.access_token);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center">
          {isLogin ? 'Вхід' : 'Реєстрація'}
        </h2>

        <div className="space-y-4">
          {!isLogin && (
            <input
              type="text"
              placeholder="Ім'я"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {!isLogin && (
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="customer">Клієнт</option>
              <option value="courier">Кур'єр</option>
              <option value="admin">Адмін</option>
            </select>
          )}

          <button
            onClick={handleSubmit}
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600"
          >
            {isLogin ? 'Увійти' : 'Зареєструватись'}
          </button>
        </div>

        <button
          onClick={() => setIsLogin(!isLogin)}
          className="w-full mt-4 text-blue-500 hover:underline"
        >
          {isLogin ? 'Створити акаунт' : 'Вже є акаунт?'}
        </button>
      </div>
    </div>
  );
};

const OrdersView = ({ currentUser, orders, fetchOrders, setError, setSuccess, api }) => {
  const [showCreate, setShowCreate] = useState(false);
  const [newOrder, setNewOrder] = useState({
    customer_id: currentUser.id,
    title: '',
    description: '',
  });

  const createOrder = async () => {
    try {
      await api('/orders/', {
        method: 'POST',
        body: JSON.stringify(newOrder),
      });
      setSuccess('Замовлення створено');
      setShowCreate(false);
      fetchOrders();
      setNewOrder({
        customer_id: currentUser.id,
        title: '',
        description: '',
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const assignOrder = async (orderId) => {
    try {
      await api(`/orders/${orderId}/assign?courier_id=${currentUser.id}`, {
        method: 'POST',
      });
      setSuccess('Замовлення прийнято');
      fetchOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  const completeOrder = async (orderId) => {
    try {
      await api(`/orders/${orderId}/complete?courier_id=${currentUser.id}`, {
        method: 'POST',
      });
      setSuccess('Замовлення завершено');
      fetchOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteOrder = async (orderId) => {
    if (!confirm('Видалити замовлення?')) return;
    try {
      await api(`/orders/${orderId}`, { method: 'DELETE' });
      setSuccess('Замовлення видалено');
      fetchOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {currentUser.role === 'customer' && (
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="mb-4 flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          <Plus size={20} /> Створити замовлення
        </button>
      )}

      {showCreate && (
        <div className="mb-6 p-4 bg-white rounded shadow">
          <h3 className="font-bold mb-4">Нове замовлення</h3>
          <input
            type="text"
            placeholder="Назва замовлення"
            value={newOrder.title}
            onChange={(e) => setNewOrder({ ...newOrder, title: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          />
          <textarea
            placeholder="Опис"
            value={newOrder.description}
            onChange={(e) => setNewOrder({ ...newOrder, description: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          />
          <button onClick={createOrder} className="px-4 py-2 bg-blue-500 text-white rounded">
            Створити
          </button>
        </div>
      )}

      <div className="grid gap-4">
        {orders.map((order) => (
          <div key={order.id} className="p-4 bg-white rounded shadow">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold">{order.title}</h3>
                <p className="text-sm text-gray-600">ID: #{order.id}</p>
              </div>
              <span className={`px-3 py-1 rounded text-sm ${
                order.status === 'created' ? 'bg-yellow-100 text-yellow-800' :
                order.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                'bg-green-100 text-green-800'
              }`}>
                {order.status}
              </span>
            </div>
            {order.description && <p className="text-sm mb-2">📝 {order.description}</p>}
            <p className="text-sm text-gray-500">Клієнт: {order.customer_id}</p>
            {order.courier_id && <p className="text-sm text-gray-500">Кур'єр: {order.courier_id}</p>}
            
            <div className="mt-3 flex gap-2">
              {currentUser.role === 'courier' && order.status === 'created' && (
                <button
                  onClick={() => assignOrder(order.id)}
                  className="flex items-center gap-1 px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                >
                  <Truck size={16} /> Прийняти
                </button>
              )}
              
              {currentUser.role === 'courier' && 
               order.courier_id === currentUser.id && 
               order.status === 'processing' && (
                <button
                  onClick={() => completeOrder(order.id)}
                  className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
                >
                  Завершити
                </button>
              )}
              
              {currentUser.role === 'admin' && (
                <button
                  onClick={() => deleteOrder(order.id)}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                >
                  Видалити
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const UsersView = ({ users, fetchUsers, setError, setSuccess, api }) => {
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    name: '',
    role: 'customer',
  });

  const createUser = async () => {
    try {
      await api('/users/', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setSuccess('Користувача створено');
      setShowCreate(false);
      fetchUsers();
      setNewUser({ email: '', password: '', name: '', role: 'customer' });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteUser = async (userId) => {
    if (!confirm('Видалити користувача?')) return;
    try {
      await api(`/users/${userId}`, { method: 'DELETE' });
      setSuccess('Користувача видалено');
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <button
        onClick={() => setShowCreate(!showCreate)}
        className="mb-4 flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
      >
        <Plus size={20} /> Створити користувача
      </button>

      {showCreate && (
        <div className="mb-6 p-4 bg-white rounded shadow">
          <h3 className="font-bold mb-4">Новий користувач</h3>
          <input
            type="text"
            placeholder="Ім'я"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          />
          <input
            type="email"
            placeholder="Email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          />
          <input
            type="password"
            placeholder="Пароль"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            className="w-full px-4 py-2 mb-2 border rounded"
          >
            <option value="customer">Клієнт</option>
            <option value="courier">Кур'єр</option>
            <option value="admin">Адмін</option>
          </select>
          <button onClick={createUser} className="px-4 py-2 bg-blue-500 text-white rounded">
            Створити
          </button>
        </div>
      )}

      <div className="grid gap-4">
        {users.map((user) => (
          <div key={user.id} className="p-4 bg-white rounded shadow flex justify-between items-center">
            <div>
              <h3 className="font-bold">{user.name}</h3>
              <p className="text-sm text-gray-600">{user.email}</p>
              <p className="text-sm text-gray-500">Роль: {user.role}</p>
            </div>
            <button
              onClick={() => deleteUser(user.id)}
              className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
            >
              Видалити
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;