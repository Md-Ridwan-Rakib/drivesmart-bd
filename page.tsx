"use client";

import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, Warehouse, Receipt, Wallet,
  ChartNoAxesCombined, ChartColumn, Settings, CarFront, Plus, Search,
  Download, RefreshCw, X, LogOut, ArrowUpRight, AlertTriangle
} from "lucide-react";
import { supabase, supabaseReady } from "@/lib/supabase";

type Product = {id:string;sku:string|null;name:string;category:string|null;variant:string|null;unit:string;wholesale_price:number;retail_price:number;stock_qty:number;avg_cost:number;min_stock:number;active:boolean};
type Sale = {id:string;sale_date:string;channel:string;customer_reference:string|null;total_amount:number;total_cost:number;gross_profit:number;payment_status:string};
type Purchase = {id:string;purchase_date:string;supplier_name:string|null;currency:string;total_bdt:number;reference:string|null};
type Expense = {id:string;expense_date:string;category:string;description:string|null;amount_bdt:number};
type Tab = "Dashboard"|"Products"|"Purchases"|"Inventory"|"Sales"|"Expenses"|"Profit & Loss"|"Reports"|"Settings";

const nav: {name:Tab;icon:any}[] = [
  {name:"Dashboard",icon:LayoutDashboard},{name:"Products",icon:Package},{name:"Purchases",icon:ShoppingCart},
  {name:"Inventory",icon:Warehouse},{name:"Sales",icon:Receipt},{name:"Expenses",icon:Wallet},
  {name:"Profit & Loss",icon:ChartNoAxesCombined},{name:"Reports",icon:ChartColumn},{name:"Settings",icon:Settings}
];
const money=(n:number)=>"৳"+Number(n||0).toLocaleString("en-BD",{maximumFractionDigits:2});
const dateToday=()=>new Date().toISOString().slice(0,10);

export default function Home(){
  const [tab,setTab]=useState<Tab>("Dashboard");
  const [products,setProducts]=useState<Product[]>([]);
  const [sales,setSales]=useState<Sale[]>([]);
  const [purchases,setPurchases]=useState<Purchase[]>([]);
  const [expenses,setExpenses]=useState<Expense[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [modal,setModal]=useState<"product"|"purchase"|"sale"|"expense"|"login"|null>(null);
  const [session,setSession]=useState<any>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [search,setSearch]=useState("");
  const [busy,setBusy]=useState(false);

  async function load(){
    if(!supabase){setLoading(false);return;}
    setLoading(true);setError("");
    const [p,s,pu,e]=await Promise.all([
      supabase.from("products").select("*").eq("active",true).order("name"),
      supabase.from("sales").select("*").order("sale_date",{ascending:false}).limit(100),
      supabase.from("purchases").select("*").order("purchase_date",{ascending:false}).limit(100),
      supabase.from("expenses").select("*").order("expense_date",{ascending:false}).limit(100)
    ]);
    const issue=p.error||s.error||pu.error||e.error;
    if(issue)setError(issue.message);
    setProducts((p.data||[]) as Product[]);setSales((s.data||[]) as Sale[]);
    setPurchases((pu.data||[]) as Purchase[]);setExpenses((e.data||[]) as Expense[]);
    setLoading(false);
  }
  useEffect(()=>{
    if(!supabase){setLoading(false);return;}
    supabase.auth.getSession().then(({data})=>{setSession(data.session);if(data.session)load();else setLoading(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{setSession(s);if(s){load();}else{setProducts([]);setSales([]);setPurchases([]);setExpenses([]);}});
    return ()=>subscription.unsubscribe();
  },[]);
  const totalStock=products.reduce((a,p)=>a+Number(p.stock_qty||0),0);
  const inventoryCost=products.reduce((a,p)=>a+Number(p.stock_qty||0)*Number(p.avg_cost||0),0);
  const revenue=sales.reduce((a,s)=>a+Number(s.total_amount||0),0);
  const gross=sales.reduce((a,s)=>a+Number(s.gross_profit||0),0);
  const expenseTotal=expenses.reduce((a,e)=>a+Number(e.amount_bdt||0),0);
  const net=gross-expenseTotal;
  const filteredProducts=useMemo(()=>products.filter(p=>(p.name+" "+(p.sku||"")+" "+(p.variant||"")).toLowerCase().includes(search.toLowerCase())),[products,search]);

  async function signIn(e:React.FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);const {error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error)setError(error.message);else{setError("");setModal(null);}}
  async function signOut(){await supabase?.auth.signOut();setSession(null);}
  async function saveProduct(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!supabase)return;setBusy(true);const f=new FormData(e.currentTarget);
    const payload={sku:String(f.get("sku")||"")||null,name:String(f.get("name")),category:String(f.get("category")||"")||null,variant:String(f.get("variant")||"")||null,unit:String(f.get("unit")),wholesale_price:Number(f.get("wholesale")),retail_price:Number(f.get("retail")),min_stock:Number(f.get("min_stock")||0),active:true};
    const {error}=await supabase.from("products").insert(payload);setBusy(false);
    if(error)setError(error.message);else{setNotice("Product added.");setModal(null);load();}
  }
  async function savePurchase(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!supabase)return;setBusy(true);const f=new FormData(e.currentTarget);
    const {data,error}=await supabase.rpc("record_purchase",{p_purchase_date:String(f.get("date")),p_supplier_name:String(f.get("supplier")||"")||null,p_currency:String(f.get("currency")),p_fx_rate:Number(f.get("fx")),p_reference:String(f.get("reference")||"")||null,p_product_id:String(f.get("product")),p_quantity:Number(f.get("quantity")),p_unit_cost_foreign:Number(f.get("unit_cost")),p_extra_cost_bdt:Number(f.get("extra_cost")||0),p_notes:String(f.get("notes")||"")||null});
    setBusy(false);if(error)setError(error.message);else{setNotice("Purchase saved and stock updated.");setModal(null);load();}
  }
  async function saveSale(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!supabase)return;setBusy(true);const f=new FormData(e.currentTarget);
    const {error}=await supabase.rpc("record_sale",{p_sale_date:String(f.get("date")),p_channel:String(f.get("channel")),p_customer_reference:String(f.get("reference")||"")||null,p_payment_status:String(f.get("payment_status")),p_product_id:String(f.get("product")),p_quantity:Number(f.get("quantity")),p_unit_price:Number(f.get("unit_price")),p_sale_type:String(f.get("sale_type")),p_notes:String(f.get("notes")||"")||null});
    setBusy(false);if(error)setError(error.message);else{setNotice("Sale saved. Cost was retrieved automatically and stock deducted.");setModal(null);load();}
  }
  async function saveExpense(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(!supabase)return;setBusy(true);const f=new FormData(e.currentTarget);
    const {error}=await supabase.from("expenses").insert({expense_date:String(f.get("date")),category:String(f.get("category")),description:String(f.get("description")||"")||null,amount_bdt:Number(f.get("amount")),payment_method:String(f.get("payment_method")||"")||null});
    setBusy(false);if(error)setError(error.message);else{setNotice("Expense saved.");setModal(null);load();}
  }
  function exportCsv(){
    const rows=[["Product","SKU","Variant","Unit","Stock","Average cost","Wholesale","Retail"],...products.map(p=>[p.name,p.sku||"",p.variant||"",p.unit,p.stock_qty,p.avg_cost,p.wholesale_price,p.retail_price])];
    const csv=rows.map(r=>r.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="drivesmart-inventory.csv";a.click();URL.revokeObjectURL(a.href);
  }
  const title=tab==="Profit & Loss"?"Profit & Loss":tab;
  const showModal=(m:typeof modal)=>{setError("");setModal(m);};

  if(!supabaseReady)return <SetupScreen/>;
  if(!session)return <div className="login-screen"><div className="login-card"><div className="brandmark">🚘</div><h1>DriveSmart BD</h1><p>Private Business Manager</p>{error&&<div className="notice error">{error}</div>}<form onSubmit={signIn} className="form-grid"><div className="field full"><label>Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} /></div><div className="field full"><label>Password</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} /></div><button className="btn field full" disabled={busy}>{busy?"Signing in…":"Sign in"}</button></form><small className="muted">Create your single owner account in Supabase Authentication first.</small></div><style jsx>{`.login-screen{min-height:100vh;display:grid;place-items:center;padding:20px}.login-card{width:min(410px,100%);background:white;border:1px solid #e6eaf0;border-radius:18px;padding:30px;text-align:center}.login-card h1{font-size:23px;margin:12px 0 4px}.login-card p{color:#697586;margin:0 0 22px}.login-card .form-grid{text-align:left}.login-card .btn{width:100%}`}</style></div>;

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandmark"><CarFront size={22}/></div><div><strong>DriveSmart BD</strong><small>Business Manager</small></div></div>
      <nav className="nav">{nav.map(n=><button key={n.name} className={tab===n.name?"active":""} onClick={()=>{setTab(n.name);setSearch("");}}><n.icon size={17}/>{n.name}</button>)}</nav>
      <div className="side-note">Private workspace · BDT base currency<br/>Your business, organized.</div>
    </aside>
    <main className="main">
      <header className="topbar"><div><h1>{title}</h1><small>DriveSmart BD · Business Manager</small></div><div className="toolbar"><button className="btn secondary" onClick={load} title="Refresh"><RefreshCw size={15}/></button><button className="btn secondary" onClick={signOut}><LogOut size={15}/> Sign out</button></div></header>
      <div className="content">
        {error&&<div className="notice error">{error}</div>}{notice&&<div className="notice">{notice}<button className="link-btn" onClick={()=>setNotice("")}>Dismiss</button></div>}
        {loading?<div className="card empty">Loading your business records…</div>:<>
        {tab==="Dashboard"&&<><div className="pagehead"><div><h2>Business overview</h2><p>Your current business position at a glance.</p></div><button className="btn" onClick={()=>showModal("sale")}><Plus size={16}/> Record sale</button></div>
          <div className="grid">
            <Metric label="Products registered" value={String(products.length)} foot="Active product variants"/>
            <Metric label="Available stock" value={totalStock.toLocaleString()} foot="In each product's configured unit"/>
            <Metric label="Inventory value" value={money(inventoryCost)} foot="At current weighted-average cost"/>
            <Metric label="Sales revenue" value={money(revenue)} foot="Loaded sales records"/>
            <Metric label="Gross profit" value={money(gross)} foot="Revenue less recorded product cost"/>
            <Metric label="Operating expenses" value={money(expenseTotal)} foot="Recorded expenses"/>
            <Metric label="Net profit" value={money(net)} foot="Gross profit less expenses"/>
            <Metric label="Purchases" value={String(purchases.length)} foot="Purchase transactions"/>
          </div>
          <div className="two-col section"><div><h3 className="section-title">Recent sales</h3><SalesTable rows={sales.slice(0,6)}/></div><div><h3 className="section-title">Stock alerts</h3><div className="card">{products.filter(p=>p.stock_qty<=p.min_stock).length===0?<div className="empty">No low-stock alerts.</div>:products.filter(p=>p.stock_qty<=p.min_stock).map(p=><div className="alert-row" key={p.id}><AlertTriangle size={16}/><span>{p.name}</span><b>{p.stock_qty} {p.unit}</b></div>)}</div></div></div>
        </>}
        {tab==="Products"&&<><div className="pagehead"><div><h2>Products</h2><p>Manage your product catalogue, variants and selling prices.</p></div><button className="btn" onClick={()=>showModal("product")}><Plus size={16}/> Add product</button></div><div className="toolbar section"><div className="field search"><input placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/></div><button className="btn secondary" onClick={exportCsv}><Download size={15}/> Export CSV</button></div><div className="section"><ProductTable rows={filteredProducts}/></div></>}
        {tab==="Inventory"&&<><div className="pagehead"><div><h2>Inventory</h2><p>Live stock calculated from purchases, sales and adjustments.</p></div><button className="btn secondary" onClick={exportCsv}><Download size={15}/> Export CSV</button></div><div className="grid"><Metric label="Total units in stock" value={totalStock.toLocaleString()}/><Metric label="Stock cost value" value={money(inventoryCost)}/><Metric label="Low-stock products" value={String(products.filter(p=>p.stock_qty<=p.min_stock).length)}/><Metric label="Product variants" value={String(products.length)}/></div><div className="section"><ProductTable rows={products}/></div></>}
        {tab==="Purchases"&&<><div className="pagehead"><div><h2>Purchases</h2><p>Record imported or locally purchased stock. Costing is in BDT after conversion and allocated costs.</p></div><button className="btn" onClick={()=>showModal("purchase")}><Plus size={16}/> Add purchase</button></div><PurchaseTable rows={purchases}/></>}
        {tab==="Sales"&&<><div className="pagehead"><div><h2>Sales</h2><p>Record wholesale and retail sales. Product cost is filled automatically.</p></div><button className="btn" onClick={()=>showModal("sale")}><Plus size={16}/> Record sale</button></div><SalesTable rows={sales}/></>}
        {tab==="Expenses"&&<><div className="pagehead"><div><h2>Expenses</h2><p>Track operating expenses separately from inventory purchase costs.</p></div><button className="btn" onClick={()=>showModal("expense")}><Plus size={16}/> Add expense</button></div><ExpenseTable rows={expenses}/></>}
        {tab==="Profit & Loss"&&<><div className="pagehead"><div><h2>Profit & Loss</h2><p>Summary based on the sales and expenses currently loaded.</p></div></div><div className="grid"><Metric label="Sales revenue" value={money(revenue)}/><Metric label="Cost of goods sold" value={money(revenue-gross)}/><Metric label="Gross profit" value={money(gross)}/><Metric label="Operating expenses" value={money(expenseTotal)}/></div><div className="card section"><div className="pl-row"><span>Gross profit</span><b>{money(gross)}</b></div><div className="pl-row"><span>Less: operating expenses</span><b>{money(expenseTotal)}</b></div><div className="pl-row total"><span>Net profit</span><b>{money(net)}</b></div><p className="muted">This is a simple cash-independent operating profit view. Tax, owner withdrawals, depreciation and inventory write-offs are not yet included.</p></div></>}
        {tab==="Reports"&&<><div className="pagehead"><div><h2>Reports & exports</h2><p>Download your records for spreadsheet analysis and backup.</p></div></div><div className="grid"><div className="card"><h3>Inventory export</h3><p className="muted">Products, stock, average costs and prices.</p><button className="btn secondary" onClick={exportCsv}><Download size={15}/> Download CSV</button></div><div className="card"><h3>Sales overview</h3><p className="muted">{sales.length} recent sales loaded · Revenue {money(revenue)}</p></div><div className="card"><h3>Purchase overview</h3><p className="muted">{purchases.length} recent purchases loaded.</p></div><div className="card"><h3>Expense overview</h3><p className="muted">{expenses.length} expenses loaded · {money(expenseTotal)}</p></div></div><div className="notice section">Version 1.0 includes CSV inventory export. Full date-filtered Excel/PDF reports and scheduled cloud backups are planned for the next development iteration.</div></>}
        {tab==="Settings"&&<><div className="pagehead"><div><h2>Settings</h2><p>Business preferences and data management.</p></div></div><div className="two-col"><div className="card"><h3>Business profile</h3><p className="muted">DriveSmart BD</p><p>Base currency: <b>BDT (৳)</b></p><p>Costing method: <b>Moving weighted average</b></p><p>Access: <b>Single owner</b></p></div><div className="card"><h3>Data safety</h3><p className="muted">Export inventory records regularly. Database backups should be enabled in your Supabase project settings.</p><button className="btn secondary" onClick={exportCsv}><Download size={15}/> Export inventory</button></div></div></>}
        </>}
      </div>
    </main>
    {modal&&<Modal title={modal==="product"?"Add product":modal==="purchase"?"Record purchase":modal==="sale"?"Record sale":"Add expense"} onClose={()=>setModal(null)}>
      {error&&<div className="notice error">{error}</div>}
      {modal==="product"&&<form onSubmit={saveProduct}><div className="form-grid">
        <Field label="Product name *"><input name="name" required placeholder="e.g. Standard T10 LED"/></Field>
        <Field label="SKU / Product ID"><input name="sku" placeholder="e.g. T10-WHT-001"/></Field>
        <Field label="Category"><input name="category" placeholder="LED Bulb"/></Field><Field label="Variant / colour"><input name="variant" placeholder="White"/></Field>
        <Field label="Stock unit *"><select name="unit"><option>pair</option><option>piece</option><option>set</option><option>pack</option></select></Field>
        <Field label="Wholesale price (৳)"><input name="wholesale" type="number" min="0" step="0.01" defaultValue="0"/></Field>
        <Field label="Retail price (৳)"><input name="retail" type="number" min="0" step="0.01" defaultValue="0"/></Field>
        <Field label="Low-stock alert quantity"><input name="min_stock" type="number" min="0" defaultValue="5"/></Field>
      </div><div className="notice section">Initial stock and cost are entered through Purchases, not here. This keeps every stock addition traceable to its purchase.</div><ModalActions busy={busy}/></form>}
      {modal==="purchase"&&<form onSubmit={savePurchase}><div className="form-grid">
        <Field label="Purchase date *"><input name="date" type="date" required defaultValue={dateToday()}/></Field>
        <Field label="Product *"><select name="product" required defaultValue=""><option value="" disabled>Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}{p.variant?" – "+p.variant:""} ({p.unit})</option>)}</select></Field>
        <Field label="Supplier / source"><input name="supplier" placeholder="MoveOn / supplier name"/></Field>
        <Field label="Reference"><input name="reference" placeholder="Order number / link / note"/></Field>
        <Field label="Purchase currency"><select name="currency"><option>BDT</option><option>USD</option><option>CNY</option><option>AUD</option><option>INR</option><option>GBP</option><option>EUR</option></select></Field>
        <Field label="Exchange rate (BDT per 1 unit)"><input name="fx" type="number" min="0.000001" step="0.000001" defaultValue="1" required/></Field>
        <Field label="Quantity *"><input name="quantity" type="number" min="0.001" step="0.001" required/></Field>
        <Field label="Unit product cost in selected currency *"><input name="unit_cost" type="number" min="0" step="0.0001" required/></Field>
        <Field label="Additional landed costs (৳)"><input name="extra_cost" type="number" min="0" step="0.01" defaultValue="0"/></Field>
        <Field label="Notes"><input name="notes" placeholder="Optional"/></Field>
      </div><div className="notice section">The app converts the product cost to BDT using your exchange rate, allocates additional landed costs across this purchase quantity, and updates the product's weighted-average cost. Existing stock is included in the average.</div><ModalActions busy={busy}/></form>}
      {modal==="sale"&&<form onSubmit={saveSale}><div className="form-grid">
        <Field label="Sale date *"><input name="date" type="date" required defaultValue={dateToday()}/></Field>
        <Field label="Product *"><select name="product" required defaultValue=""><option value="" disabled>Select product</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}{p.variant?" – "+p.variant:""} · stock {p.stock_qty} {p.unit}</option>)}</select></Field>
        <Field label="Sale type"><select name="sale_type"><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="custom">Custom price</option></select></Field>
        <Field label="Unit selling price (৳) *"><input name="unit_price" type="number" min="0" step="0.01" required/></Field>
        <Field label="Quantity *"><input name="quantity" type="number" min="0.001" step="0.001" required/></Field>
        <Field label="Sales channel"><select name="channel"><option>Facebook</option><option>WhatsApp</option><option>Direct</option><option>Shop</option><option>Other</option></select></Field>
        <Field label="Customer / sale reference"><input name="reference" placeholder="Customer, page, shop, order ID"/></Field>
        <Field label="Payment status"><select name="payment_status"><option value="paid">Paid</option><option value="partial">Partially paid</option><option value="unpaid">Unpaid</option></select></Field>
        <Field label="Notes"><input name="notes" placeholder="Optional"/></Field>
      </div><div className="notice section">Cost price is NOT entered here. The system retrieves the current weighted-average cost, saves a historical cost snapshot, calculates profit and deducts stock automatically.</div><ModalActions busy={busy}/></form>}
      {modal==="expense"&&<form onSubmit={saveExpense}><div className="form-grid">
        <Field label="Date *"><input name="date" type="date" required defaultValue={dateToday()}/></Field>
        <Field label="Category"><select name="category"><option>Packaging</option><option>Local delivery</option><option>Transportation</option><option>Advertising</option><option>Marketing</option><option>Other</option></select></Field>
        <Field label="Amount (৳) *"><input name="amount" type="number" min="0.01" step="0.01" required/></Field>
        <Field label="Payment method"><select name="payment_method"><option>Cash</option><option>Bank</option><option>Mobile financial service</option><option>Other</option></select></Field>
        <Field label="Description"><input name="description" placeholder="What was this expense for?"/></Field>
      </div><ModalActions busy={busy}/></form>}
    </Modal>}
  </div>;
}

function Metric({label,value,foot}:{label:string;value:string;foot?:string}){return <div className="card"><div className="metric-label">{label}</div><div className="metric-value">{value}</div>{foot&&<div className="metric-foot">{foot}</div>}</div>}
function Field({label,children}:{label:string;children:React.ReactNode}){return <div className="field"><label>{label}</label>{children}</div>}
function Modal({title,children,onClose}:{title:string;children:React.ReactNode;onClose:()=>void}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-head"><h3>{title}</h3><button className="close" onClick={onClose}><X size={17}/></button></div>{children}</div></div>}
function ModalActions({busy}:{busy:boolean}){return <div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>{const el=document.querySelector(".modal-backdrop button.close") as HTMLButtonElement|null;el?.click()}}>Cancel</button><button className="btn" disabled={busy}>{busy?"Saving…":"Save record"}</button></div>}
function ProductTable({rows}:{rows:Product[]}){return <div className="table-wrap"><table><thead><tr><th>Product</th><th>Variant</th><th>Stock</th><th>Avg. cost</th><th>Wholesale</th><th>Retail</th><th>Stock value</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td><b>{p.name}</b><div className="muted">{p.sku||"No SKU"}</div></td><td>{p.variant||"—"}</td><td>{p.stock_qty} {p.unit}</td><td>{money(p.avg_cost)}</td><td>{money(p.wholesale_price)}</td><td>{money(p.retail_price)}</td><td>{money(p.stock_qty*p.avg_cost)}</td></tr>)}{rows.length===0&&<tr><td colSpan={7} className="empty">No products yet. Add your first product.</td></tr>}</tbody></table></div>}
function SalesTable({rows}:{rows:Sale[]}){return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Channel</th><th>Reference</th><th>Revenue</th><th>Cost</th><th>Gross profit</th><th>Payment</th></tr></thead><tbody>{rows.map(s=><tr key={s.id}><td>{s.sale_date}</td><td>{s.channel}</td><td>{s.customer_reference||"—"}</td><td>{money(s.total_amount)}</td><td>{money(s.total_cost)}</td><td>{money(s.gross_profit)}</td><td><span className="pill">{s.payment_status}</span></td></tr>)}{rows.length===0&&<tr><td colSpan={7} className="empty">No sales recorded yet.</td></tr>}</tbody></table></div>}
function PurchaseTable({rows}:{rows:Purchase[]}){return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Supplier</th><th>Currency</th><th>Total landed cost (BDT)</th><th>Reference</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td>{p.purchase_date}</td><td>{p.supplier_name||"—"}</td><td>{p.currency}</td><td>{money(p.total_bdt)}</td><td>{p.reference||"—"}</td></tr>)}{rows.length===0&&<tr><td colSpan={5} className="empty">No purchases recorded yet.</td></tr>}</tbody></table></div>}
function ExpenseTable({rows}:{rows:Expense[]}){return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead><tbody>{rows.map(e=><tr key={e.id}><td>{e.expense_date}</td><td>{e.category}</td><td>{e.description||"—"}</td><td>{money(e.amount_bdt)}</td></tr>)}{rows.length===0&&<tr><td colSpan={4} className="empty">No expenses recorded yet.</td></tr>}</tbody></table></div>}
function SetupScreen(){return <div className="setup"><div className="setup-card"><div className="brandmark">🚘</div><h1>DriveSmart BD</h1><h2>Business Manager setup</h2><p>Connect your private Supabase database to activate the application.</p><ol><li>Create a Supabase project.</li><li>Run <b>supabase/schema.sql</b> in the SQL Editor.</li><li>Copy <b>.env.example</b> to <b>.env.local</b> and add your project URL and anon key.</li><li>Create your owner login in Supabase Authentication.</li><li>Run <code>npm install</code> then <code>npm run dev</code>.</li></ol><p className="muted">The app is not connected to a database yet. No business data is stored until you complete setup.</p></div><style jsx>{`.setup{min-height:100vh;display:grid;place-items:center;padding:20px}.setup-card{max-width:580px;background:white;border:1px solid #e6eaf0;border-radius:18px;padding:30px;line-height:1.7}.setup-card h1{margin:12px 0 0}.setup-card h2{font-size:18px;margin:4px 0}.setup-card p{color:#697586}.setup-card li{margin:8px 0}.setup-card code{background:#f0f2f5;padding:2px 5px;border-radius:4px}`}</style></div>}
