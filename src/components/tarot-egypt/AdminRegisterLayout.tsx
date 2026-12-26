import type {ReactNode} from 'react';

export function AdminRegisterHeading({title,actions,description}:{title:string;actions?:ReactNode;description?:string}){
 return <header className="flex flex-wrap justify-between items-center gap-3"><div className="min-w-0"><h2 className="font-serif text-2xl">{title}</h2>{description&&<p className="text-sm text-[#655B6B] mt-1">{description}</p>}</div>{actions}</header>;
}

export function AdminRegisterTable({caption,columns,children,columnClasses}:{caption:string;columns:string[];children:ReactNode;columnClasses?:string[]}){
 return <table className="w-full table-fixed text-start"><caption className="sr-only">{caption}</caption><thead className="hidden md:table-header-group bg-[#F7F2E9] text-xs"><tr>{columns.map((column,index)=><th key={column} scope="col" className={'p-3 text-start '+(columnClasses?.[index]??'')}>{column}</th>)}</tr></thead><tbody className="block md:table-row-group divide-y">{children}</tbody></table>;
}
