import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";
export const cn = (...v: any[]) => twMerge(clsx(v));
export function Card({ className, ...props }: any) {
  return (
    <section
      className={cn("rounded-2xl border bg-white", className)}
      {...props}
    />
  );
}
export function Input(props: any) {
  return <input className="rounded-xl border bg-white w-full" {...props} />;
}
