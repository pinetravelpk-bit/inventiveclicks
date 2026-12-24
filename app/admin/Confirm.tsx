'use client';
// A submit button that asks before doing something that cannot be undone.
export default function Confirm({message,children,className='btn danger sm'}:{message:string;children:React.ReactNode;className?:string}){
  return <button type="submit" className={className} onClick={e=>{if(!confirm(message))e.preventDefault()}}>{children}</button>;
}
