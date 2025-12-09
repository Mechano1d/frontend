import React, { useEffect, useState } from "react";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:8000";

async function apiFetch(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status} \n${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    try {
      const data = await apiFetch("/users/");
      setUsers(data);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);
  async function createUser(payload) {
    const u = await apiFetch("/users/", { method: "POST", body: JSON.stringify(payload) });
    setUsers(prev => [u, ...prev]);
    return u;
  }
  async function updateUser(id, payload) {
    const u = await apiFetch(`/users/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    setUsers(prev => prev.map(x => x.id === u.id ? u : x));
    return u;
  }
  async function deleteUser(id) {
    await apiFetch(`/users/${id}`, { method: "DELETE" });
    setUsers(prev => prev.filter(x => x.id !== id));
  }
  return { users, loading, load, createUser, updateUser, deleteUser };
}

function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    try {
      const data = await apiFetch("/orders/");
      setOrders(data);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function createOrder(payload) {
    const o = await apiFetch("/orders/", { method: "POST", body: JSON.stringify(payload) });
    setOrders(prev => [o, ...prev]);
    return o;
  }
  async function updateOrder(id, payload) {
    const o = await apiFetch(`/orders/${id}`, { method: "PUT", body: JSON.stringify(payload) });
    setOrders(prev => prev.map(x => x.id === o.id ? o : x));
    return o;
  }
  async function deleteOrder(id) {
    await apiFetch(`/orders/${id}`, { method: "DELETE" });
    setOrders(prev => prev.filter(x => x.id !== id));
  }
  async function assignOrder(id) {
    const o = await apiFetch(`/orders/${id}/assign`, { method: "POST" });
    setOrders(prev => prev.map(x => x.id === o.id ? o : x));
    return o;
  }
  async function completeOrder(id) {
    const o = await apiFetch(`/orders/${id}/complete`, { method: "POST" });
    setOrders(prev => prev.map(x => x.id === o.id ? o : x));
    return o;
  }
  return { orders, loading, load, createOrder, updateOrder, deleteOrder, assignOrder, completeOrder };
}

function UsersTab({ onSelectUser }) {
  const { users, loading, createUser, updateUser, deleteUser } = useUsers();
  const [form, setForm] = useState({ name: "", email: "", role: "customer" });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    try {
      if (editing) {
        await updateUser(editing.id, form);
        setEditing(null);
      } else {
        await createUser(form);
      }
      setForm({ name: "", email: "", role: "customer" });
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(u) {
    setEditing(u);
    setForm({ name: u.name, email: u.email, role: u.role });
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-3">Users</h2>
      <form onSubmit={submit} className="mb-4 grid grid-cols-1 md:grid-cols-4 gap-2">
        <input className="p-2 border rounded" placeholder="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
        <input className="p-2 border rounded" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
        <select className="p-2 border rounded" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
          <option value="customer">Customer</option>
          <option value="courier">Courier</option>
          <option value="admin">Admin</option>
        </select>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-blue-600 text-white rounded" type="submit">{editing?"Update":"Create"}</button>
          {editing && <button type="button" className="px-4 py-2 bg-gray-300 rounded" onClick={()=>{setEditing(null); setForm({name:'',email:'',role:'customer'})}}>Cancel</button>}
        </div>
      </form>
      {error && <div className="text-red-600 mb-2">{error}</div>}

      <div className="overflow-auto">
        <table className="min-w-full bg-white">
          <thead>
            <tr>
              <th className="py-2 px-3 border">ID</th>
              <th className="py-2 px-3 border">Name</th>
              <th className="py-2 px-3 border">Email</th>
              <th className="py-2 px-3 border">Role</th>
              <th className="py-2 px-3 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={5} className="p-4">Loading...</td></tr> : users.map(u => (
              <tr key={u.id}>
                <td className="py-2 px-3 border">{u.id}</td>
                <td className="py-2 px-3 border">{u.name}</td>
                <td className="py-2 px-3 border">{u.email}</td>
                <td className="py-2 px-3 border">{u.role}</td>
                <td className="py-2 px-3 border flex gap-2">
                  <button className="px-2 py-1 bg-green-500 text-white rounded" onClick={()=>onSelectUser(u)}>Select</button>
                  <button className="px-2 py-1 bg-yellow-400 rounded" onClick={()=>startEdit(u)}>Edit</button>
                  <button className="px-2 py-1 bg-red-500 text-white rounded" onClick={()=>deleteUser(u.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrdersTab({ selectedUser }) {
  const { orders, loading, createOrder, updateOrder, deleteOrder, assignOrder, completeOrder } = useOrders();
  const [form, setForm] = useState({ title: "", description: "", user_id: selectedUser?.id || null });
  const [error, setError] = useState(null);

  useEffect(()=>{ setForm(f=> ({...f, user_id: selectedUser?.id || null})); }, [selectedUser]);

  async function submit(e) {
    e.preventDefault();
    try {
      await createOrder(form);
      setForm({ title: "", description: "", user_id: selectedUser?.id || null });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-3">Orders</h2>
      <form onSubmit={submit} className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-2">
        <input className="p-2 border rounded" placeholder="Title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required />
        <input className="p-2 border rounded" placeholder="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-blue-600 text-white rounded" type="submit">Create Order</button>
        </div>
      </form>
      {error && <div className="text-red-600 mb-2">{error}</div>}

      <div className="overflow-auto">
        <table className="min-w-full bg-white">
          <thead>
            <tr>
              <th className="py-2 px-3 border">ID</th>
              <th className="py-2 px-3 border">Title</th>
              <th className="py-2 px-3 border">User</th>
              <th className="py-2 px-3 border">Status</th>
              <th className="py-2 px-3 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={5} className="p-4">Loading...</td></tr> : orders.map(o => (
              <tr key={o.id}>
                <td className="py-2 px-3 border">{o.id}</td>
                <td className="py-2 px-3 border">{o.title}</td>
                <td className="py-2 px-3 border">{o.user_id}</td>
                <td className="py-2 px-3 border">{o.status}</td>
                <td className="py-2 px-3 border flex gap-2">
                  <button className="px-2 py-1 bg-yellow-400 rounded" onClick={()=>assignOrder(o.id)}>Assign</button>
                  <button className="px-2 py-1 bg-green-600 text-white rounded" onClick={()=>completeOrder(o.id)}>Complete</button>
                  <button className="px-2 py-1 bg-red-500 text-white rounded" onClick={()=>deleteOrder(o.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("users");
  const [selectedUser, setSelectedUser] = useState(null);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <div className="max-w-6xl mx-auto p-4">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Delivery Manager (Frontend)</h1>
          <div className="flex gap-2">
            <button className={`px-3 py-1 rounded ${tab==='users'? 'bg-blue-600 text-white' : 'bg-white border'}`} onClick={()=>setTab('users')}>Users</button>
            <button className={`px-3 py-1 rounded ${tab==='orders'? 'bg-blue-600 text-white' : 'bg-white border'}`} onClick={()=>setTab('orders')}>Orders</button>
          </div>
        </header>

        <main className="bg-white rounded shadow p-4">
          {tab === 'users' && <UsersTab onSelectUser={(u)=>{ setSelectedUser(u); setTab('orders'); }} />}
          {tab === 'orders' && <OrdersTab selectedUser={selectedUser} />}
        </main>
      </div>
    </div>
  );
}
