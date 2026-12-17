import mongoose from 'mongoose';
export const categories=['Water','Electricity','Cleaning','Internet','Maintenance','Security','Other'];
export const priorities=['Low','Medium','High'];
export const statuses=['Pending','In Progress','Resolved'];
export default mongoose.model('Complaint',new mongoose.Schema({complaintId:{type:String,unique:true,required:true},resident:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},title:{type:String,required:true},description:{type:String,required:true},roomNumber:String,block:String,category:{type:String,enum:categories,required:true},priority:{type:String,enum:priorities,required:true},status:{type:String,enum:statuses,default:'Pending'},resolutionRemarks:{type:String,default:''},classificationSource:{type:String,enum:['ai','keywords'],immutable:true},
fallbackReason:{type:String,enum:['unconfigured','unavailable'],immutable:true},
rating:{type:Number,min:1,max:5,validate:Number.isInteger},resolvedAt:Date},{timestamps:true}));