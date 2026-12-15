import {createClient} from "@supabase/supabase-js";
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
const db=createClient(url,key,{auth:{persistSession:false}});
const {error:re}=await db.from("requests").delete().eq("is_demo",true);if(re)throw re;
const {error:de}=await db.from("donors").delete().eq("is_demo",true);if(de)throw de;
console.log("Demo rows removed.");
