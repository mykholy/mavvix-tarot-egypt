import type {ReactNode} from 'react';

export function AdminRegisterHeading({title,actions}:{title:string;actions?:ReactNode}){
 return <header className="flex flex-wrap justify-between items-center gap-3"><h2 className="font-serif text-2xl">{title}</h2>{actions}</header>;
}

export function AdminRegisterTable({caption,columns,children}:{caption:string;columns:string[];children:ReactNode}){
 return <table className="w-full table-fixed"><caption className="sr-only">{caption}</caption><thead className="hidden md:table-header-group bg-[#F7F2E9] text-xs"><tr>{columns.map(column=><th key={column} scope="col" className="p-3 text-start">{column}</th>)}</tr></thead><tbody className="block md:table-row-group divide-y">{children}</tbody></table>;
}
