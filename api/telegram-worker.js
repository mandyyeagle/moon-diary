import {QueueClient} from '@vercel/queue'
import {worker} from '../internal/tg.js'
const queue=new QueueClient({region:process.env.VERCEL_REGION||'iad1'})
export default queue.handleNodeCallback(worker,{retry:(_,meta)=>meta.deliveryCount>=4?{acknowledge:true}:{afterSeconds:180}})
