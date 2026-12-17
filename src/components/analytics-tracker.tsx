"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
export function AnalyticsTracker(){
 const pathname=usePathname();
 useEffect(()=>{if(!pathname||pathname.startsWith("/admin"))return;fetch("/api/analytics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({page:pathname,type:pathname.startsWith("/shop/")?"product":pathname.startsWith("/occasion")?"category":"page",entityId:pathname.split("/").filter(Boolean).at(-1)||""}),keepalive:true}).catch(()=>{});},[pathname]);
 return null;
}
