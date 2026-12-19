import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import 'dotenv/config';import express from 'express';import cors from 'cors';import cookieParser from 'cookie-parser';import rateLimit from 'express-rate-limit';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';import {randomUUID} from 'node:crypto';import mongoose from 'mongoose';import connect from './config/db.js';import User from './models/User.js';import Complaint,{categories,priorities,statuses} from './models/Complaint.js';import Announcement from './models/Announcement.js';import auth from './middleware/authMiddleware.js';import role from './middleware/roleMiddleware.js';import classify from './services/aiService.js';
const app=express();
const staticOrigin=process.env.STATIC_CLIENT_URL && new URL(process.env.STATIC_CLIENT_URL).origin;
const origins=[process.env.CLIENT_URL,process.env.RENDER_EXTERNAL_URL,staticOrigin]
  .filter(Boolean).map(url=>new URL(url).origin);
if (!origins.length) origins.push('http://localhost:5173');
if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32)throw Error('Set JWT_SECRET to at least 32 characters');
if (process.env.RENDER_EXTERNAL_URL) app.set('trust proxy', 1);
app.use(cors({origin:origins,credentials:true}));
app.use(express.json({limit:'32kb'}));
app.use(cookieParser());
app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');
  const origin=req.get('origin');
  if (!['GET','HEAD','OPTIONS'].includes(req.method) && !origins.includes(origin)) {
    return res.status(403).json({message:'Invalid request origin'});
  }
  // Keep existing same-origin sessions intact. The CDN has a separate cookie jar.
  const crossSite=Boolean(staticOrigin && origin===staticOrigin);
  req.sessionCookie=crossSite ? '__Host-resifix' : 'token';
  req.cookieOptions=crossSite
    ? {httpOnly:true,secure:true,sameSite:'none',partitioned:true,path:'/'}
    : {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'};
  next();
});
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res)).catch(next);const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const str=(v,max=200)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail('Invalid or missing field');return v.trim();};
const fields=(b)=>({name:str(b.name),phone:str(b.phone,30),roomNumber:str(b.roomNumber,40),block:str(b.block,40)});
const safe=u=>{const o=u.toObject();delete o.password;return o;};
const limit=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:true,legacyHeaders:false,message:{message:'Too many requests'}});
function startSession(res,u) {
  const token=jwt.sign({id:u.id},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||(u.role==='resident'?'30d':'1d')});
  res.cookie(res.req.sessionCookie,token,{...res.req.cookieOptions,expires:new Date(jwt.decode(token).exp*1000)}).json(safe(u));
}
app.post('/api/auth/register',limit,wrap(async(req,res)=>{const b=req.body,email=str(b.email).toLowerCase();if(!/^\S+@\S+\.\S+$/.test(email))fail('Invalid email');if(typeof b.password!=='string'||b.password.length<8||Buffer.byteLength(b.password)>72||b.password!==b.confirmPassword)fail('Passwords must match and be 8–72 bytes');const user=await User.create({...fields(b),email,password:await bcrypt.hash(b.password,12)});startSession(res.status(201),user);}));
app.post('/api/auth/login',limit,wrap(async(req,res)=>{const u=await User.findOne({email:str(req.body.email).toLowerCase()}).select('+password');if(!u||typeof req.body.password!=='string'||!(await bcrypt.compare(req.body.password,u.password)))fail('Invalid credentials',401);startSession(res,u);}));
app.post('/api/auth/logout',(req,res)=>res.clearCookie(req.sessionCookie,req.cookieOptions).json({message:'Logged out'}));app.use('/api',auth);
app.get('/api/auth/me',(req,res)=>res.json(req.user));app.get('/api/users/profile',(req,res)=>res.json(req.user));app.put('/api/users/profile',wrap(async(req,res)=>{const data=req.user.role==='admin'?{name:str(req.body.name)}:fields(req.body);res.json(await User.findByIdAndUpdate(req.user.id,data,{new:true,runValidators:true}));}));
const resident=role('resident'),admin=role('admin');const find=async(Model,id,filter={})=>{if(!mongoose.isValidObjectId(id))fail('Invalid ID');const item=await Model.findOne({_id:id,...filter});if(!item)fail('Not found',404);return item;};
const ordered=async(filter={})=>(await Complaint.find(filter).sort('-createdAt')).sort((a,b)=>priorities.indexOf(b.priority)-priorities.indexOf(a.priority));
app.post('/api/complaints',resident,limit,wrap(async(req,res)=>{const title=str(req.body.title),description=str(req.body.description,5000);res.status(201).json(await Complaint.create({title,description,roomNumber:str(req.body.roomNumber,40),block:str(req.body.block,40),resident:req.user.id,complaintId:'RF-'+randomUUID(),...await classify(title,description)}));}));
app.get('/api/complaints/my',resident,wrap(async(req,res)=>res.json(await ordered({resident:req.user.id}))));app.get('/api/complaints/:id',resident,wrap(async(req,res)=>res.json(await find(Complaint,req.params.id,{resident:req.user.id}))));
const announcements=()=>Announcement.find().sort('-createdAt');app.get('/api/announcements',wrap(async(req,res)=>res.json(await announcements())));app.get('/api/announcements/:id',wrap(async(req,res)=>res.json(await find(Announcement,req.params.id))));
app.patch('/api/complaints/:id/rating',resident,wrap(async(req,res)=>{
  const rating=req.body?.rating;
  if(!Number.isInteger(rating)||rating<1||rating>5) fail('Choose a rating from 1 to 5.');
  if(!mongoose.isValidObjectId(req.params.id)) fail('Invalid complaint');
  const complaint=await Complaint.findOneAndUpdate(
    {_id:req.params.id,resident:req.user.id,status:'Resolved'},
    {$set:{rating}},{new:true,runValidators:true});
  if(!complaint) fail('Only your own resolved complaints can be rated.',409);
  res.json(complaint);
}));
async function dashboard(filter,adminView=false){
  const [complaints,recent,residents]=await Promise.all([
    ordered(filter),
    announcements().limit(3),
    adminView ? User.countDocuments({role:'resident'}) : undefined
  ]);
  return {
    total:complaints.length,
    pending:complaints.filter(c=>c.status==='Pending').length,
    inProgress:complaints.filter(c=>c.status==='In Progress').length,
    resolved:complaints.filter(c=>c.status==='Resolved').length,
    high:complaints.filter(c=>c.priority==='High').length,
    byCategory:categories.map(category=>({category,count:complaints.filter(c=>c.category===category).length})),
    complaints,announcements:recent,residents
  };
}
app.get('/api/resident/dashboard',resident,wrap(async(req,res)=>res.json(await dashboard({resident:req.user.id}))));
app.use('/api/admin',admin);
app.get('/api/admin/dashboard',wrap(async(req,res)=>res.json(await dashboard({},true))));
app.get('/api/admin/residents',wrap(async(req,res)=>res.json(await User.find({role:'resident'}).sort('-createdAt'))));app.get('/api/admin/residents/:id',wrap(async(req,res)=>res.json({user:await find(User,req.params.id,{role:'resident'}),complaints:await ordered({resident:req.params.id})})));app.get('/api/admin/complaints',wrap(async(req,res)=>res.json(await ordered())));app.get('/api/admin/complaints/:id',wrap(async(req,res)=>res.json(await find(Complaint,req.params.id))));app.patch('/api/admin/complaints/:id',wrap(async(req,res)=>{const c=await find(Complaint,req.params.id);for(const [key,values] of Object.entries({status:statuses,category:categories,priority:priorities})){if(req.body[key]!==undefined){if(!values.includes(req.body[key]))fail('Invalid '+key);c[key]=req.body[key];}}if(req.body.resolutionRemarks!==undefined){if(typeof req.body.resolutionRemarks!=='string'||req.body.resolutionRemarks.length>5000)fail('Invalid remarks');c.resolutionRemarks=req.body.resolutionRemarks;}if(c.status!=='Resolved') c.set('rating',undefined);
c.resolvedAt=c.status==='Resolved'?(c.resolvedAt||new Date()):null;res.json(await c.save());}));
const announcementFields=b=>({title:str(b.title),description:str(b.description,5000)});app.post('/api/admin/announcements',wrap(async(req,res)=>res.status(201).json(await Announcement.create({...announcementFields(req.body),createdBy:req.user.id}))));app.put('/api/admin/announcements/:id',wrap(async(req,res)=>{const a=await find(Announcement,req.params.id);Object.assign(a,announcementFields(req.body));res.json(await a.save());}));app.delete('/api/admin/announcements/:id',wrap(async(req,res)=>{await (await find(Announcement,req.params.id)).deleteOne();res.json({message:'Deleted'});}));
app.get('/healthz', (req, res) => res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503));
if (process.env.NODE_ENV === 'production') {
  const dist = fileURLToPath(new URL('../client/dist/', import.meta.url));
  // Only the public Vite build is bundled. Sessions and API data are never embedded.
  const read = asset => readFileSync(join(dist, asset), 'utf8');
  const html = read('index.html')
    .replace(/<link rel="stylesheet" crossorigin href="(\/assets\/[\w.-]+\.css)">/g,
      (tag, path) => {
        const css = read(path);
        return /<\/style/i.test(css) ? tag : '<style>' + css + '</style>';
      })
    .replace(/<script type="module" crossorigin src="(\/assets\/[\w.-]+\.js)"><\/script>/g,
      (tag, path) => {
        const js = read(path);
        return /<\/script/i.test(js) ? tag : '<script type="module">' + js + '</script>';
      });
  const pages = {
    identity: Buffer.from(html),
    gzip: gzipSync(html),
    br: brotliCompressSync(html, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}})
  };
  app.get(['/', '/login', '/register'], (req, res) => {
    const encoding = req.acceptsEncodings('br', 'gzip', 'identity');
    if (!encoding) return res.sendStatus(406);
    res.vary('Accept-Encoding');
    if (encoding !== 'identity') res.set('Content-Encoding', encoding);
    res.set('Cache-Control', 'private, max-age=3600, stale-while-revalidate=86400');
    res.type('html').send(pages[encoding]);
  });
  app.use('/assets', express.static(join(dist, 'assets'), {immutable:true, maxAge:'1y'}));
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (/^\/api(?:\/|$)/.test(req.path) || !req.accepts('html')) return next();
    res.sendFile('index.html', { root: dist });
  });
}
app.use((req,res)=>res.status(404).json({message:'Not found'}));app.use((err,req,res,next)=>{const status=err.code===11000?409:err.name==='ValidationError'?400:err.status||500;res.status(status).json({message:status===500?'Server error':err.code===11000?'Record already exists':err.message});});await connect();app.listen(process.env.PORT||5000,()=>console.log('Resifix API running'));
