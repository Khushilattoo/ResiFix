import jwt from 'jsonwebtoken';import User from '../models/User.js';
export default async function auth(req,res,next){try{const {id}=jwt.verify(req.cookies[req.sessionCookie],process.env.JWT_SECRET);req.user=await User.findById(id);if(!req.user)throw Error();next();}catch{res.status(401).json({message:'Please log in'});}}
