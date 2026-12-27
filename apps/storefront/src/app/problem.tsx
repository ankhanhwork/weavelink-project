import type {ReactNode} from "react";
import {sessionEnded} from "../lib/problem";

/** A failed submit. When the session has ended, sign-in opens in a new tab so the open form keeps what was typed. */
export function Problem({text,className,children}:{text:string;className:string;children?:ReactNode}){
  return <p role="alert" className={className}>{sessionEnded(text)?<><span>Your session has ended. What you entered is still here.</span> <a href="/login" target="_blank">Sign in in a new tab</a><span>, then come back and try again.</span></>:text}{children}</p>;
}
