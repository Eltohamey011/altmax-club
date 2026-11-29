import { useEffect, useState } from "react";
import { supabase } from "./supabase";

function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [section, setSection] = useState("orders");

  useEffect(() => {
    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkSession();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function checkSession() {
    const { data } = await supabase.auth.getSession();
    const currentUser = data.session?.user;

    if (!currentUser) {
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const { data: admin } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    setUser(currentUser);
    setIsAdmin(!!admin);

    if (admin) {
      await loadOrders();
      await loadProducts();
    }

    setLoading(false);
  }

  async function login(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError("Email or password is incorrect.");
      setLoading(false);
      return;
    }

    await checkSession();
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
  }

  async function loadOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    setOrders(data || []);
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    setProducts(data || []);
  }

  async function updateOrderStatus(id, status) {
    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id);

    if (error) {
      alert("Unable to update order status.");
      return;
    }

    await loadOrders();
  }

  if (loading) {
    return <div className="admin-panel">LOADING...</div>;
  }

  if (!user) {
    return (
      <section className="admin-panel">
        <h2>ALTMAX CLUB — ADMIN LOGIN</h2>

        <form onSubmit={login} className="checkout-form">
          <label>
            EMAIL
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            PASSWORD
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <p>{error}</p>}

          <button className="shop-button" type="submit">
            LOGIN
          </button>
        </form>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="admin-panel">
        <h2>ACCESS DENIED</h2>
        <p>This account is not an administrator.</p>
        <button onClick={logout}>LOGOUT</button>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <h2>ALTMAX CLUB — DASHBOARD</h2>

      <p>Welcome, {user.email}</p>

      <button onClick={logout}>LOGOUT</button>

      <div className="admin-navigation">
        <button onClick={() => setSection("orders")}>
          ORDERS ({orders.length})
        </button>

        <button onClick={() => setSection("products")}>
          PRODUCTS ({products.length})
        </button>
      </div>

      {section === "orders" && (
        <div>
          <h3>ORDERS MANAGEMENT</h3>

          {orders.length === 0 && <p>No orders yet.</p>}

          {orders.map((order) => (
            <div className="admin-card" key={order.id}>
              <h3>Order #{order.id}</h3>

              <p>Customer: {order.customer_name}</p>
              <p>Phone: {order.phone}</p>
              <p>Email: {order.email}</p>
              <p>Address: {order.address}</p>
              <p>Payment: {order.payment_method}</p>
              <p>Total: EGP {order.total}</p>

              <label>
                ORDER STATUS
                <select
                  value={order.status || "pending"}
                  onChange={(e) =>
                    updateOrderStatus(order.id, e.target.value)
                  }
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>

              <p>Payment Status: {order.payment_status}</p>
              <p>
                Date: {new Date(order.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {section === "products" && (
        <div>
          <h3>PRODUCTS MANAGEMENT</h3>

          {products.map((product) => (
            <div className="admin-card" key={product.id}>
              <h3>{product.name}</h3>
              <p>Category: {product.category}</p>
              <p>Price: EGP {product.price}</p>
              <p>Stock: {product.stock}</p>
              <p>Status: {product.is_active ? "Active" : "Hidden"}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Admin;