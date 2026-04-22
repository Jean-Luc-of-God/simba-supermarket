import React, { useState, useEffect, useMemo } from 'react';
import './App.css';
import { t } from './translations';
import { storeData, productData } from './data';
import { BRANCHES, MOCK_BRANCH_INVENTORY, simulateGroqSearch } from './storeData';

// Generate simulated branch inventory out of the box dynamically mapping to actual items
const initialInventory = {};
BRANCHES.forEach(branch => {
  initialInventory[branch] = {};
  productData.forEach(p => {
    // 90% chance to have stock (5-50), 10% chance to be out to prove dynamic validation
    initialInventory[branch][p.id] = Math.random() > 0.1 ? Math.floor(Math.random() * 45) + 5 : 0;
  });
});

export default function App() {
  const [view, setView] = useState('landing'); // landing, auth, checkout, dashboard
  const [lang, setLang] = useState('en');
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeBranch, setActiveBranch] = useState(BRANCHES[0]);
  const [inventory, setInventory] = useState(initialInventory);
  const [orders, setOrders] = useState([]);
  
  // Shop states
  const [searchQuery, setSearchQuery] = useState('');
  const [aiInsight, setAiInsight] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');

  // View specific states
  const [authEmail, setAuthEmail] = useState('');
  const [authPw, setAuthPw] = useState('');
  const [checkoutTime, setCheckoutTime] = useState('');

  const dict = t[lang];

  useEffect(() => {
    // Check locally for session
    const saved = localStorage.getItem('simba_user');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const login = (email) => {
    const role = email.includes('manager') ? 'manager' : (email.includes('staff') ? 'staff' : 'customer');
    const u = { email, role };
    setUser(u);
    localStorage.setItem('simba_user', JSON.stringify(u));
    
    if (role !== 'customer') {
      setView('dashboard');
    } else {
      setView('landing');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('simba_user');
    setView('landing');
  };

  const handleSearch = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    
    // Instant search firing instead of requiring 'Enter' key
    if(!q.trim()) {
      setAiInsight(null);
      return;
    }
    
    // Slight debounce effect handled implicitly by React state update speed mapping
    const insight = simulateGroqSearch(q, productData);
    setAiInsight(insight);
  };

  const addToCart = (product) => {
    // Verify branch stock first (simulated strictly against active branch)
    const stock = inventory[activeBranch][product.id] || 0;
    const currentInCart = cart.find(c => c.id === product.id)?.qty || 0;
    
    if (currentInCart >= stock) {
      alert(dict.out_of_stock + " at " + activeBranch);
      return;
    }

    setCart(prev => {
      const exist = prev.find(i => i.id === product.id);
      if (exist) return prev.map(i => i.id === product.id ? {...i, qty: i.qty + 1} : i);
      return [...prev, {...product, qty: 1}];
    });
    setIsCartOpen(true);
  };

  const processOrder = (time) => {
    if (!time) { alert("Please specify time!"); return; }
    
    // Simulate MoMo deposit confirmation & stock deduction
    const newOrder = {
      id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
      user: user.email,
      branch: activeBranch,
      time,
      items: cart,
      status: 'pending',
      depositPaid: true
    };

    // Deduct stock exactly at the branch
    const newInventory = {...inventory};
    cart.forEach(item => {
      newInventory[activeBranch][item.id] -= item.qty;
    });
    setInventory(newInventory);

    setOrders([newOrder, ...orders]);
    setCart([]);
    alert("Deposit Received! Order confirmed at " + activeBranch);
    setView('landing');
  };

  // Nav Component
  const renderNavbar = () => (
    <nav className="navbar flex-between">
      <div className="logo" onClick={() => setView('landing')}>SIMBA</div>
      <div className="nav-group">
        <span className={"nav-item " + (view === 'landing' ? 'active' : '')} onClick={() => setView('landing')}>{dict.nav_home}</span>
        {user?.role !== 'customer' && user !== null && (
          <span className={"nav-item " + (view === 'dashboard' ? 'active' : '')} onClick={() => setView('dashboard')}>{dict.nav_dashboard}</span>
        )}
        
        <select className="lang-select" value={lang} onChange={e => setLang(e.target.value)}>
          <option value="en">English</option>
          <option value="rw">Kinyarwanda</option>
          <option value="fr">Français</option>
        </select>
        
        {!user ? (
          <button className="btn btn-outline" onClick={() => setView('auth')}>{dict.nav_login}</button>
        ) : (
          <button className="btn btn-outline" onClick={logout}>Logout ({user.email.split('@')[0]})</button>
        )}
        
        {user?.role !== 'manager' && user?.role !== 'staff' && (
          <div style={{position:'relative', cursor:'pointer'}} onClick={() => setIsCartOpen(true)}>
             <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
             {cart.length > 0 && <div className="cart-badge" style={{position:'absolute', top:'-8px', right:'-8px'}}>{cart.reduce((a,b)=>a+b.qty,0)}</div>}
          </div>
        )}
      </div>
    </nav>
  );

  // Landing / Shop Combined View
  const renderLandingView = () => {
    const cats = ['All', ...new Set(productData.map(p => p.category))];
    const displayProducts = aiInsight ? aiInsight.results : (activeCategory === 'All' ? productData : productData.filter(p => p.category === activeCategory));

    return (
      <div className="main-content">
        <section className="hero">
          <div>
            <span style={{color: 'var(--orange)', fontWeight: 'bold', marginBottom:'1rem', display:'block'}}>&#x2022; {dict.nav_home}</span>
            <h1 className="hero-title">{dict.hero_title}</h1>
            <p className="hero-sub">{dict.hero_sub}</p>
            <button className="btn btn-primary" onClick={() => document.getElementById('shop-section').scrollIntoView({behavior:'smooth'})}>
              {dict.btn_start}
            </button>
          </div>
          <div className="hero-img-box">
             <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80" alt="Groceries layout" className="hero-img" />
             <div className="hero-stat">
                <span style={{color:'var(--orange)', fontSize:'1.5rem'}}>✔</span>
                <span>{BRANCHES.length} {dict.nav_branches}</span>
             </div>
          </div>
        </section>

        <section className="values-banner">
            <div className="value-card">
              <div className="value-icon">⏱</div>
              <div><strong style={{display:'block'}}>{dict.val_fast}</strong><span className="text-muted">{dict.val_fast_desc}</span></div>
            </div>
            <div className="value-card">
              <div className="value-icon">🥬</div>
              <div><strong style={{display:'block'}}>{dict.val_fresh}</strong><span className="text-muted">{dict.val_fresh_desc}</span></div>
            </div>
            <div className="value-card">
              <div className="value-icon">📱</div>
              <div><strong style={{display:'block'}}>{dict.val_momo}</strong><span className="text-muted">{dict.val_momo_desc}</span></div>
            </div>
        </section>

        <section className="shop-section" id="shop-section">
          <div className="search-container">
            <span className="search-icon">🔍</span>
            <input 
              type="text" 
              className="groq-search-input" 
              placeholder={dict.search_pl} 
              value={searchQuery}
              onChange={handleSearch}
              onKeyDown={handleSearch}
            />
          </div>

          <div style={{marginBottom: '2rem'}}>
            <label className="text-muted" style={{display:'block', marginBottom:'0.5rem'}}>{dict.checkout_branch}</label>
            <select className="form-input" style={{maxWidth:'300px'}} value={activeBranch} onChange={e => {
              setActiveBranch(e.target.value);
              setCart([]); // Clear cart when changing branch to prevent invalid stock limits!
             }}>
              {BRANCHES.map(b => <option key={b}>{b}</option>)}
            </select>
          </div>

          {aiInsight && (
            <div className="groq-insight" style={{marginBottom:'2rem', background: '#FFF7ED', padding: '1.5rem', borderRadius: '12px', border: '1px solid #FFEDD5'}}>
               <div style={{display:'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem'}}>
                  <div>
                    <strong style={{color: 'var(--orange)'}}>✨ Groq AI Insight:</strong> 
                    <p style={{marginTop: '0.5rem', fontSize: '1.1rem'}}>{aiInsight.message}</p>
                  </div>
                  <button className="btn btn-outline" style={{padding:'8px 16px', fontWeight: 'bold'}} onClick={() => {setAiInsight(null); setSearchQuery('');}}>
                    ← Back / Clear
                  </button>
               </div>
            </div>
          )}

          {!aiInsight && (
             <div className="category-rail">
               {cats.map(cat => (
                 <div key={cat} className={"cat-pill " + (activeCategory === cat ? 'active' : '')} onClick={() => setActiveCategory(cat)}>
                   {cat}
                 </div>
               ))}
             </div>
          )}

          <div className="product-grid" id="product-grid">
            {displayProducts.map(p => {
              const stock = inventory[activeBranch][p.id] || 0;
              return (
              <div className="product-card" key={p.id}>
                {stock === 0 && <div className="out-of-stock-overlay">{dict.out_of_stock}</div>}
                <div className="p-img-wrap"><img src={p.image} alt={p.name} /></div>
                <div className="p-cat">{p.category}</div>
                <div className="p-title">{p.name}</div>
                <div className="flex-between" style={{marginTop:'1rem'}}>
                  <div className="p-price">{p.price.toLocaleString()} RWF</div>
                  <button className="btn-add" onClick={() => addToCart(p)} disabled={stock === 0}>+</button>
                </div>
              </div>
            )})}
          </div>
        </section>
      </div>
    );
  };

  const renderAuthView = () => {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h2 style={{fontFamily:'Playfair Display', fontSize:'2.5rem', marginBottom:'2rem', textAlign:'center'}}>{dict.auth_title}</h2>
          <button className="btn btn-outline w-full mb-4">G Continue with Google</button>
          <div style={{textAlign:'center', color:'var(--text-muted)', margin:'1rem 0'}}>or</div>
          <input className="form-input" placeholder={dict.auth_email} value={authEmail} onChange={e=>setAuthEmail(e.target.value)} />
          <input className="form-input" placeholder={dict.auth_pass} type="password" value={authPw} onChange={e=>setAuthPw(e.target.value)} />
          <p className="text-muted" style={{textAlign:'right', cursor:'pointer', marginBottom:'1.5rem', color: 'var(--orange)'}}>Forgot password?</p>
          <button className="btn btn-primary w-full" onClick={() => login(authEmail)}>{dict.auth_btn}</button>
          <p className="text-muted" style={{textAlign:'center', marginTop:'1.5rem'}}>Demo users:<br/> manager@simba.com | customer@gmail.com</p>
        </div>
      </div>
    )
  };

  const renderCheckoutView = () => {
    const total = cart.reduce((a,b)=>a+(b.price*b.qty),0);
    return (
      <div className="checkout-view">
         <h2 className="mb-6" style={{fontSize:'2rem'}}>{dict.checkout_title}</h2>
         <div className="checkout-card">
            <h3 className="mb-4">{dict.checkout_branch}</h3>
            <select disabled className="form-input mb-6" value={activeBranch} onChange={e=>setActiveBranch(e.target.value)}>
              <option value={activeBranch}>{activeBranch}</option>
            </select>
            <h3 className="mb-4">{dict.checkout_time}</h3>
            <input type="time" className="form-input mb-8" value={checkoutTime} onChange={e=>setCheckoutTime(e.target.value)} />

            <div className="momo-box">
               <h3 className="text-orange mb-2">{dict.checkout_deposit}</h3>
               <p className="text-muted mb-4">To prevent no-shows and protect branch staff's time, a fully refundable deposit is required.</p>
               <button className="btn btn-primary w-full" onClick={() => processOrder(checkoutTime)}>📱 {dict.checkout_pay}</button>
            </div>
         </div>
      </div>
    )
  };

  // Branch Manager & Staff Roles dynamically split
  const renderDashboardView = () => {
     const pending = orders.filter(o => o.status === 'pending');
     const ready = orders.filter(o => o.status === 'ready');

     const markReady = (id) => {
       setOrders(orders.map(o => o.id === id ? {...o, status: 'ready'} : o));
     };

     return (
       <div className="dash-view">
         <h2 className="mb-2" style={{fontSize:'2rem'}}>{dict.dash_title}</h2>
         <p className="text-muted mb-6">Logged in as: <strong>{user?.role}</strong></p>
         
         <div className="board-grid">
           <div className="board-col">
             <h3 className="text-orange mb-4">{dict.dash_pending} ({pending.length})</h3>
             {pending.map(o => (
               <div className="order-card" key={o.id}>
                 <div className="flex-between mb-2"><strong>{o.id}</strong><span className="text-muted">{o.branch}</span></div>
                 <div className="text-muted mb-2">Pick-up: {o.time}</div>
                 <div className="mb-4">{o.items.map(i => i.qty + 'x ' + i.name).join(', ')}</div>
                 <button className="btn btn-outline w-full" onClick={() => markReady(o.id)}>Mark Ready for Pickup</button>
               </div>
             ))}
           </div>
           <div className="board-col">
             <h3 className="text-green mb-4">{dict.dash_ready} ({ready.length})</h3>
             {ready.map(o => (
               <div className="order-card ready" key={o.id}>
                 <div className="flex-between mb-2"><strong>{o.id}</strong><span className="text-muted">{o.branch}</span></div>
                 <div className="text-muted mb-2">Pick-up: {o.time}</div>
                 <div className="text-green font-bold">Waiting for customer...</div>
               </div>
             ))}
           </div>
         </div>
       </div>
     )
  }

  return (
    <div className="app-container">
      {renderNavbar()}
      
      {view === 'landing' && renderLandingView()}
      {view === 'auth' && renderAuthView()}
      {view === 'checkout' && renderCheckoutView()}
      {view === 'dashboard' && renderDashboardView()}

      {/* Cart Slider */}
      {isCartOpen && <div className="cart-overlay" onClick={() => setIsCartOpen(false)}></div>}
      <div className={"cart-drawer " + (isCartOpen ? 'open' : '')} style={{right: isCartOpen ? '0' : '-100%'}}>
         <div className="flex-between mb-6">
           <h2>{dict.cart_title}</h2>
           <button style={{border:'none', background:'none', fontSize:'1.5rem', cursor:'pointer'}} onClick={()=>setIsCartOpen(false)}>&times;</button>
         </div>
         <div className="cart-items">
            {cart.length === 0 ? <p className="text-muted">{dict.cart_empty}</p> : 
              cart.map(item => (
                <div className="c-item" key={item.id}>
                  <img src={item.image} className="c-img" alt={item.name} />
                  <div style={{flex:1}}>
                    <div style={{fontWeight:'bold', fontSize:'0.9rem', marginBottom:'4px', lineHeight:'1.2'}}>{item.name}</div>
                    <div className="text-orange">{(item.price * item.qty).toLocaleString()} RWF</div>
                    <div className="flex-between" style={{marginTop:'8px', maxWidth:'90px'}}>
                      <button className="c-qty-btn" onClick={() => setCart(cart.map(i => i.id === item.id ? {...i, qty: Math.max(0, i.qty - 1)} : i).filter(i=>i.qty>0))}>-</button>
                      <span>{item.qty}</span>
                      <button className="c-qty-btn" onClick={() => addToCart(item)}>+</button>
                    </div>
                  </div>
                </div>
              ))
            }
         </div>
         <div className="cart-footer">
            <div className="flex-between mb-4" style={{fontSize:'1.2rem', fontWeight:'bold'}}>
               <span>Total</span>
               <span className="text-orange">{cart.reduce((a,b)=>a+(b.price*b.qty),0).toLocaleString()} RWF</span>
            </div>
            <button className="btn btn-primary w-full" disabled={cart.length === 0} onClick={() => {
              setIsCartOpen(false);
              if (!user) { alert("Please login first!"); setView('auth'); }
              else setView('checkout');
            }}>{dict.checkout_btn}</button>
         </div>
      </div>
    </div>
  );
}
