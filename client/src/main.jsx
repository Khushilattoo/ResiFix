import React,{useState,useEffect} from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter,Routes,Route,Link,NavLink,Navigate,useNavigate,useParams,useLocation} from 'react-router-dom';import axios from 'axios';import {LayoutDashboard,ClipboardList,Users,Megaphone,User,LogOut,Plus,Menu,Star,Building2,ChevronRight} from 'lucide-react';import './style.css';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:5000/api',withCredentials:true});const cats=['Water','Electricity','Cleaning','Internet','Maintenance','Security','Other'],priorities=['Low','Medium','High'],statuses=['Pending','In Progress','Resolved'];const date=v=>v?new Date(v).toLocaleDateString():'—';const error=e=>e.response?.data?.message||'Request failed';
function useData(url){const [data,setData]=useState(null),[err,setErr]=useState('');const load=()=>{setErr('');api.get(url).then(r=>setData(r.data)).catch(e=>setErr(error(e)));};useEffect(()=>{setData(null);load();},[url]);return {data,err,load};}
function State({data,err,children}){return err?<p role="alert">{err}</p>:data===null?<p>Loading…</p>:children;}
function Form({fields,initial={},onSave,label='Save'}){const [values,setValues]=useState(initial),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');return <form onSubmit={async e=>{e.preventDefault();setBusy(true);setMsg('');try{await onSave(values);setMsg('Saved successfully');}catch(e){setMsg(error(e));}finally{setBusy(false);}}}>{fields.map(([key,title,type,options])=><label key={key}>{title}{options?<select value={values[key]||''} onChange={e=>setValues({...values,[key]:e.target.value})} required><option value="">Select</option>{options.map(o=><option key={o}>{o}</option>)}</select>:type==='textarea'?<textarea required={key!=='resolutionRemarks'} value={values[key]||''} onChange={e=>setValues({...values,[key]:e.target.value})}/>:<input required type={type||'text'} value={values[key]||''} onChange={e=>setValues({...values,[key]:e.target.value})}/>}</label>)}<button disabled={busy}>{busy?'Please wait…':label}</button>{msg&&<p role="status">{msg}</p>}</form>}
const profileFields=[['name','Full name'],['phone','Phone number'],['roomNumber','Room / flat'],['block','Block / building']];
const apiOrigin=new URL(api.defaults.baseURL,window.location.origin).origin;
function Auth({register,signIn,sessionLost}){
  return <div className="auth"><section>
    <h1>Resifix</h1><p>Simplifying Resident Management.</p>
    <h2>{register?'Create resident account':'Sign in'}</h2>
    {sessionLost && <p role="alert">Your session ended. Please sign in again.</p>}
    <Form key={String(register)}
      fields={[...(register?profileFields:[]),['email','Email','email'],['password','Password','password'],
        ...(register?[['confirmPassword','Confirm password','password']]:[])]}
      label={register?'Register':'Sign in'} onSave={values=>signIn(register,values)}/>
    <Link to={register?'/login':'/register'}>{register?'Already registered? Sign in':'Create an account'}</Link>
    {apiOrigin!==window.location.origin && <p><small>Having trouble with cookies? <a href={apiOrigin+'/login'}>Sign in on the original site</a></small></p>}
  </section></div>;
}
function Classification({item,detail=false}){
  const source=item.classificationSource;
  const [label,explanation]=source==='ai'
    ? ['AI','The AI provider returned a valid category and priority.']
    : source==='keywords'
      ? ['Keyword fallback',item.fallbackReason==='unconfigured'
        ? 'The API key or model was missing when this complaint was submitted.'
        : 'The AI request failed or returned an unusable result.']
      : ['Unknown','The original classification source was not recorded.'];
  return <span className="classification"><span className={'source '+(source||'unknown')} title={explanation}>{label}</span>{detail&&<small>{explanation}</small>}</span>;
}
function ComplaintTable({items,base}){const admin=base==='/admin';return items.length?<div className="table"><table><thead><tr>{['Reference','Title','Category',...(admin?['Classified by']:[]),'Priority','Status','Date',''].map((x,i)=><th key={i}>{x}</th>)}</tr></thead><tbody>{items.map(c=><tr key={c._id}><td title={c.complaintId}>{c.complaintId.slice(0,11)}</td><td>{c.title}</td><td>{c.category}</td>{admin&&<td><Classification item={c}/></td>}<td className={c.priority==='High'?'strong':''}>{c.priority}</td><td>{c.status}</td><td>{date(c.createdAt)}</td><td><Link to={base+'/complaints/'+c._id}>{c.status==='Resolved'?(c.rating?c.rating+' / 5 ★':base==='/resident'?'Rate resolution':'View'):'View'}</Link></td></tr>)}</tbody></table></div>:<p>No complaints found.</p>}
function Dashboard({admin,base}){const {data,err}=useData(admin?'/admin/dashboard':'/resident/dashboard');return <State data={data} err={err}>{data&&<><h1>Dashboard</h1><div className="stats">{[['Total complaints','total'],['Pending','pending'],['In progress','inProgress'],['Resolved','resolved'],...(admin?[['Residents','residents'],['High priority','high']]:[])].map(([label,k])=><section key={k}><span>{label}</span><h2>{data[k]}</h2></section>)}</div>{admin&&<section><h2>Complaints by category</h2>{data.byCategory.map(c=><div className="barrow" key={c.category}><span>{c.category}</span><div className="bar" style={{width:(c.count/Math.max(1,data.total)*65)+'%'}}/>{c.count}</div>)}</section>}<section><h2>Recent complaints</h2><ComplaintTable items={[...data.complaints].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5)} base={base}/></section>{admin&&<section><h2>High-priority complaints</h2><ComplaintTable items={data.complaints.filter(c=>c.priority==='High'&&c.status!=='Resolved')} base={base}/></section>}<section><h2>Recent announcements</h2>{data.announcements.slice(0,3).map(a=><article key={a._id}><strong>{a.title}</strong><p>{a.description}</p></article>)}{!data.announcements.length&&<p>No announcements yet.</p>}</section></>}</State>}
function Complaints({admin,base}){const {data,err}=useData(admin?'/admin/complaints':'/complaints/my');const [q,Q]=useState(''),[cat,C]=useState(''),[status,S]=useState(''),[priority,P]=useState('');return <><h1>{admin?'Manage complaints':'My complaints'}</h1><div className="filters"><input placeholder="Search title or reference" value={q} onChange={e=>Q(e.target.value)}/>{[[cat,C,cats,'Category'],[status,S,statuses,'Status'],...(admin?[[priority,P,priorities,'Priority']]:[])].map(([v,set,opts,label])=><select aria-label={label} key={label} value={v} onChange={e=>set(e.target.value)}><option value="">All {label.toLowerCase()}</option>{opts.map(o=><option key={o}>{o}</option>)}</select>)}</div><State data={data} err={err}>{data&&<ComplaintTable base={base} items={data.filter(c=>(c.title+' '+c.complaintId).toLowerCase().includes(q.toLowerCase())&&(!cat||cat===c.category)&&(!status||status===c.status)&&(!priority||priority===c.priority))}/>}</State></>}
function Avatar({name}){
  return <span className="avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()}</span>;
}
const levels=['','Very dissatisfied','Dissatisfied','Neutral','Satisfied','Very satisfied'];
function Rating({complaint,admin}){
  const [saved,setSaved]=useState(complaint.rating||0);
  const [score,setScore]=useState(saved);
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState('');
  if(admin) return <p className="feedback"><strong>Resident feedback</strong> {saved?saved+' / 5 · '+levels[saved]:'No rating yet'}</p>;
  async function save(){
    setBusy(true);setMsg('');
    try{
      const {data}=await api.patch('/complaints/'+complaint._id+'/rating',{rating:score});
      setSaved(data.rating);setMsg('Thank you. Your rating was saved.');
    }catch(e){setMsg(error(e));}finally{setBusy(false);}
  }
  return <div className="feedback">
    <h2>How satisfied are you with the resolution?</h2>
    <div className="stars" role="group" aria-label="Satisfaction rating">
      {levels.map((label,n)=>n>0&&<button type="button" key={n} disabled={busy}
        aria-pressed={score===n} aria-label={n+' out of 5, '+label} title={label}
        onClick={()=>{setScore(n);setMsg('')}}>
        <Star size={28} fill={score>=n?'currentColor':'none'} color={score>=n?'#b66a00':'#657788'}/>
      </button>)}
    </div>
    <p aria-live="polite">{levels[score]||'Choose 1 to 5 stars'}</p>
    <button onClick={save} disabled={busy||!score||saved===score}>{busy?'Saving…':saved===score&&saved?'Rating saved':saved?'Update rating':'Submit rating'}</button>
    <p role="status">{msg}</p>
  </div>;
}
function Detail({admin}){const {id}=useParams();const url=(admin?'/admin':'')+'/complaints/'+id;const {data,err,load}=useData(url);return <State data={data} err={err}>{data&&<section><h1>{data.title}</h1><p>{data.description}</p>{admin&&<div><strong>Original classification </strong><Classification item={data} detail/></div>}{['complaintId','roomNumber','block','category','priority','status','createdAt','updatedAt','resolutionRemarks'].map(k=><p key={k}><strong>{k.replace(/([A-Z])/g,' $1')}: </strong>{k.endsWith('At')?date(data[k]):data[k]||'—'}</p>)}{data.status==='Resolved'&&<Rating key={data._id} complaint={data} admin={admin}/>}{admin&&<Form initial={data} fields={[[ 'status','Status','',statuses],['category','Category','',cats],['priority','Priority','',priorities],['resolutionRemarks','Resolution remarks','textarea']]} onSave={async v=>{await api.patch(url,{status:v.status,category:v.category,priority:v.priority,resolutionRemarks:v.resolutionRemarks});load();}}/>}</section>}</State>}
function Residents({base}){const {data,err}=useData('/admin/residents');const [q,Q]=useState(''),[block,B]=useState('');return <><h1>Resident directory</h1><div className="filters"><input placeholder="Search residents" value={q} onChange={e=>Q(e.target.value)}/><select value={block} onChange={e=>B(e.target.value)}><option value="">All blocks</option>{[...new Set((data||[]).map(u=>u.block))].map(b=><option key={b}>{b}</option>)}</select></div><State data={data} err={err}>{data&&<div className="table"><table><thead><tr>{['Name','Email','Phone','Room','Block','Registered',''].map((v,i)=><th key={i}>{v}</th>)}</tr></thead><tbody>{data.filter(u=>[u.name,u.email,u.roomNumber,u.block].join(' ').toLowerCase().includes(q.toLowerCase())&&(!block||u.block===block)).map(u=><tr key={u._id}><td><Link className="identity" to={base+'/residents/'+u._id}><Avatar name={u.name}/><strong>{u.name}</strong></Link></td>{[u.email,u.phone,u.roomNumber,u.block,date(u.createdAt)].map((v,i)=><td key={i}>{v}</td>)}<td><Link to={base+'/residents/'+u._id}>View</Link></td></tr>)}</tbody></table>{!data.length&&<p>No residents yet.</p>}</div>}</State></>}
function ResidentDetail({base}){const {id}=useParams();const {data,err}=useData('/admin/residents/'+id);return <State data={data} err={err}>{data&&<section><h1 className="identity"><Avatar name={data.user.name}/>{data.user.name}</h1>{['email','phone','roomNumber','block','createdAt'].map(k=><p key={k}>{{email:'Email',phone:'Phone',roomNumber:'Room / flat',block:'Block',createdAt:'Registered'}[k]}: {k==='createdAt'?date(data.user[k]):data.user[k]}</p>)}<h2>Complaint history ({data.complaints.length})</h2><ComplaintTable items={data.complaints} base={base}/></section>}</State>}
function Announcements({admin}){const {data,err,load}=useData('/announcements');const [edit,E]=useState(null),[remove,R]=useState(null),[msg,M]=useState('');return <><h1>Announcements</h1>{admin&&<section><h2>{edit?'Edit announcement':'New announcement'}</h2><Form key={edit?edit._id:'new'} initial={edit||{}} fields={[[ 'title','Title'],['description','Description','textarea']]} onSave={async v=>{await (edit?api.put('/admin/announcements/'+edit._id,v):api.post('/admin/announcements',v));E(null);load();}}/>{edit&&<button onClick={()=>E(null)}>Cancel</button>}</section>}<State data={data} err={err}>{data&&data.map(a=><section key={a._id}><h2>{a.title}</h2><small>{date(a.createdAt)}</small><p>{a.description}</p>{admin&&<div className="filters"><button onClick={()=>E(a)}>Edit</button><button onClick={()=>R(a)}>Delete</button></div>}</section>)}{data&&!data.length&&<p>No announcements yet.</p>}</State>{remove&&<section role="dialog"><p>Delete {remove.title}?</p><button onClick={async()=>{try{await api.delete('/admin/announcements/'+remove._id);R(null);load();}catch(e){M(error(e));}}}>Confirm delete</button> <button onClick={()=>R(null)}>Cancel</button><p>{msg}</p></section>}</>}
function Portal({user,setUser}){const admin=user.role==='admin',base=admin?'/admin':'/resident',nav=useNavigate();const [open,O]=useState(false);const links=[['','Dashboard',LayoutDashboard],...(admin?[['/residents','Manage residents',Users]]:[['/new','New complaint',Plus]]),['/complaints',admin?'Manage complaints':'My complaints',ClipboardList],['/announcements','Announcements',Megaphone],['/profile','My profile',User]];return <div className="layout"><aside className={open?'open':''}><h2>Resifix</h2><small>{admin?'Administration':'Resident portal'}</small><nav>{links.map(([path,label,Icon])=><NavLink end={!path} key={path} to={base+path} onClick={()=>O(false)}><Icon size={18}/>{label}</NavLink>)}<button onClick={async()=>{try{await api.post('/auth/logout');setUser(null);nav('/login');}catch(e){window.alert(error(e));}}}><LogOut size={18}/>Logout</button></nav></aside><main><header><button className="menu" onClick={()=>O(!open)} aria-label="Toggle menu"><Menu/></button><Link className="homeLink" to={admin?base+'/residents':base} onClick={()=>O(false)}><Building2 size={21}/>Resident management</Link>
<Link className="identity" to={base+'/profile'} onClick={()=>O(false)} title="My profile"><Avatar name={user.name}/><strong>{user.name}</strong><ChevronRight size={16}/></Link></header><div className="content"><Routes><Route path="/login" element={<Navigate to={base} replace/>}/><Route path="/register" element={<Navigate to={base} replace/>}/><Route path="/" element={<Navigate to={base} replace/>}/><Route path={base} element={<Dashboard admin={admin} base={base}/>}/><Route path={base+'/complaints'} element={<Complaints admin={admin} base={base}/>}/><Route path={base+'/complaints/:id'} element={<Detail admin={admin}/>}/><Route path={base+'/announcements'} element={<Announcements admin={admin}/>}/><Route path={base+'/profile'} element={<section><h1>My profile</h1><p>{user.email}</p><Form initial={user} fields={admin?[profileFields[0]]:profileFields} onSave={async v=>setUser((await api.put('/users/profile',v)).data)}/></section>}/>{admin?<><Route path={base+'/residents'} element={<Residents base={base}/>}/><Route path={base+'/residents/:id'} element={<ResidentDetail base={base}/>}/></>:<Route path={base+'/new'} element={<section><h1>New complaint</h1><Form initial={user} fields={[[ 'title','Complaint title'],['description','Description','textarea'],['roomNumber','Room / flat'],['block','Block']]} label="Submit complaint" onSave={async v=>{await api.post('/complaints',v);nav(base+'/complaints');}}/></section>}/>}<Route path={admin?'/resident/*':'/admin/*'} element={<h1>Unauthorized access</h1>}/><Route path="*" element={<h1>Page not found</h1>}/></Routes></div></main></div>}
function App(){
  const [user,setUser]=useState(null);
  const [checking,setChecking]=useState(true);
  const [sessionLost,setSessionLost]=useState(false);
  const check=React.useRef(null);
  const {pathname}=useLocation();
  const navigate=useNavigate();

  useEffect(()=>{
    const controller=new AbortController();
    check.current=controller;
    api.get('/auth/me',{signal:controller.signal,timeout:90000})
      .then(({data})=>{
        if(!controller.signal.aborted && data?._id) setUser(data);
      })
      .catch(()=>{/* Visitors can still sign in if the API is starting up. */})
      .finally(()=>{if(!controller.signal.aborted) setChecking(false);});

    const interceptor=api.interceptors.response.use(r=>r,e=>{
      if(e.response?.status===401 && !e.config.url.startsWith('/auth/')){
        setUser(null);
        setSessionLost(true);
      }
      return Promise.reject(e);
    });
    return ()=>{
      controller.abort();
      api.interceptors.response.eject(interceptor);
    };
  },[]);

  async function signIn(register,values){
    // An earlier session lookup must never replace the user's new login.
    check.current?.abort();
    setChecking(false);
    setSessionLost(false);
    const {data}=await api.post(register?'/auth/register':'/auth/login',values,{timeout:90000});
    if(!data?._id) throw new Error('Unexpected sign-in response');
    setUser(data);
    navigate('/',{replace:true});
  }
  if(user) return <Portal user={user} setUser={setUser}/>;
  if(['/','/login','/register'].includes(pathname)){
    return <Auth register={pathname==='/register'} signIn={signIn} sessionLost={sessionLost}/>;
  }
  if(checking) return <p role="status">Checking your session…</p>;
  return <Navigate to="/login" replace/>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
