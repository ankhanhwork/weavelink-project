"use client";
import {useEffect,useState} from "react";

// An automatic quote holds its price for 30 minutes (order_quotes.expires_at).
const two=(n:number)=>String(n).padStart(2,"0");
export function Countdown({until,refresh}:{until:string;refresh:string}){
 const[now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[]);
 const s=Math.max(0,Math.floor((new Date(until).getTime()-now)/1000)),hours=Math.floor(s/3600);
 if(!s)return <p className="quote-countdown is-over" role="alert"><span>This price has expired.</span> <a href={refresh}>Get a new quote</a></p>;
 return <p className={`quote-countdown${s<300?" is-over":""}`}><span>Price held for</span> <b role="timer">{hours>0&&`${hours}:`}{two(Math.floor(s/60)%60)}:{two(s%60)}</b></p>;
}
