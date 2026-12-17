"use client";
import { useEffect, useState } from "react";
import { X, Sparkles } from "lucide-react";
export function PromoPopup(){
 const [visible,setVisible]=useState(true);
 const [closed,setClosed]=useState(false);
 useEffect(()=>{try{setClosed(localStorage.getItem("tgh-promo-dismissed")==="1")}catch{}},[]);
 function close(){setVisible(false);try{localStorage.setItem("tgh-promo-dismissed","1")}catch{}}
 if(closed||!visible)return null;
 return <aside aria-label="Welcome offer" style={{position:"sticky",top:74,zIndex:29,display:"flex",alignItems:"center",justifyContent:"center",gap:12,flexWrap:"wrap",padding:"10px 44px 10px 16px",background:"linear-gradient(90deg,#321b29,#60364a,#321b29)",color:"#fff8f4",boxShadow:"0 5px 18px #24111d22",textAlign:"center"}}><Sparkles size={15} style={{color:"#e8c7ad"}}/><span style={{fontSize:12,letterSpacing:".08em"}}><strong style={{color:"#f2d6c4"}}>A LITTLE GIFT FROM US</strong> &nbsp; Enjoy <strong>5% off every order</strong> — automatically applied at checkout.</span><button onClick={close} aria-label="Dismiss offer" style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",display:"grid",placeItems:"center",width:28,height:28,border:0,background:"transparent",color:"#fff",cursor:"pointer"}}><X size={17}/></button></aside>;
}
