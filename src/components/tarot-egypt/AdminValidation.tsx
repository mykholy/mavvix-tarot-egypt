'use client';
import {createContext,useContext,useId,type ReactNode} from 'react';
import {issueMessage,type FieldIssue} from '@/lib/tarot-egypt/field-validation';
type Path=(string|number)[];
const Context=createContext<{locale:'ar'|'en';issues:FieldIssue[];clear:(path:Path)=>void}>({locale:'en',issues:[],clear:()=>{}});
export function AdminValidationProvider({locale,issues,clear,children}:{locale:'ar'|'en';issues:FieldIssue[];clear:(path:Path)=>void;children:ReactNode}){return <Context.Provider value={{locale,issues,clear}}>{children}</Context.Provider>;}
export function useAdminField(path?:Path){const {locale,issues,clear}=useContext(Context),id=useId();const issue=path?issues.find(i=>i.path.length===path.length&&i.path.every((p,j)=>p===path[j])):undefined;return {error:issue?issueMessage(locale,issue.code):undefined,id,clear:()=>{if(path)clear(path);}};}
export function AdminFieldError({error,id}:{error?:string;id:string}){return error?<span id={id} role="alert" className="block mt-1 text-xs font-medium text-red-800">{error}</span>:null;}
